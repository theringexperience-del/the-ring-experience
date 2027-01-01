// The editable model is made of a silhouette, a relief field, a side profile
// and individual stone heads. Photos, EXIF and customer data stay out of it.
(()=>{
'use strict';
const {components,geometry,colorOf,close,pixelsFrom}=window.PhotoRegions;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const full={x:0,y:0,w:1,h:1};
const cuts=['round','oval','pear','emerald','cushion','marquise','princess','trillion','hexagon','heart','rough'];
const colours=['#174ea9','#e8eef4','#bc1741','#118965','#8745b3','#e4aa2c','#50bad9','#de6995'];
const metals=['yellow','rose','silver','white'],finishes=['polished','satin','hammered','brushed'];
const types={pendant:[22,1.6],earrings:[28,1.4],bangle:[65,3],nose:[4,1],ring:[21,2],other:[20,1.5]};
const limits=26;
function bounds({mask,w,h}){
 let l=w,t=h,r=-1,b=-1,n=0;
 for(let i=0;i<w*h;i++)if(mask[i]){
  const x=i%w,y=(i/w)|0;
  if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;n++
 }
 if(!n)return {l:0,t:0,n:0,width:0,height:0,size:0};
 const width=r+1-l,height=b+1-t;
 return {l,t,width,height,n,size:Math.max(width,height)}
}
function tidy(src,mask,alpha){
 const {w,h,n}=src;
 const solid=alpha?mask:close(mask,w,h,Math.min(w,h)>=105?2:1);
 const parts=components(solid,w,h,Math.max(4,n*.00009));
 const keep=new Uint8Array(n);
 const main=parts[0];
 if(!main)return keep;
 for(const p of parts){
  if(p!==main&&(p.size<main.size*.002||p.edge&&p.size<main.size*.15))continue;
  for(const i of p.pixels)keep[i]=1
 }
 if(!alpha){
  // Bridge specular glints. Large pierced areas and bangle bores must remain open.
  for(const p of components(keep.map(x=>1-x),w,h,1)){
   if(!p.edge&&p.size<Math.min(105,main.size*.005))for(const i of p.pixels)keep[i]=1
  }
 }
 return keep
}
function segment(src,sensitivity=0){
 const tuned=window.OutlineSegment?.(src,sensitivity);
 if(tuned)return tuned;
 const {w,h,data,n,noise,diff}=src;
 let clear=0;
 for(let i=0;i<n;i++)if(data[i*4+3]<18)clear++;
 const alpha=clear>.015*n;
 const limit=clamp(20+noise*1.85+sensitivity,3,125);
 const raw=new Uint8Array(n);
 for(let i=0;i<n;i++){
  const a=data[4*i+3];
  if(alpha)raw[i]=+(a>=clamp(114+sensitivity*2.7,20,245));
  else raw[i]=+(a>94&&diff[i]>limit)
 }
 const mask=tidy(src,raw,alpha),b=bounds({mask,w,h});
 const suspect=!alpha&&(noise>19||b.n>.77*n||
  (b.n>.48*n&&b.width>.9*w&&b.height>.74*h)||
  (b.width>=w*.99&&b.height>=h*.99));
 return {mask,suspect,empty:b.size<12||b.n<48}
}
// Separate saturated stones from the independent facet-based detection
// of clear centres and small accents. Never infer a species from colour.
function details(src,mask,centre=window.OutlineAccents?.centre?.(src)){
 const {n,w,h,chroma,hue,luma}=src,colour=new Uint8Array(n);
 let gold=0,rose=0,metal=0;
 for(let i=0;i<n;i++)if(mask[i]&&luma[i]>25&&luma[i]<240){
  const c=chroma[i],a=hue[i];
  if(c>32&&c>luma[i]*.215&&(a>=85&&a<=349||a<=8||a>350&&c>72))colour[i]=1;
  else{
   metal++;
   if(c>23&&a>=26&&a<59)gold++;
   else if(c>26&&a>8&&a<26)rose++
  }
 }
 const gems=[];
 for(const p of components(close(colour,w,h,2),w,h,Math.max(20,n*.00045))){
  if(p.edge||p.density<.36||p.size>.27*n)continue;
  const g=geometry(p,w,undefined,true);
  if(g.width<5||g.length/g.width>2.65||p.size<.46*g.width*g.length)continue;
  const samples=p.pixels.filter(i=>colour[i]);
  if(samples.length<p.size*.44)continue;
  const angle=Math.round(g.angle*180/Math.PI);
  const stone={x:clamp(g.x,0,w),y:clamp(g.y,0,h),width:g.width,length:g.length,angle:((angle+540)%360)-180,
   shape:g.shape,color:colorOf(src,{pixels:samples}),setting:'bezel',lift:0};
  if(g.edge)stone.edge=g.edge;
  gems.push(stone);
  if(gems.length===limits)break
 }
 if(centre){
  // Suppress false tiny heads on facets, even after an angle change.
  const a=centre.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  for(let i=gems.length-1;i>=0;i--){
   const g=gems[i],x=g.x-centre.x,y=g.y-centre.y;
   if(Math.abs(x*c+y*s)<.55*centre.width&&Math.abs(y*c-x*s)<.55*centre.length)gems.splice(i,1)
  }
  gems.unshift(centre);gems.length=Math.min(limits,gems.length)
 }
 if(window.OutlineAccents)gems.push(...window.OutlineAccents(src,mask,gems).slice(0,limits-gems.length));
 return {gems,metal:gold>metal*.19&&gold>=rose?'yellow':rose>metal*.22?'rose':'silver'}
}
function fromPhoto(image,box=full,type='other',src=pixelsFrom(image,box,320),centre=window.OutlineAccents?.centre?.(src)){
 const {w,h}=src;
 const cut=segment(src),{mask,empty}=cut,area=bounds({w,h,mask});
 const {metal,gems}=details(src,mask,centre);
 const main=gems.length===1?gems[0]:null;
 const band=type==='ring'&&!empty&&main&&window.OutlineBand?.fit(src,main)||undefined;
 const suspect=!band&&(cut.suspect||(type==='ring'&&(area.n>.65*w*h||area.n>.73*area.width*area.height)));
 if(!Object.hasOwn(types,type))type='other';
 const [length,depth]=types[type];
 const size=band?band[1]-band[0]:area.size,unit=Math.min(280/Math.max(w,h),length/Math.max(24,size));
 if(centre)centre.sample=true;
 if(band?.[6])main.setting='half';
 return {src,suspect,empty,model:{type,w,h,mask,band,unit,depth:band?Math.min(2,band[5]*unit*.84):depth,round:.74,height:new Float32Array(w*h),
  profile:null,metal:band&&metal==='silver'?'yellow':metal,karat:18,finish:'polished',gems:empty||suspect?[]:gems,calibrated:false}}
}
// A second view must be upright, turned 90 degrees about the vertical
// axis. Fit its visible width at each height. The shared vertical axis
// sets the scale independently of pixel density, margins and cropping.
function sideProfile(src){
 const {w,h}=src,{mask,suspect,empty}=segment(src);
 const {l,t,width,height}=bounds({w,h,mask});
 if(empty||suspect||width<4||height<20)throw Error('Use one upright side view with a plain background and a small margin.');
 const bodies=components(mask,w,h,Math.max(10,.015*width*height)).filter(part=>part.height>.52*height);
 if(bodies.some((a,i)=>bodies.some((b,j)=>i!==j&&a.left+a.width+1<b.left)))
  throw Error('Use the side view of just one piece.');
 const rows=new Float32Array(height);
 for(let y=t;y<t+height;y++){
  let a=l,b=l+width-1;
  while(a<=b&&!mask[y*w+a])a++;
  while(b>=a&&!mask[y*w+b])b--;
  rows[y-t]=Math.max(0,b-a+1)
 }
 const profile=[];
 for(let i=0;i<96;i++){
  let sum=0,count=0;
  const y=Math.round(i*(height-1)/95),r=Math.max(1,Math.round(height*.012));
  for(let j=y-r;j<=y+r;j++)if(rows[j]){sum+=rows[j];count++}
  profile.push(count?clamp(sum/(count*width),.12,1):.2)
 }
 const peak=Math.max(...profile);
 return {ratio:width*peak/height,profile:profile.map(a=>a/peak)}
}
function scaleSide(mesh,model,b){
 const {profile,unit,h}=model;
 const step=Math.max(1,b.height-1)*unit/95;
 function sample(p){
  const u=clamp(p,0,95),i=Math.floor(u);
  return profile[i]+(profile[Math.min(95,i+1)]-profile[i])*(u-i)
 }
 for(const v of mesh.source){
  const u=((h/2-b.t-.5)*unit-v[1])/step,s=sample(u);
  const slope=(sample(u-1)-sample(u+1))/(2*step);
  // Transform the normals with the inverse transpose of the variable stretch.
  v[5]/=s;v[4]-=v[5]*v[2]*slope;v[2]*=s;
  const d=Math.hypot(v[3],v[4],v[5])||1;
  for(let k=3;k<=5;k++)v[k]/=d
 }
}
function surface(model,quick=false){
 if(model.band)return window.OutlineBand.build(model,quick);
 const {w,h,mask,height,depth,round,unit}=model;
 const b=bounds(model);
 if(b.size<5||b.n<20)throw Error('No clear outline. Crop closer or brush in the shape.');
 const meshes=window.OutlineMesh.build({w,h,mask,height,depth,round,span:unit*Math.max(w,h),quick});
 if(model.profile)for(const mesh of meshes){scaleSide(mesh,model,b);delete mesh.volume}
 return meshes
}
function config(s){
 return {diameter:17.3,width:2.4,thickness:1.5,style:'classic',profile:'round',turn:0,
  finish:s.finish,metal:s.metal,karat:s.karat,gems:[],bare:true}
}
// Transfer a separate, editable setting from the native ring geometry.
// The same head can be moved or replaced without remeshing the outline.
function heads(s,quick=false,sample){
 const out=[],b=bounds(s);
 for(const [i,g] of s.gems.entries()){
  const {unit,w,h}=s;
  const height=s.height[clamp(Math.floor(g.y),0,h-1)*w+clamp(Math.floor(g.x),0,w-1)];
  const factor=s.profile?.[clamp(Math.round((g.y-b.t)*95/b.height),0,95)]??1;
  const top=s.depth*(.5+height)*factor;
  const x=(g.x-w/2)*unit,y=(h/2-g.y)*unit;
  const theta=g.angle*Math.PI/180,cs=Math.cos(theta),sn=Math.sin(theta);
  const width=g.width*unit,length=g.length*unit,sz=clamp(width,2.5,8),k=width/sz;
  const gem={name:'Custom',shape:g.shape,color:g.color,width:sz,length:sz*clamp(length/width,.52,3.5),mountScale:.66};
  if(g.edge)gem.edge=g.edge;
  if(sample&&g.sample&&g.color===sample.color&&g.shape===sample.shape)gem.texture=sample.texture;
  const set=window.pieceHead({...config(s),setting:g.setting==='half'?'half':undefined,gems:[gem],bare:false},g.setting==='claw'?1:0,quick||i>3);
  let base=Infinity,peak=-Infinity;
  for(const m of set)for(const v of m.p){
   if(!m.mat.gem)base=Math.min(base,v[2]);
   peak=Math.max(peak,v[2])
  }
  const ky=length/gem.length;
  const zScale=Math.min(k,(width*.59+s.depth*.35)/(peak-base));
  const rise=(s.band?-.72*s.depth:top-Math.min(s.depth*.52,zScale*(peak-base)*.51))+g.lift;
  for(const m of set){
   const source=m.p.map(v=>{
    const q=v.slice();
    q[0]=x+k*v[0]*cs+ky*v[1]*sn;q[1]=y-k*v[0]*sn+ky*v[1]*cs;
    q[2]=rise+zScale*(v[2]-base);
    q[3]=v[3]*cs+v[4]*sn*k/ky;q[4]=-v[3]*sn+v[4]*cs*k/ky;q[5]=v[5]*k/zScale;
    const d=Math.hypot(q[3],q[4],q[5])||1;
    for(let a=3;a<6;a++)q[a]/=d;
    return q
   });
   out.push({...m,source,p:source.map(v=>v.slice()),seat:i,mat:m.mat.gem?{...m.mat,angle:(m.mat.angle||0)+theta}:m.mat})
  }
 }
 return out
}

function write(model){
 const {w,h,type,unit,depth,round,metal,karat,finish,calibrated,mask,height,profile,gems}=model;
 const pack=values=>{
  let data='';
  for(let i=0;i<values.length;i+=8192)data+=String.fromCharCode(...values.subarray(i,i+8192));
  return btoa(data)
 };
 const pixels=mask.map((v,i)=>v?80+Math.round(clamp(height[i],-.45,1)*175):0);
 return JSON.stringify({format:'Ring Studio outline 1',w,h,type,unit,depth,round,metal,karat,finish,calibrated,
  band:model.band,pixels:pack(pixels),profile,gems:gems.map(({x,y,width,length,angle,lift,color,shape,setting,edge})=>
  ({x,y,width,length,angle,lift,color,shape,setting,edge}))})
}
function read(text){
 const reject=()=>{throw Error('This file is not a valid Ring Studio outline. Choose an exported JSON file.')};
 if(typeof text!=='string'||text.length>320000)reject();
 let s,bytes;
 try{s=JSON.parse(text);bytes=atob(s.pixels)}catch{reject()}
 const range=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
 const {w,h,type,unit,depth,round,metal,karat,finish,profile,calibrated}=s;
 if(s.band!==undefined&&(type!=='ring'||profile!==null||!window.OutlineBand?.valid(s.band,w,h)))reject();
 if(s.format!=='Ring Studio outline 1'||![w,h].every(v=>Number.isInteger(v)&&range(v,4,384))||
   w*h!==bytes.length||typeof type!=='string'||!Object.hasOwn(types,type)||!range(unit,.0001,320/Math.max(w,h))||
   !range(depth,.05,60)||!range(round,0,1)||!metals.includes(metal)||![9,14,18,22].includes(karat)||
   !finishes.includes(finish)||typeof calibrated!=='boolean'||!Array.isArray(s.gems)||s.gems.length>limits||
   profile!==null&&(!Array.isArray(profile)||profile.length!==96||!profile.every(v=>range(v,.05,1))))reject();
 const mask=new Uint8Array(w*h),height=new Float32Array(w*h);
 for(let i=0;i<mask.length;i++)if(bytes.charCodeAt(i)){
  mask[i]=1;
  height[i]=clamp((bytes.charCodeAt(i)-80)/175,-.44999,1)
 }
 const gems=s.gems.map(({x,y,width,length,angle,lift,color,shape,setting,edge})=>{
  if(!range(x,0,w)||!range(y,0,h)||![length,width].every(v=>range(v,1,512))||
   !range(angle,-180,180)||!range(lift,-12,12)||typeof color!=='string'||!/^#[0-9a-f]{6}$/i.test(color)||
   !cuts.includes(shape)||!['claw','bezel','half'].includes(setting)||
   edge!==undefined&&(!Array.isArray(edge)||edge.length!==64||!edge.every(v=>range(v,.5,1.45))))reject();
  return {x,y,width,length,angle,lift,color,shape,setting,edge}
 });
 return {w,h,type,unit,depth,round,metal,karat,finish,profile,calibrated,mask,height,gems,band:s.band}
}
// OBJ groups keep the body, each setting and each gem independently editable.
// Source vertices remain in real model space after any preview rotation.
function obj(s,meshes){
 const parts=['# Ring Studio • units mm • visual model • '+(s.calibrated?'user scale':'estimated scale')+'\n'];
 let offset=1,last='';
 for(const {source,indices,n,m,mat,seat} of meshes){
  const name=mat===1?'body':(mat.gem?'stone_':'setting_')+(seat+1);
  if(last!==name){
   parts.push('o '+name+'\nusemtl '+(mat.gem?'gem_'+s.gems[seat].color.slice(1):s.metal+'_'+s.finish)+'\n');
   last=name
  }
  let rows='';
  for(const v of source)rows+='v '+v[0].toFixed(6)+' '+v[1].toFixed(6)+' '+v[2].toFixed(6)+'\n';
  const face=(i,j,k)=>{rows+='f '+(offset+i)+' '+(offset+j)+' '+(offset+k)+'\n'};
  if(indices)for(let i=0;i<indices.length;i+=3)face(indices[i],indices[i+1],indices[i+2]);
  else for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const a=i*(m+1)+j,b=a+m+1;
   face(a,b,a+1);face(b,b+1,a+1)
  }
  parts.push(rows);
  offset+=source.length
 }
 return parts
}
window.OutlineModel={full,limits,metals,cuts,finishes,colours,bounds,fromPhoto,details,segment,sideProfile,surface,heads,config,read,write,obj};
})();
