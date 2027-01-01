// Fit a single warm-metal band in a near-front photograph. Keep the two
// shoulder trajectories distinct where one sweeps above the other. All
// measurements are in the cropped image until the user sets the scale.
(()=>{
'use strict';
const {abs,hypot,min,max,sin,cos,round,floor,PI}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
const median=arr=>arr.sort((a,b)=>a-b)[floor(arr.length/2)];
function fit(src,g){
 const {w,h,hue,chroma,luma,data}=src;
 if(!g||g.width<w*.12||g.width>w*.51||g.length>h*.96||
  abs(g.x-w/2)>w*.18||abs(g.y-h/2)>h*.27)return;
 const cols=Array.from({length:w},()=>[]);
 for(let i=0;i<w*h;i++){
  if(data[4*i+3]>135&&hue[i]>14&&hue[i]<60&&chroma[i]>58&&luma[i]>22)
   cols[i%w].push(floor(i/w)+.5)
 }
 const ends=cols.flatMap((a,x)=>a.length>.033*w?[x]:[]);
 if(ends.length<.35*w)return;
 const l=ends[1],r=ends.at(-2)+1,span=r-l,R=span/2,C=l+R;
 if(span<.54*w||abs(g.x-C)>.22*R||g.width>.91*R)return;
 const section=(x,k)=>{
  const a=[];
  for(let i=max(0,round(x-k));i<=min(w-1,round(x+k));i++){
   const row=cols[i];
   if(row.length<.05*R)continue;
   a.push([row[1],row.at(-2),row.length])
  }
  if(a.length<k)return;
  return [0,1,2].map(j=>median(a.map(v=>v[j])))
 };
 const sides=[-1,1].map(d=>[.94,.75,.55,.45].map(q=>section(C+d*q*R,.037*R)));
 if(sides.flat().some(a=>!a))return;
 const [A,B]=sides;
 const mid=([a,b])=>(a+b)/2;
 const yL=mid(A[0]),yR=mid(B[0]),y0=(yL+yR)/2;
 if(abs(yL-yR)>.29*R||g.y<y0-.2*R||g.y>y0+.52*R)return;
 // A ring needs support on each shoulder, a receding upper arc and
 // visible negative space. Reject thick plates, rows and severe crops.
 const top=(A[2][0]+B[2][0])/2;
 if(y0-top<.115*R||y0-top>.79*R||
   sides.some(a=>a[0][1]-a[0][0]>.57*R||a[2][1]-a[2][0]>.97*R||
    a[1][0]>a[0][0]+.03*R||a[2][0]>a[1][0]+.09*R))return;
 const gap=a=>a[1]-a[0]-a[2];
 if(max(gap(A[2]),gap(B[2]),gap(A[3]),gap(B[3]))<.065*R)return;
 const breadth=clamp(median(sides.flatMap(a=>[a[1][2]/2,a[2][2]/2,a[3][2]/2])),R*.088,R*.205);
 const dy=(B[3][1]-A[3][1])-(yR-yL)*.45;
 const dir=abs(dy)>R*.2?Math.sign(dy):0;
 // Behind a bypass setting the higher shoulder may hide the opening.
 // Require evidence of metal by both ends before connecting to the tips.
 if(dir){
  if(g.length<.58*R||abs(sin(g.angle*PI/180))>.48)return;
  let total=0;
  for(const d of [-1,1]){
   let support=0;
   for(let x=floor(g.x-.3*g.width);x<g.x+.3*g.width;x++)
    for(const y of cols[x]||[])if(abs(y-g.y-d*g.length/2)<breadth*.8)support++;
   // The pointed end presents less metal than the rounded end.
   // Accept a narrow tip only if there is a strong return on the far side.
   if(support<.05*breadth*g.width)return;
   total+=support
  }
  if(total<.19*breadth*g.width)return
 }else if(sides.some(a=>gap(a[2])<R*.052)||abs(g.y-y0)>.42*R)return;
 // Store only a few control stations, never the source pixels.
 return [l,r,yL,yR,top,breadth,dir,...A.slice(1).map(a=>a[1]),...B.slice(1).map(a=>a[1])]
}
function valid(b,w,h){
 return Array.isArray(b)&&b.length===13&&b.every((v,i)=>Number.isFinite(v)&&v>=
  (i===6?-1:0)&&v<=(i<2?w:i===6?1:i===5?w:h))&&Number.isInteger(b[6])&&b[1]-b[0]>10&&b[5]>0
}
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const unit=a=>{const n=hypot(...a)||1;return a.map(x=>x/n)};
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
// A clamped cubic B-spline gives continuous curvature along the metal.
// The far half of the bore is estimated from the projected back arc.
// The near ends follow the current stone, including after resizing.
function build(s,quick){
 const {band:b,w,h,unit:k,depth,round:rounding}=s,g=s.gems[0];
 const [l,r,yL,yR,top,breadth,dir]=b;
 const width=breadth*k,thick=depth;
 const cx=(l+r-w)*.5*k,R=max((r-l)*.33*k,((r-l)*k-thick)/2);
 const p=(x,y,z)=>[(x-w/2)*k,(h/2-y)*k,z];
 const C=(r+l)/2,mid=(yL+yR)*.5,dy=(yR-yL)/2;
 const rear=max(.04*R,(mid-top)*k-width*.45)*1.39;
 const Z=-R-.65*thick,pts=[];
 function arm(d){
  const sign=dir*d,at=d<0?7:10;
  const peak=p(C+d*R/k,mid+d*dy,Z);
  const side=[peak];
  for(const [q,i] of [[.93,0],[.75,0],[.55,1],[.45,2]]){
   const a=q===.93?mid+d*dy*.97+(b[at]-breadth*.5-mid-d*dy)*.37:b[at+i]-breadth*(q===.45?.59:.53);
   const z=Z+Math.sqrt(1-q*q)*R;
   side.push(p(C+d*q*R/k,a,z))
  }
  if(!g)return side;
  const angle=g.angle*PI/180,c=cos(angle),sn=sin(angle);
  function around(a,offset,z){
   const [u,v]=window.stoneOutline(g,a);
   const x=u*(g.width/2+offset*width/k),y=-v*(g.length/2+offset*width/k);
   return p(g.x+c*x-sn*y,g.y+sn*x+c*y,z+g.lift)
  }
  const base=sign>0?PI:0;
  if(sign){
   const step=d*(sign>0?-1:1);
   // Keep the upper sweep tangent to the point. Wrap the lower one
   // around the belly until it meets the opposite side of the setting.
   if(sign<0){
    side.pop();
    side.push(around(base+step*.79,.60,-.3*thick));
    side.push(around(base+step*.32,.54,.25*thick));
    side.push(around(base,.38,.48*thick));
    side.push(around(base-step*.17,.015,.63*thick))
   }else{
    for(const a of [.88,.47,0,-.47,-.94,-1.22])
     side.push(around(base+step*a,a<-1?-.08:.44,(.68-.8*max(0,a))*thick))
   }
  }else{
   const a=d*PI/2;
   side.pop();
   side.push(around(a,.16,-.35*thick),around(a,-.04,.06*thick))
  }
  return side
 }
 pts.push(...arm(-1).reverse());
 for(let j=1;j<12;j++){
  const angle=PI*j/12,dx=-cos(angle);
  pts.push([cx+dx*R,(h/2-mid-dy*dx)*k+rear*sin(angle),Z-R*sin(angle)])
 }
 pts.push(...arm(1));
 pts.unshift(pts[0],pts[0]);pts.push(pts.at(-1),pts.at(-1));
 const n=(pts.length-3)*(quick?5:10),m=quick?16:36,rows=[];
 for(let i=0;i<=n;i++){
  const a=i/n*(pts.length-3),j=min(floor(a),pts.length-4),t=a-j;
  const f=[(1-t)**3,4-6*t*t+3*t**3,1+3*t+3*t*t-3*t**3,t**3];
  rows.push([0,1,2].map(l=>f.reduce((sum,v,r)=>sum+pts[j+r][l]*v,0)/6))
 }
 const source=[],indices=[];
 const pow=x=>Math.sign(x)*abs(x)**(.53+.47*rounding);
 let axis;
 for(let i=0;i<=n;i++){
  const a=rows[i],t=unit(sub(rows[min(i+1,n)],rows[max(i-1,0)]));
  // Parallel transport the frame through each turn without a seam.
  const radial=unit([a[0]-cx,0,a[2]-Z]);
  const dir=unit(cross(t,axis||radial));
  axis=unit(cross(dir,t));
  const distance=min(hypot(...sub(a,rows[0])),hypot(...sub(a,rows[n])));
  const cap=clamp(distance/(width*.43),0,1),taper=Math.sqrt(cap*(2-cap));
  const thin=.72+.28*clamp(distance/(R*.52),0,1);
  for(let j=0;j<m;j++){
   const phase=j*PI*2/m;
   const u=pow(cos(phase))*thick*.5*taper,v=pow(sin(phase))*width*.5*thin*taper;
   const pt=a.map((x,l)=>x+u*axis[l]+v*dir[l]);
   source.push([...pt,0,0,0,(i/n-.5)*2*PI*R,(j/m-.5)*PI*width,1])
  }
 }
 const id=(i,j)=>clamp(i,0,n)*m+(j+m)%m;
 const at=(i,j)=>source[id(i,j)].slice(0,3);
 for(let i=0;i<=n;i++)for(let j=0;j<m;j++){
  const next=clamp(i,1,n-1);
  const normal=unit(cross(sub(at(i+1,j),at(i-1,j)),sub(at(next,j+1),at(next,j-1))));
  source[id(i,j)].splice(3,3,...normal);
  if(i<n){
   const a=id(i,j),b=id(i+1,j),c=i===0?0:id(i,j+1),d=i===n-1?n*m:id(i+1,j+1);
   if(i>0)indices.push(a,i===n-1?n*m:b,c);
   if(i+1<n)indices.push(c,b,d)
  }
 }
 return [{source,p:source.map(p=>p.slice()),indices:new Uint32Array(indices),mat:1}]
}
// A phone capture may contain a light product photograph in a dark
// comparison panel. Measure its borders. Do not crop other phone photos
// unless a separate centre and two shoulders agree inside the rectangle.
function panel(image){
 if((image.naturalHeight||image.height)<1.3*(image.naturalWidth||image.width))return;
 const photo=window.PhotoRegions,full={x:0,y:0,w:1,h:1};
 const {w,h,luma}=photo.pixelsFrom(image,full,960);
 let start=-1,found;
 for(let y=0;y<=h;y++){
  let left=0,right=0,light=0;
  if(y<h){
   for(let x=0;x<w;x++){
    const v=luma[x+y*w];
    if(x<w*.145)left+=+(v<105);
    else if(x>w*.855)right+=+(v<105);
    else light+=+(v>132)
   }
  }
  if(light>w*.35&&left>.024*w&&right>.024*w){if(start<0)start=y;continue}
  if(start<0)continue;
  const top=start;start=-1;
  if(y-top<.29*w||y-top>1.24*w)continue;
  const starts=[],ends=[];
  for(let j=top;j<y;j++){
   let a=floor(.2*w),b=w-a;
   while(a>0&&luma[j*w+a-1]>95)a--;
   while(b<w&&luma[j*w+b]>95)b++;
   if(a>.024*w&&a<.18*w)starts.push(a);
   if(b<.976*w&&b>.82*w)ends.push(b)
  }
  if(min(starts.length,ends.length)<(y-top)*.33)continue;
  const x=median(starts),rightEdge=median(ends);
  const box={x:x/w,y:top/h,w:(rightEdge-x)/w,h:(y-top)/h};
  const src=photo.pixelsFrom(image,box,320);
  if(!fit(src,window.OutlineAccents?.centre?.(src)))continue;
  if(found)return;
  found=box
 }
 return found
}
window.OutlineBand={fit,valid,build,panel};
})();
