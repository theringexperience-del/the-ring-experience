// All dimensions are millimetres. The stock estimate and the display share
// the same wire paths. Settings are measured independently of the shank.
import {accentInfo,centreCount,isMotif,stoneSpan,stones} from './piece-model.js';
const {PI,sin,cos,sqrt,hypot,min,max,abs}=Math,tau=2*PI;
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
const shift=(a,b,t=1)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const d=hypot(...a)||1;return a.map(x=>x/d)};
const ellipse=(a,b)=>{
 const h=((a-b)/(a+b))**2;
 return PI*(a+b)*(1+3*h/(10+sqrt(4-3*h)))
};
const vertex=(p,n,u=0,v=0)=>[...p,...n,u,v,1];

// Measure each metal component of the standalone head. The equivalent
// ring calculation discounts metal buried in the band, but a freestanding
// setting keeps the entire foot and gallery. Close open sweep ends with
// planar fans. The two end loops cancel on dimensions that already wrap.
// Sum absolute volumes per part, without subtracting overlap at joints.
function componentVolume({p,n,m}){
 const step=m+1;
 const tri=(a,b,c)=>a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]);
 let sum=0;
 for(let i=0;i<n;i++){
  const u=i*step,v=u+step;
  for(let j=0;j<m;j++){
   const a=u+j,b=v+j;
   sum+=tri(p[a],p[b],p[b+1])+tri(p[a],p[b+1],p[a+1])
  }
  sum+=tri(p[m],p[u+m],p[v+m])-tri(p[0],p[u],p[v])
 }
 for(let j=0,end=n*step;j<m;j++)
  sum+=tri(p[0],p[j],p[j+1])-tri(p[end],p[end+j],p[end+j+1]);
 return abs(sum)/6
}

// Reuse the measured full-resolution head for painting. Rendering only
// transforms copies of its vertices. Keep at most one head in memory.
let measured;
function makeHead(c,v,quick){
 const meshes=window.pieceHead(c,v,quick),g=c.gems?.[0];
 if(!g?.wall)return meshes;
 // The ring renderer caps the wall on very small stones. Resize only
 // the metal outside the measured girdle, keeping the bearing and the
 // stone itself in place. Use the same surface for the volume integral.
 const ratio=g.wall/min(.47*g.mountScale,.17*g.width);
 if(abs(ratio-1)<1e-8)return meshes;
 const angle=(g.angle||0)*PI/180,cs=cos(angle),sn=sin(angle);
 for(const {mat,p,n,m} of meshes)if(!mat.gem){
  for(let i=0;i<=n;i++){
   const [a,b]=window.stoneOutline(g,tau*i/n);
   const x=(a*g.width*cs+b*g.length*sn)/2,y=(b*g.length*cs-a*g.width*sn)/2;
   for(let j=0;j<=m;j++){
    const q=p[i*(m+1)+j];
    if(q[0]*x+q[1]*y<=x*x+y*y)continue;
    q[0]=x+(q[0]-x)*ratio;q[1]=y+(q[1]-y)*ratio;
    const k=hypot(q[3],q[4],q[5]*ratio)||1;
    q[3]/=k;q[4]/=k;q[5]*=ratio/k
   }
  }
 }
 return meshes
}
function fullHead(c,v){
 const key=JSON.stringify([c,v]);
 if(measured?.key!==key){
  const meshes=makeHead(c,v,false);
  const volume=meshes.reduce((sum,m)=>m.mat.gem?sum:sum+componentVolume(m),0);
  if(!(volume>0&&Number.isFinite(volume)))throw Error('Invalid setting volume');
  measured={key,meshes,volume}
 }
 return measured
}
export function pieceSettingVolume(c,v){
 return c.bare?0:fullHead(c,v).volume
}

// The small round stones sit in tapered cups. The same lathe profile drives
// both the rendered collet and the metal estimate. A narrow shelf supports
// the girdle. The open pavilion is not counted as metal.
function cup(size){
 const r=size/2,wall=min(.32,.12+.09*r),a=r+wall,h=.86*r+.2;
 const rows=[
  [.34*r,0],[a*.69,0],[a*.75,.06],[a,h-.09],[a,h],
  [r+wall*.72,h+.1],[r+wall*.25,h+.14],[r-.04,h+.08],
  [r-.04,h-.04],[.8*r,h-.12],[.34*r,.12],[.34*r,0]
 ];
 return {a,r,h,rows}
}
function cupVolume(size){
 const {rows}=cup(size);
 let sum=0;
 for(let i=1;i<rows.length;i++){
  const [a,u]=rows[i-1],[b,v]=rows[i];
  sum+=(v-u)*(a*a+a*b+b*b)
 }
 return PI*sum/3
}
export function pieceSettingsVolume(p,c,v){
 const {count,size}=accentInfo(p);
 return centreCount(p)*pieceSettingVolume(c,v)+(count?count*cupVolume(size):0)
}

function build(p,c,v,draw,quick){
 const meshes=[];
 const {diameter:D,width:W,thickness:T,post:L,gauge:G,style}=p;
 const {width:w=0,length:l=0}=c.gems[0]||{};
 const [spanX,spanY]=stoneSpan(p);
 const rim=max(0,(p.mount??100)-100)*.005;
 const r=G/2,segments=quick?12:28;
 let volume=0,head,base;
 function grid(n,m,fn,mat=1){
  const points=[];
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)points.push(fn(i/n,j/m,i,j));
  meshes.push({n,m,mat,p:points})
 }
 // A section is defined by its centre, its tangent and the normal of
 // the plane of the path. Elliptical sections use inverse-scaled normals.
 function tube(length,rx,ry,n,frame,open=false,profile='round'){
  // Integral of |x|^4 + |y|^4 <= 1 for the soft square. A D-section
  // uses this profile on the wrist and an elliptical outer crown.
  const flat=3.7081493546027438;
  volume+=length*(profile==='flat'?flat:profile==='half'?(PI+flat)/2:PI)*rx*ry;
  if(!draw)return;
  let o,a,b,t;
  function section(u){
   [o,t,a]=frame(u);b=cross(t,a)
  }
  function point(u,q,k,cap){
   let x=cos(tau*q),y=sin(tau*q);
   const squared=profile==='flat'||profile==='half'&&y<0;
   if(squared){
    x=Math.sign(x)*sqrt(abs(x));y=Math.sign(y)*sqrt(abs(y))
   }
   const pos=shift(shift(o,a,x*rx*k),b,y*ry*k);
   const nx=squared?x*x*x:x,ny=squared?y*y*y:y;
   const normal=cap||unit(shift(a.map(f=>f*nx/rx),b,ny/ry));
   return vertex(pos,normal,u*length,ry*y)
  }
  grid(n,segments,(u,q,i,j)=>{
   if(!j)section(u);
   return point(u,q,1)
  });
  if(open)for(const k of [0,1]){
   section(k);
   const cap=t.map(x=>x*(2*k-1));
   grid(1,segments,(u,q)=>point(k,q,u,cap))
  }
 }
 function wire(from,to,radius,rounded=false){
  const delta=shift(to,from,-1),t=unit(delta),axis=unit(cross(t,abs(t[1])>.9?X:Y));
  const length=hypot(...delta)-(rounded?radius:0);
  tube(length,radius,radius,1,u=>[shift(from,t,u*length),t,axis],true);
  if(rounded)tip(shift(from,t,length),t,radius,axis)
 }
 function tip(o,t,radius,a){
  volume+=2*PI*radius**3/3;
  if(!draw)return;
  const b=cross(t,a);
  grid(quick?5:10,segments,(u,q)=>{
   const n=shift(a.map(f=>f*cos(q*tau)),b,sin(q*tau)),angle=u*PI/2;
   const normal=shift(n.map(f=>f*cos(angle)),t,sin(angle));
   return vertex(shift(o,normal,radius),normal,angle*radius,q*tau*radius)
  })
 }
 function bead(o,radius){
  volume+=4*PI*radius**3/3;
  if(draw)grid(quick?16:36,quick?10:22,(u,q)=>{
   const phi=PI*(q-.5),normal=[cos(u*tau)*cos(phi),sin(phi),sin(u*tau)*cos(phi)];
   return vertex(shift(o,normal,radius),normal,tau*radius*u,radius*phi)
  })
 }
 function loop(o,a,b,x,y,radius){
  const normal=cross(a,b);
  tube(ellipse(x,y),radius,radius,quick?36:88,u=>{
   const cs=cos(u*tau),sn=sin(u*tau);
   return [shift(shift(o,a,x*cs),b,y*sn),unit(shift(a.map(f=>-f*x*sn),b,y*cs)),normal]
  })
 }
 // Local +Z is the stone's outward direction. Seat the metal base on
 // the support, independent of the depth of the selected gem or basket.
 function setting(o,yaw=0,seat=0){
  if(!draw)return;
  if(!head){
   head=quick?makeHead(c,v,true):fullHead(c,v).meshes;
   // Only while dragging, thin out evenly subdivided sweeps on a row
   // of small settings. Preserve the final station and every profile row.
   if(quick&&centreCount(p)>2&&p.type==='bangle')head=head.map(mesh=>{
    const {n,m,p:points}=mesh;
    if(n<24||n%2)return mesh;
    return {...mesh,n:n/2,p:points.filter((_,i)=>!(Math.floor(i/(m+1))%2))}
   });
   base=Infinity;
   for(const mesh of head)if(!mesh.mat.gem)for(const point of mesh.p)base=min(base,point[2])
  }
  const cs=cos(yaw),sn=sin(yaw);
  for(const mesh of head){
   const points=mesh.p.map(point=>{
    const q=point.slice();
    if(yaw){
     const z=point[2]-base;
     q[0]=o[0]+point[0]*cs+z*sn;q[1]+=o[1];q[2]=o[2]+z*cs-point[0]*sn;
     q[3]=point[3]*cs+point[5]*sn;q[5]=point[5]*cs-point[3]*sn
    }else{q[0]+=o[0];q[1]+=o[1];q[2]+=o[2]-base}
    return q
   });
   const mat=yaw&&mesh.mat.gem?{...mesh.mat,angle:(mesh.mat.angle||0)+yaw}:mesh.mat;
   meshes.push({...mesh,p:points,mat,seat})
  }
 }
 // The collet has an open back. A small disc bridges its opening to
 // the post or connecting wire. The claw basket already has a flat foot.
 function pad(o,radius){
  if(v===0)wire(shift(o,Z,-.18),shift(o,Z,.04),max(w*.23,radius))
 }
 function pin(o){
  wire(o,shift(o,Z,-L),r,true)
 }
 function eyelet(x,y,z){
  const rad=.81;
  loop([x,y+rad,z],X,Y,rad,rad,.27);
  return y+rad*2
 }
 // The lower end of this loop passes through the eyelet. The opening
 // runs across the top so a chain can hang behind the pendant.
 function bail(y,z,x=0){
  const top=eyelet(x,y,z);
  loop([x,top+1.48,z],Y,[-sin(.32),0,cos(.32)],2.14,1.59,.45)
 }
 // Every accent needs only two small revolved surfaces. All stones of the
 // same size share a profile, independent of the centre's editable setting.
 const accent=accentInfo(p),small=accent.count?cup(accent.size):null;
 let seat=0;
 function jewel(x,y,z=0){
  if(!draw)return;
  seat++;
  const {r,h,rows}=small;
  const gem={...stones[accent.stone],shape:'round',width:accent.size,length:accent.size};
  const levels=[[.001,.08],[r,h-.07],[r,h],[r*.75,h+.23*r],[r*.53,h+.32*r],[0,h+.32*r]];
  for(const line of [rows,levels]){
   const stone=line===levels;
   const normals=line.map((row,k)=>{
    const last=line.length-1;
    const [a,b]=line[k>0?k-1:stone?0:last-1],[c,d]=line[k<last?k+1:stone?last:1];
    const length=hypot(d-b,c-a)||1;
    return [(d-b)/length,(a-c)/length]
   });
   // Offsetting only the UVs keeps one cached facet texture per cut
   // and gives every accent its own reflection.
   const offset=seat*2.39996;
   grid(quick?12:28,line.length-1,(u,q,i,j)=>{
    const [radius,level]=line[j],cs=cos(tau*u),sn=sin(tau*u),[side,top]=normals[j];
    return [x+radius*cs,y+radius*sn,z+level,side*cs,side*sn,top,
     .5+cos(tau*u+offset)*radius/(2*r),.5-sin(tau*u+offset)*radius/(2*r),j?1:.66]
   },stone?{gem,angle:0}:0);
   meshes.at(-1).seat=seat
  }
 }
 // A swept oval section with adjustable width, taper, lift and twist. Its
 // section follows the centreline in 3D so a folded leaf has a real edge.
 // Integrate the section area along the same path when estimating stock.
 function ribbon(path,size,n=40,closed=false){
  const steps=quick?Math.ceil(n*.5):n,rows=[];
  let length=0;
  for(let i=0;i<=steps;i++){
   const t=i/steps,o=path(t),[rx,ry,twist=0]=size(t);
   if(i){
    const prev=rows[i-1],distance=hypot(...shift(o,prev.o,-1));
    length+=distance;
    volume+=distance*PI*(rx*ry+prev.rx*prev.ry)/2
   }
   rows.push({o,rx,ry,twist,length})
  }
  if(!draw)return;
  const ring=quick?8:16;
  for(const [i,row] of rows.entries()){
   const a=rows[i?i-1:closed?steps-1:0],b=rows[i<steps?i+1:closed?1:steps];
   const d=shift(b.o,a.o,-1),t=unit(d),across=unit(cross(Z,t)),up=cross(t,across);
   row.u=shift(across.map(v=>v*cos(row.twist)),up,sin(row.twist));
   row.v=cross(t,row.u);
   row.t=t;
   row.slope=(b.rx-a.rx)/(hypot(...d)||1);
   row.rise=(b.ry-a.ry)/(hypot(...d)||1)
  }
  function sample(i,q,f=1,cap){
   const {o,u,v,t,slope,rise,rx,ry,length}=rows[i],cs=cos(q*tau),sn=sin(q*tau);
   const p=shift(shift(o,u,rx*cs*f),v,ry*sn*f);
   const normal=cap||unit(shift(shift(u.map(k=>k*cs/rx),v,sn/ry),t,-cs*cs*slope/rx-sn*sn*rise/ry));
   return vertex(p,normal,length,q*ry*tau)
  }
  grid(steps,ring,(t,q,i)=>sample(i,q));
  if(!closed)for(const i of [0,steps]){
   const normal=rows[i].t.map(v=>i?v:-v);
   grid(1,ring,(t,q)=>sample(i,q,t,normal))
  }
 }
 function bar(){
  const corner=min(.87,W*.21),bevel=min(.22,T*.22,corner*.65);
  const hw=W/2-corner,hh=D/2-corner,depth=T/2-bevel;
  // Integrate the flat middle and the rounded profile on both faces.
  const area=4*hw*hh,edge=4*(hw+hh),mid=corner-bevel;
  volume+=(T-2*bevel)*(area+edge*corner+PI*corner**2)+
   2*(bevel*(area+edge*mid+PI*mid**2)+(edge+2*PI*mid)*PI*bevel**2/4+2*PI*bevel**3/3);
  if(!draw)return;
  const steps=quick?5:12,rows=quick?3:6;
  grid(4*(steps+1),2*rows+3,(u,q,i,j)=>{
   const side=Math.floor(i/(steps+1))%4;
   const angle=PI/2*(side+i%(steps+1)/steps),x=cos(angle),y=sin(angle);
   const front=j>rows+1,sign=front?1:-1,ix=front?2*rows+3-j:j;
   const a=PI/2*max(0,1-max(0,ix-1)/rows),rad=mid+bevel*cos(a);
   const px=ix?(side===1||side===2?-hw:hw)+rad*x:0,py=ix?(side>1?-hh:hh)+rad*y:0;
   return vertex([px,py,sign*(depth+bevel*sin(a))],[x*cos(a),y*cos(a),sign*sin(a)],px,py)
  })
 }
 // The ten coordinated motifs share a face across the pair and pendant.
 // A central seat is at the origin. All offsets in the drawing are mm.
 function motif(){
  const R=max(l,spanY)/2+.55+rim,H=max(w,spanX)/2+.55+rim,A=small?.a||0,F=p.length;
  const pinBack=['lotus','halo','compass','heart'].includes(style);
  const drops=p.type==='earrings'&&!pinBack;
  const pole=[0,0,-.15],origin=[0,0,0];
  const radial=(a,r,z=0)=>[sin(a)*r,cos(a)*r,z];
  const brace=(a,b,r=.31*W)=>wire(a,b,r);
  const spoke=(o,r=.3*W)=>brace(pole,o,r);
  const vein=(q,s=1)=>[.5*W*s,.37*W*s,q];
  let top,tipX=0,base=.15;
  if(style==='lotus'||style==='sun'){
   // Domed petals fold out from under the stone. Separate slim, long
   // tapered blades alternate on the sunburst.
   const sun=style==='sun',n=sun?16:6;
   top=R*(sun?2.13:1.93)+.65;
   loop(origin,X,Y,R*.85,R*.85,.43*W);
   for(let i=0;i<n;i++){
    const a=tau*i/n,alt=sun&&i%2,end=top*(alt?.82:1);
    const length=end-.49*R;
    ribbon(t=>{
     const d=.49*R+length*t,s=sin(PI*t);
     return radial(a+(sun?0:.075*s),d,.45*s-.09)
    },t=>{
     const f=sin(PI*t);
     return [W*.095+R*(sun?.136:.44)*f**.78,W*(.1+.34*f**.6),sun?.45:.52*cos(PI*t)]
    },sun?16:28);
    if(!sun||!alt){
     const theta=a+(sun?2:1)*PI/n,d=max(R*1.17,R+A+.08);
     const [x,y]=radial(theta,d);
     brace(radial(theta,.78*R),[x,y,.28],W*.28);
     jewel(x,y,.23)
    }
   }
   spoke([0,R,-.09]);top-=.12
  }else if(style==='halo'){
   const safe=p.turn?(p.cut==='emerald'?hypot(l,.66*w):l)/2+.55+rim:0;
   const hx=max(max(H,safe)+A+.16,A*4.02),hy=max(max(R,safe)+A+.16,A*4.02);
   // A slightly squared orbit clears the corners of a step-cut centre.
   const orbit=t=>{
    const a=t*tau,s=p.cut==='emerald'?1+.1*sin(a*2)**2:1;
    return [hx*sin(a)*s,hy*cos(a)*s,0]
   };
   ribbon(orbit,()=>[.55*W,.35*W],96,true);
   for(let i=0;i<12;i++){
    const [x,y]=orbit(i/12);
    if(!(i%3))spoke([x,y,0]);
    jewel(x,y,.12)
   }
   top=hy+A*.68;
   if(p.type==='pendant')brace([0,hy,0],[0,top,0]);
  }else if(style==='cascade'){
   // Two small gems are suspended above the focal drop, each joined by
   // a pierced link. The upper cup supports the post or chain fitting.
   const first=R+A+F,last=first+2*A+F;
   for(const y of [first,last]){
    const bottom=y-A-F;
    brace([0,bottom,0],[0,bottom+F*.14,0]);
    loop([0,bottom+F*.5,0],X,Y,.72*W,F*.41,.27*W);
    brace([0,y-A-.12*F,0],[0,y+A,0]);
    jewel(0,y,.05)
   }
   spoke([0,R,0]);
   top=last+A;
   if(drops)pin([0,last,0])
  }else if(style==='leaf'){
   // Rolled tea leaf with a cut-away edge, a thick midrib and three
   // small stones climbing the stem.
   top=2.7*R+F;
   const bottom=-R-.18,d=top-bottom;
   const path=(t,x=0)=>[R*(.17*sin(t*tau)+x)*sin(PI*t),bottom+d*t,.17*sin(t*tau)];
   ribbon(t=>path(t,1.2),t=>[.12*W+.47*R*sin(PI*t),W*(.24+.19*sin(PI*t)),.88*cos(PI*t)],52);
   ribbon(t=>path(t,-1.23),t=>vein(-.38*cos(PI*t),.64+.4*sin(PI*t)),52);
   ribbon(t=>path(t),t=>[W*(.48-.2*t),W*.23],44);
   spoke([0,bottom,0]);
   for(let i=0;i<3;i++){
    const y=R+A+.15+2.1*A*i,t=(y-bottom)/d,[x,,z]=path(t);
    jewel(x,y,z+.12)
   }
  }else if(style==='wave'){
   // Two sweeping, oppositely twisted shoulders. A broad outside
   // face turns edge-on as the returning lip meets the centre seat.
   top=2.2*R;
   for(const s of [-1,1]){
    ribbon(t=>{
     const f=sin(PI*t);
     return [s*(1.58*H*f-.52*H*sin(t*tau)),top*cos(t*PI),s*.5*sin(t*tau)]
    },t=>[W*(.24+.99*sin(PI*t)**2),.39*W,s*(.87*cos(PI*t)-.42)],66);
    ribbon(t=>[s*1.29*H*sin(t*PI),top*(1-t)**1.5,.11-.35*sin(t*PI)],t=>vein(.44*t,.66),52)
   }
  }else if(style==='compass'){
   // A kite-shaped gallery with pointed cardinal stations. Each stone
   // has a separate seat at a junction, rather than a flat texture.
   top=2*R+A*.65;
   const corners=Array.from({length:4},(_,i)=>radial(i*PI/2,top));
   for(let i=0;i<4;i++){
    const a=i*PI/2,start=corners[i],end=corners[(i+1)%4];
    const axis=radial(a,top-A*.8);
    brace(start,end,.41*W);
    ribbon(t=>radial(a,.15+t*(top-.15),.16*sin(PI*t)),t=>[.19*W+.32*W*sin(t*PI),.34*W],20);
    jewel(axis[0],axis[1],.19);
    bead(radial(a,top),.48*W)
   }
   loop(origin,X,Y,R,R,.28*W)
  }else if(style==='moon'){
   // Taper a convex crescent from the thick outer arc to two fine
   // horns. Its inner sweep touches the low-set jewel.
   const arc=t=>{const a=(t-.5)*PI*1.32;return [.27*R-1.56*R*cos(a),1.46*R+2.48*R*sin(a),.16*cos(a)]};
   ribbon(arc,t=>[.09*W+.55*R*sin(PI*t)**1.3,.1*W+.52*W*sin(PI*t)**.75,.45*sin(t*tau)],94);
   const pt=arc(.5+1/(2*1.32));
   tipX=pt[0];top=pt[1]+.11*W;
   const [x,y]=arc(.84);
   jewel(x,y,.35);
   spoke(arc(.31));base=.28
  }else if(style==='heart'){
   const low=-R-.21;
   top=1.56*R;
   for(const s of [-1,1]){
    ribbon(t=>{
     const upper=t>.5,b=upper?2*t-1:2*t,a=1-b;
     // Two joined cubic arcs, with a continuous tangent at the lobe.
     const x=upper?1.88*a**3+3*1.88*b*a*a+3*.82*b*b*a:
      3*.68*b*a*a+3*1.88*b*b*a+1.88*b**3;
     const y=upper?1.32*R*a**3+3*2.42*R*b*a*a+3*2.58*R*b*b*a+top*b**3:
      low*a**3-3*.45*R*b*a*a+3*.26*R*b*b*a+1.32*R*b**3;
     return [s*x*R,y,s*.29*sin(PI*tau*t)]
    },t=>[W*(.19+.51*sin(PI*t)),W*.41,.55*cos(t*tau)],56)
   }
   spoke([0,low,0]);
  }else if(style==='lantern'){
   // An architectural open frame with stepped, chamfered shoulders.
   const x=H+.85*W,y=R+.74*W;
   top=y+2*A+F;
   const bot=-y-2*A-.6;
   for(const s of [-1,1]){
    const points=[[0,top],[s*x*.69,top-A],[s*x,y],[s*x,-y],[s*x*.66,bot+A*.43],[0,bot]];
    for(let i=1;i<points.length;i++)brace([...points[i-1],0],[...points[i],0],.38*W);
    for(let i=0;i<2;i++){
     const X=s*(x+(.73+i*.68)*W),Y=y*(.97-.21*i);
     brace([X,-Y,0],[X,Y,0],.36*W);
     for(const j of [-1,1])brace([X,j*Y,0],[s*x,j*Y,0],.37*W)
    }
    spoke([s*x,0,0],.27*W)
   }
   for(const y of [top-A-.17,bot+A+.17]){
    brace([0,y>0?top:bot,0],[0,y,0]);
    jewel(0,y,.1)
   }
  }else if(style==='knot'){
   // The crossover has two distinct heights so the ribbon interlaces.
   const gap=R*1.54+.4,upper=gap+R+F,lower=-R-.22;
   top=upper;
   ribbon(t=>{
    const a=t*tau,k=cos(a);
    return [1.25*H*sin(2*a)*(1+.17*k),gap-(k>0?gap-lower:upper-gap)*k,
     .55*W*sin(a)]
   },t=>[W*(.5+.18*cos(t*tau*2)),W*.39,sin(t*2*tau)*.69],120,true);
   spoke([0,lower,0])
  }else if(style==='fan'){
   // Each fan spoke supports a scallop in a five-stone fringe.
   top=R+.28*W;
   const distance=2.5*R+F;
   const station=t=>[distance*sin(t),top-distance*cos(t),.15];
   for(let i=-2;i<=2;i++){
    const a=.34*i,[x,y,z]=station(a);
    ribbon(t=>[x*t,top+(y-top)*t,z*t],t=>vein(.26,.54+.33*t),20);
    jewel(x,y,.3);
    if(i<2){
     ribbon(t=>station(a+.34*t),()=>[W*.4,W*.33],12);
     // Scalloped openwork echoes the eyes of a peacock's train.
     ribbon(t=>{
      const angle=a+.34*t,r=distance*(.84-.17*sin(t*PI));
      return [r*sin(angle),top-r*cos(angle),.12]
     },t=>[W*(.22+.12*sin(PI*t)),W*.24],18)
    }
   }
  }
  // A small backplate bridges a centre's gallery to the stock. Continue
  // the post from its rear plane so the wearable length is independent of
  // the setting depth, even with a slim wire frame and a raised basket.
  setting([0,0,base]);
  wire(pole,[0,0,base+.03],max(.46*W,p.type==='earrings'?r:0,v===0?w*.23:0));
  if(p.type==='pendant')bail(top,0,tipX);
  else if(pinBack)pin(pole);
  else if(style!=='cascade'){
   const eye=eyelet(tipX,top,0),rad=max(.97,min(1.45,w*.24));
   loop([tipX,eye+.77,0],Y,[.63,0,.7766],1.39,.9,.27);
   const ball=[tipX,eye+1.89+rad,0];
   bead(ball,rad);
   pin(shift(ball,Z,-rad*.91))
  }
 }
 if(isMotif(p)){
  motif();
  if(p.type==='earrings'){
   volume*=2;
   if(draw){
    // Mirror handed forms like the tea leaf, retaining the UV orientation
    // of the facets. Reserve the full bounds and clearance for the posts.
    let end=-Infinity;
    for(const mesh of meshes)for(const pt of mesh.p)end=max(end,pt[0]);
    const shiftX=end+1.4+.18*L;
    for(const m of meshes.slice()){
     m.pairSide=1;
     const points=m.p.map(pt=>{
      pt[0]-=shiftX;
      const q=pt.slice();q[0]*=-1;q[3]*=-1;
      return q
     });
     meshes.push({...m,p:points,pairSide:2})
    }
   }
  }
 }else if(p.type==='bangle'){
  const a=(D+T)/2,b=((style==='oval'?D*.84:D)+T)/2;
  const arc=tau*(style==='cuff'?.73:1);
  // The flatter wrist side shifts the D-section's area centroid inward
  // by 0.06054 half-thicknesses. Its path is shorter by offset × turn.
  const length=ellipse(a,b)*arc/tau-(p.profile==='half'?.06054316*T/2*arc:0);
  tube(length,W/2,T/2,quick?128:320,u=>{
   const t=arc*(u-.5);
   return [[a*sin(t),0,b*cos(t)],unit([a*cos(t),0,-b*sin(t)]),Y]
  },style==='cuff',p.profile);
  // Spread even and odd counts symmetrically, reserving the projected
  // width of each setting at the smallest radius. Orient the whole seat
  // on the surface normal, which differs from the radius on an oval.
  const count=centreCount(p),step=max(.24,2*Math.atan2(spanX/2+.86,b));
  for(let i=0;i<count;i++){
   const t=step*(i-(count-1)/2);
   const normal=unit([b*sin(t),0,a*cos(t)]);
   const o=shift([a*sin(t),0,b*cos(t)],normal,T/2-.12);
   setting(o,Math.atan2(normal[0],normal[2]),i)
  }
 }else if(p.type==='nose'){
  const o=[0,0,0],end=[0,0,-L];
  setting(o);pad(o,r);wire(o,end,r,style==='straight');
  if(style!=='straight'){
   const b=max(.83,2.4*r),R=p.coil??1.8,arc=tau*.82,dz=.58;
   // Join the bend tangentially to either a flat tail or a pitched coil.
   const angle=style==='bend'?PI/2:Math.atan2(R*arc,dz);
   const elbow=t=>[b*(1-cos(t)),0,-L-b*sin(t)];
   tube(angle*b,r,r,quick?12:28,u=>{
    const t=angle*u;
    return [elbow(t),[sin(t),0,-cos(t)],Y]
   });
   const bend=elbow(angle);
   if(style==='bend'){
    wire(bend,shift(bend,X,p.tail??3.7),r,true)
   }else{
    const point=t=>shift(bend,[R*sin(t),R*(1-cos(t)),-t*dz/arc]);
    const tangent=t=>unit([R*cos(t),R*sin(t),-dz/arc]);
    const radial=t=>[-sin(t),cos(t),0];
    tube(hypot(R*arc,dz),r,r,quick?45:98,u=>{
     const t=arc*u;
     return [point(t),tangent(t),radial(t)]
    });
    tip(point(arc),tangent(arc),r,radial(arc))
   }
  }
 }else if(p.type==='earrings'){
  const across=max(w,spanX)+2*rim;
  const spacing=style==='hoop'?max(across+3,D*.75+2*G):across+2.3+L*.49;
  for(const x of [-spacing/2,spacing/2]){
   const o=[x,0,0],startMesh=meshes.length;
   if(style==='hoop'){
    // A straight post cuts a chord below the top of a round hoop.
    // Lift the upper arcs by the lost height, with tangent extensions
    // down both sides. Inside width and clearance under the post are D.
    const R=D/2+r,y=R,start=Math.asin(L/(2*R));
    const top=R*(PI/2-start),lift=R*(1-cos(start)),length=2*(top+lift)+PI*R;
    tube(length,r,r,quick?82:180,u=>{
     const d=min(u,1-u)*length,sign=u<.5?1:-1;
     if(d>=top&&d<top+lift)return [[x,top+lift-d,sign*R],[0,-sign,0],X];
     const t=d<top?start+d/R:PI/2+(d-top-lift)/R;
     return [[x,R*cos(t)+(d<top?lift:0),sign*R*sin(t)],[0,-sign*sin(t),cos(t)],X]
    },true);
    wire([x,y,-L/2],[x,y,L/2],r);
    bead([x,y,-L/2],r*2);
    bead([x,y,L/2],r*1.6);
    setting([x,0,R+r-.14])
   }else{
    setting(o);pad(o,r);
    if(style==='stud')pin(o);
    else{
     // The small jump link joins an eyelet on the drop to a ball stud.
     const top=spanY/2+rim,eye=eyelet(x,top+.12,0);
     wire([x,0,-.12],[x,top+.18,-.12],.29);
     const rad=max(1.05,min(1.7,w*.25));
     const ball=[x,eye+rad+1.8,0];
     loop([x,eye+.73,0],Y,[.6,0,.8],1.36,.88,.29);
     bead(ball,rad);
     pin(shift(ball,Z,-rad*.91))
    }
   }
   for(let k=startMesh;k<meshes.length;k++)meshes[k].pairSide=x<0?1:2
  }
 }else if(p.type==='pendant'){
  if(style==='circle'){
   const R=(D+G)/2,y=-D/2+l/2+.46;
   loop([0,0,0],X,Y,R,R,r);
   wire([0,-D/2,0],[0,y,0],min(.5,r));
   setting([0,y,.04]);bail(R+r*.81,0)
  }else if(style==='bar'){
   bar();setting([0,0,T/2-.08]);bail(D/2-.1,0)
  }else{
   setting([0,0,0]);
   wire([0,0,0],[0,spanY/2+rim+.13,0],.34);
   bail(spanY/2+rim+.08,0)
  }
 }
 if(!draw)return volume;
 // Keep a bangle centred on the wrist. Centre every other piece on
 // its bounds, including the backs of posts and the hanging hardware.
 if(p.type!=='bangle'){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const mesh of meshes)for(const point of mesh.p)for(let i=0;i<3;i++){
   lo[i]=min(lo[i],point[i]);hi[i]=max(hi[i],point[i])
  }
  const mid=lo.map((x,i)=>(x+hi[i])/2);
  for(const mesh of meshes)for(const point of mesh.p)for(let i=0;i<3;i++)point[i]-=mid[i]
 }
 return meshes
}

export function pieceBodyVolume(p,c,v){
 return build(p,c,v,false,false)
}
export function pieceMeshes(p,c,v,quick=false){
 return build(p,c,v,true,quick)
}
