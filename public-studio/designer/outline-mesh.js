// Photo outline modeller. Coordinates follow the source pixels, without
// substituting catalogue geometry. The depth and crown are design choices.
(()=>{
'use strict';
const {max,min,ceil,abs,sqrt,hypot}=Math;
const range=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;
const noisy=()=>{throw Error('Too many small edges. Crop closer or clean up the outline.')};

// Build a height field with a zero boundary condition on the traced
// subpixel outline. A screened Poisson solve rounds junctions and
// ridges without closing holes or bridging separate earrings.
function surface(A,W,list,depth,pixel,round,height,w,quick,diagonal){
 const f=new Float32Array(A.length),weight=new Float32Array(A.length);
 const reach=max(1,min(44,depth/pixel*(.12+.92*round)));
 const k=(1.9/reach)**2;
 const omega=max(1.02,min(1.8,2/(1+sqrt(1-(4/(4+k))**2))));
 for(const i of list){
  weight[i]=omega/(4+k+diagonal[i]);
  f[i]=1
 }
 // Alternate passes to avoid favouring the first row or either shoulder.
 const passes=min(46,ceil(reach*(quick?.85:1.45))+4);
 for(let n=0;n<passes;n++){
  const step=n%2?-1:1;
  for(let j=step<0?list.length-1:0;j>=0&&j<list.length;j+=step){
   const i=list[j];
   f[i]=(1-omega)*f[i]+weight[i]*(k+f[i-1]+f[i+1]+f[i-W]+f[i+W])
  }
 }
 let peak=.001;
 for(const i of list)peak=max(peak,f[i]);
 const amount=.18+.77*round,wall=.5*depth*(1-amount);
 const front=new Float32Array(A.length),back=new Float32Array(A.length);
 for(const i of list){
  const cap=sqrt(max(.001,f[i]/peak));
  const z=wall+.5*depth*amount*cap;
  const offset=height?height[(Math.floor(i/W)-1)*w+i%W-1]:0;
  front[i]=z+depth*cap*offset;
  back[i]=z
 }
 return {front,back,wall}
}

// Average the slope over a few neighbours. The mesh boundary is unchanged.
// This keeps tiny raster steps from becoming visible waves in a reflection.
function gradients(A,W,list,z,wall,pixel,quick){
 const l=A.length;
 let x=new Float32Array(l),y=new Float32Array(l);
 let a=new Float32Array(l),b=new Float32Array(l);

 // Tapered crown has an almost vertical tangent at each rim. Its
 // squared rise is smooth across the full width, including the first
 // row of samples. Reconstruct its gradient, then undo the square.
 const g=new Float32Array(l);
 for(const i of list)g[i]=(z[i]-wall)*abs(z[i]-wall);
 for(const i of list){
  const dx=A[i-1]+A[i+1],dy=A[i-W]+A[i+W];
  if(dx)x[i]=((A[i-1]?g[i-1]:g[i])-(A[i+1]?g[i+1]:g[i]))/(2*pixel*dx);
  if(dy)y[i]=((A[i+W]?g[i+W]:g[i])-(A[i-W]?g[i-W]:g[i]))/(2*pixel*dy)
 }
 for(let j=0;j<(quick?4:11);j++){
  for(const i of list){
   const inv=1/(2+A[i-1]+A[i+1]+A[i-W]+A[i+W]);
   a[i]=inv*(2*x[i]+x[i-1]+x[i+1]+x[i-W]+x[i+W]);
   b[i]=inv*(2*y[i]+y[i-1]+y[i+1]+y[i-W]+y[i+W])
  }
  const oldX=x,oldY=y;x=a;y=b;a=oldX;b=oldY
 }
 for(const i of list){const inv=1/max(.001,abs(z[i]-wall));x[i]*=inv;y[i]*=inv}
 return {x,y}
}

function build({mask,w,h,span,depth,round=.6,quick=false,height}){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||max(w,h)>384||
  !mask||mask.length!==w*h||height&&height.length!==w*h||
  !range(span,.0001,320.000001)||!range(depth,.01,100)||!range(round,0,1))
  throw Error('Check the outline, size and depth.');
 const W=w+2,H=h+2,l=W*H,pixel=span/max(w,h);
 const A=new Uint8Array(l),list=[],sum=new Int32Array(l);
 let sculpted=false;
 for(let y=1;y<=h;y++)for(let x=1;x<=w;x++){
  const i=y*W+x,j=(y-1)*w+x-1;
  if(mask[j]!==0&&mask[j]!==1||height&&!range(height[j],-.45001,1))throw Error('Check the outline and sculpting data.');
  if(mask[j]){A[i]=1;list.push(i);if(height&&height[j])sculpted=true}
  sum[i]=sum[i-1]+sum[i-W]-sum[i-W-1]+A[i]
 }
 if(list.length<4)throw Error('Keep more of the jewellery in the outline.');
 let perimeter=0;
 for(const i of list)perimeter+=4-A[i-1]-A[i+1]-A[i-W]-A[i+W];
 if(perimeter>10000)noisy();

 // Marching squares on pixel centres. Use a quadtree inside broad, solid
 // areas. Cells within a pixel of any edge retain native image resolution.
 // Each border crossing and interior vertex has a single shared index.
 const grid=new Int32Array(l),edges=new Int32Array(2*l),tiles=[];
 const nodes=[],rim=[],tri=[];
 const point=i=>grid[i]||(grid[i]=nodes.push({i,x:i%W,y:Math.floor(i/W)}));
 function cut(a,b){
  const e=2*min(a,b)+(abs(a-b)===1?0:1);
  if(!edges[e]){
   const x=(a%W+b%W)/2,y=(Math.floor(a/W)+Math.floor(b/W))/2;
   edges[e]=nodes.push({x,y,ox:x,oy:y,bx:x,by:y,tx:x,ty:y,fg:A[a]?a:b});
   rim.push(nodes.length)
  }
  return edges[e]
 }
 function link(a,b){nodes[a-1].next=b;nodes[b-1].prev=a}
 function partial(i){
  // Counter-clockwise in the model (+y up). Two diagonally touching
  // foreground pixels stay separate rather than forming a pinched solid.
  const corners=[i,i+W,i+W+1,i+1];
  if(A[i]===A[i+W+1]&&A[i+W]===A[i+1]){
   for(let k=A[i]?0:1;k<4;k+=2){
    const q=corners[k],u=cut(q,corners[(k+1)%4]),v=cut(q,corners[(k+3)%4]);
    tri.push(point(q),u,v);link(u,v)
   }
   return
  }
  const polygon=[];
  let u,v;
  for(let k=0;k<4;k++){
   const a=corners[k],b=corners[(k+1)%4];
   if(A[a])polygon.push(point(a));
   if(A[a]===A[b])continue;
   const e=cut(a,b);polygon.push(e);
   if(A[a])u=e;else v=e
  }
  link(u,v);
  const start=polygon.findIndex(q=>nodes[q-1].i!==undefined);
  for(let j=1;j<polygon.length-1;j++)tri.push(polygon[start],polygon[(start+j)%polygon.length],polygon[(start+j+1)%polygon.length])
 }
 // Refine locally for a raised or recessed brush stroke. A one-pixel
 // touch between the four corners of a coarse tile must remain editable.
 function detailed(x,y,s){
  if(!sculpted||s===1)return false;
  const i=(y-1)*w+x-1,end=i+s*w;
  const a=height[i],b=height[i+s],c=height[end],d=height[end+s];
  const tolerance=a||b||c||d?(quick?.016:.005):0;
  for(let row=0;row<=s;row++){
   const l=a+(c-a)*row/s,r=b+(d-b)*row/s;
   for(let col=0;col<=s;col++){
    if(abs(height[i+row*w+col]-l-(r-l)*col/s)>tolerance)return true
   }
  }
  return false
 }
 const maxStep=quick?8:4;
 function visit(x,y,s){
  if(x>w||y>h)return;
  const i=y*W+x;
  if(x+s<=w+1&&y+s<=h+1){
   const a=min(w,x+s),b=min(h,y+s),c=max(0,x-1),d=max(0,y-1);
   const n=sum[b*W+a]-sum[b*W+c]-sum[d*W+a]+sum[d*W+c];
   if(!n)return;
   if(n===(s+1)*(s+1)&&!detailed(x,y,s)){
    point(i);point(i+s*W);point(i+s*W+s);point(i+s);
    tiles.push(i,s);return
   }
   if(s===1){partial(i);return}
  }
  const t=s/2;
  visit(x,y,t);visit(x+t,y,t);visit(x,y+t,t);visit(x+t,y+t,t)
 }
 for(let y=0;y<=h;y+=maxStep)for(let x=0;x<=w;x+=maxStep)visit(x,y,maxStep);
 const mixed=tri.length;
 // Stitch different resolution neighbours, including corners created by
 // finer leaves. Every shared edge must have exactly two incident faces.
 for(let t=0;t<tiles.length;t+=2){
  const i=tiles[t],s=tiles[t+1],border=[];
  for(let a=0;a<s;a++)if(grid[i+a*W])border.push(grid[i+a*W]);
  for(let a=0;a<s;a++)if(grid[i+s*W+a])border.push(grid[i+s*W+a]);
  for(let a=s;a>0;a--)if(grid[i+a*W+s])border.push(grid[i+a*W+s]);
  for(let a=s;a>0;a--)if(grid[i+a])border.push(grid[i+a]);
  if(border.length===4)tri.push(border[0],border[1],border[2],border[0],border[2],border[3]);
  else{
   const mid=point(i+(s/2)*(W+1));
   for(let j=0;j<border.length;j++)tri.push(mid,border[j],border[(j+1)%border.length])
  }
 }
 if(nodes.length>35000)noisy();
 // Smooth by less than half a pixel. Average contour normals over a
 // wider arc, keeping thin links intact even when they turn sharply.
 const kernel=[1,1,2,2,2,4,4,4,4,1,1];
 for(const [t,stride] of kernel.entries()){
  for(const r of rim){
   const n=nodes[r-1];
   let a=n,b=n;
   for(let j=0;j<stride;j++){a=nodes[a.prev-1];b=nodes[b.next-1]}
   n.tx=(a.bx+2*n.bx+b.bx)/4;
   n.ty=(a.by+2*n.by+b.by)/4
  }
  for(const r of rim){
   const n=nodes[r-1];
   n.bx=n.tx;n.by=n.ty;
   if(t===4){
    const dx=n.bx-n.x,dy=n.by-n.y,mix=min(1,.34/(hypot(dx,dy)||1));
    n.x+=dx*mix;n.y+=dy*mix
   }
  }
 }
 // A smoothed point may approach its neighbour on a hairpin turn.
 // Back off just those corrections until the projected faces are positive.
 for(let pass=0;;pass++){
  let stable=true;
  for(let j=0;j<mixed;j+=3){
   const a=nodes[tri[j]-1],b=nodes[tri[j+1]-1],c=nodes[tri[j+2]-1];
   if((b.y-a.y)*(c.x-a.x)-(b.x-a.x)*(c.y-a.y)>.025)continue;
   stable=false;
   for(const v of [a,b,c])if(v.fg){
    v.x=(v.x+v.ox)*.5;v.y=(v.y+v.oy)*.5
   }
  }
  if(stable)break;
  if(pass>6){
   for(const r of rim){const v=nodes[r-1];v.x=v.ox;v.y=v.oy}
   break
  }
 }
 // Fractional crossing locations set the finite difference weights.
 const diagonal=new Float32Array(A.length);
 for(const r of rim){
  const n=nodes[r-1],a=nodes[n.prev-1],b=nodes[n.next-1],i=n.fg;
  let nx=a.by-b.by,ny=b.bx-a.bx,m=hypot(nx,ny);
  if(m<=1e-5){nx=a.y-b.y;ny=b.x-a.x;m=hypot(nx,ny)}
  nx/=m;ny/=m;
  n.nx=nx;n.ny=-ny;
  const x=i%W,y=Math.floor(i/W);
  const q=(n.x-x)*nx+(n.y-y)*ny;
  const d=max(.1,min(.95,q/max(.42,abs(n.x-x)>abs(n.y-y)?abs(nx):abs(ny))));
  diagonal[i]+=1/d-1
 }
 const {front,back,wall}=surface(A,W,list,depth,pixel,round,sculpted?height:null,w,quick,diagonal);
 const fg=gradients(A,W,list,front,wall,pixel,quick),bg=sculpted?gradients(A,W,list,back,wall,pixel,quick):fg;
 // Positive +Y points up. The source coordinates never change during
 // projection and can also be exported after rotating the model.
 const count=nodes.length,p=new Array(count*2);
 for(let j=0;j<count;j++){
  const n=nodes[j],x=(n.x-(w+1)/2)*pixel,y=((h+1)/2-n.y)*pixel;
  if(n.i!==undefined){
   const i=n.i;
   const f=1/hypot(fg.x[i],fg.y[i],1),b=1/hypot(bg.x[i],bg.y[i],1);
   p[j]=[x,y,front[i],fg.x[i]*f,fg.y[i]*f,f,x,y,1];
   p[j+count]=[x,y,-back[i],bg.x[i]*b,bg.y[i]*b,-b,x,y,1]
  }else{
   const {nx,ny}=n;
   p[j]=[x,y,wall,nx,ny,0,x,y,1];
   p[j+count]=[x,y,-wall,nx,ny,0,x,y,1]
  }
 }
 // Integrate each triangular prism using its three vertex thicknesses.
 const indices=new Uint32Array(tri.length*2+6*rim.length);
 let k=0,volume=0;
 for(let j=0;j<tri.length;j+=3){
  const a=tri[j]-1,b=tri[j+1]-1,c=tri[j+2]-1;
  indices[k++]=a;indices[k++]=b;indices[k++]=c;
  indices[k++]=a+count;indices[k++]=c+count;indices[k++]=b+count;
  const u=p[a],v=p[b],s=p[c];
  const twiceArea=(v[0]-u[0])*(s[1]-u[1])-(v[1]-u[1])*(s[0]-u[0]);
  volume+=twiceArea*(u[2]+v[2]+s[2]-p[a+count][2]-p[b+count][2]-p[c+count][2])/6
 }
 for(const r of rim){
  const i=r-1,j=nodes[i].next-1;
  indices[k++]=j;indices[k++]=i;indices[k++]=i+count;
  indices[k++]=j;indices[k++]=i+count;indices[k++]=j+count
 }
 return [{p,source:p.map(a=>a.slice()),indices,mat:1,volume}]
}
window.OutlineMesh={build};
})();
