// Detect clear faces surrounded by warm metal. A pale stripe alone
// cannot distinguish a polished rail from a stone. Require an isolated,
// compact face with facets and a visible rim, or a repeating group.
(()=>{
'use strict';
window.OutlineAccents=function(src,mask,existing=[]){
 const {w,h,n,hue,chroma,luma}=src;
 const warm=new Uint8Array(n),neutral=new Uint8Array(n);
 let area=0,metal=0;
 for(let i=0;i<n;i++)if(mask[i]){
  area++;
  if(chroma[i]>23&&hue[i]>11&&hue[i]<58){warm[i]=1;metal++}
  else if(chroma[i]<30&&luma[i]>105)neutral[i]=1
 }
 if(metal<Math.max(25,.105*area))return [];
 const candidates=[];
 for(const p of window.PhotoRegions.components(neutral,w,h,22)){
  const {x,y,width,height,density,pixels,size}=p;
  const minor=Math.min(width,height),major=Math.max(width,height);
  if(p.edge||minor<5||density<.56||minor<.72*major||size>.43*area)continue;
  const radius=Math.sqrt(size/Math.PI);
  // Coloured stones often have small areas of white glare. Check
  // overlap in the stone's own local axes before proposing another.
  if(existing.some(g=>{
   const a=g.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),u=x-g.x,v=y-g.y;
   return Math.hypot((u*c+v*s)/(.49*g.width+radius*.74),(v*c-u*s)/(.49*g.length+radius*.74))<1
  }))continue;
  let total=0,squares=0,xx=0,yy=0,xy=0,count=0,contrast=0;
  for(const i of pixels){
   const l=luma[i];total+=l;squares+=l*l;
   const dx=i%w+.5-x,dy=Math.floor(i/w)+.5-y;
   if(dx*dx+dy*dy>.7*radius*radius)continue;
   const u=luma[i+1]-luma[i-1],v=luma[i+w]-luma[i-w];
   xx+=u*u;yy+=v*v;xy+=u*v;
   if(u*u+v*v>830)contrast++;
   count++
  }
  const mean=total/size,dev=Math.sqrt(Math.max(0,squares/size-mean*mean));
  if(mean<143||mean>235||dev<15||count<size*.44||contrast<count*.22)continue;
  const alignment=Math.hypot(xx-yy,2*xy)/Math.max(1,xx+yy);
  if(alignment>.83)continue;
  // Look radially for gold beyond the bright face. The same approach
  // works with a clear cut-out and an opaque photographic background.
  let rim=0;
  for(let j=0;j<24;j++){
   const a=j*Math.PI/12,c=Math.cos(a),s=Math.sin(a);
   for(let d=.9*radius;d<radius*1.38+2;d++){
    const u=Math.floor(x+c*d),v=Math.floor(y+s*d);
    if(u<0||u>=w||v<0||v>=h)break;
    if(warm[u+w*v]){rim++;break}
   }
  }
  if(rim<5)continue;
  candidates.push({x,y,radius,dev,alignment,rim})
 }
 return candidates.filter(p=>{
  if(p.radius>=5&&p.dev>21&&p.rim>=9&&p.alignment<.72)return true;
  return candidates.some(q=>p!==q&&Math.abs(p.radius-q.radius)<p.radius*.32&&
   Math.hypot(p.x-q.x,p.y-q.y)<p.radius*25)
 }).map(({x,y,radius})=>({x,y,width:2*radius,length:2*radius,angle:0,shape:'round',
  color:'#e8eef4',setting:'bezel',lift:0}))
};
// A large clear stone can reflect the same colour as its background,
// fragmenting into many small glints in the silhouette. Measure the face
// directly from the original pixels, before any background removal.
window.OutlineAccents.centre=function(src){
 const {components,geometry,close,principalAxis}=window.PhotoRegions;
 const {w,h,n,data,luma,chroma,hue}=src;
 const marks=new Uint8Array(n);
 // Scale the brightness tests to a robust white point. Bound the
 // allowed colour cast so yellow reflections can appear inside the
 // face without joining the surrounding gold to the measured stone.
 const tones=new Uint32Array(256),colours=new Uint32Array(256);
 let visible=0;
 for(let i=0;i<n;i++)if(data[4*i+3]>=128){
  tones[luma[i]|0]++;colours[chroma[i]|0]++;visible++
 }
 const top=(hist,q)=>{
  let i=255;
  for(let tail=q*visible;i>0&&tail>hist[i];i--)tail-=hist[i];
  return i
 };
 const exposure=Math.max(200,top(tones,.005))/255;
 const neutralCut=Math.min(64,Math.max(52,Math.floor(top(colours,.05)*.45)));
 let count=0;
 for(let y=3;y<h-3;y++)for(let i=y*w+3;i<y*w+w-3;i++){
  if(data[4*i+3]<128||chroma[i]>neutralCut)continue;
  let hi=0,lo=255,neutral=0,xx=0,xy=0,yy=0;
  for(let j=i-2*w;j<=i+2*w;j+=w)for(let k=j-2;k<=j+2;k++){
   if(data[4*k+3]<128)continue;
   const u=luma[k+1]-luma[k-1],v=luma[k+w]-luma[k-w];
   xx+=u*u;xy+=u*v;yy+=v*v;
   hi=Math.max(hi,luma[k]);lo=Math.min(lo,luma[k]);neutral+=+(chroma[k]<neutralCut)
  }
  if(neutral<17||hi<167*exposure||hi-lo<55*exposure)continue;
  // A glint along a smooth rail has only one strong gradient direction.
  const weak=(xx+yy-Math.hypot(xx-yy,2*xy))/2;
  if(weak>3800*exposure*exposure&&weak>.085*(xx+yy)){marks[i]=1;count++}
 }
 const min=Math.max(110,n*.004);
 if(count<min*.35||count>n*.42)return null;
 const groups=components(close(marks,w,h,3),w,h,min);
 const p=groups[0],span=Math.max(w,h);
 if(!p||p.edge||p.density<.38||Math.min(p.width,p.height)<span*.078||
   p.size>n*.45||p.central<.65||groups.some(q=>q!==p&&q.size>.55*p.size))return null;
 let votes=0,light=0,bright=0,dark=0,near=0,far=0;
 for(const i of p.pixels){
  votes+=marks[i];light+=luma[i];bright+=+(luma[i]>218*exposure);dark+=+(luma[i]<154*exposure);
  // Facet interiors have some continuity. Uncorrelated pixel noise
  // has just as much variation between adjacent samples as across two.
  near+=(luma[i+1]-luma[i])**2+(luma[i+w]-luma[i])**2;
  far+=(luma[i+1]-luma[i-1])**2+(luma[i+w]-luma[i-w])**2
 }
 if(votes<p.size*.35||light<p.size*139*exposure||bright<p.size*.07||dark<p.size*.055||near>far*.81)return null;
 const axis=principalAxis(p,w)-Math.PI/2;
 let g=geometry(p,w,axis);
 if(g.shape==='pear'&&g.edge){
  // Occluded facets at a claw can skew the principal axis. Match the
  // two measured shoulders, retaining the actual shape of each side.
  let best=Infinity;
  for(let j=-6;j<=6;j++){
   const b=geometry(p,w,axis+j*Math.PI/90);
   if(!b.edge||b.shape!=='pear')continue;
   let loss=0;
   for(let k=1;k<32;k++)loss+=(b.edge[k]-b.edge[64-k])**2;
   if(loss<best){best=loss;g=b}
  }
 }else{
  const box=geometry(p,w,undefined,true);
  // A number of equally tight boxes fit an oval. Its long axis gives
  // a steadier angle than the orientation of any one pixelated edge.
  if(g.shape!=='oval'||box.shape!=='oval'||!g.edge)g=box
 }
 if(!g.edge||g.width<16||g.length>g.width*2.5||g.length>span*.8||
   p.size<.46*g.width*g.length)return null;
 // Require a drop in facet activity just outside the girdle and
 // evidence of a surrounding warm or contrasting white metal mount.
 const c=Math.cos(g.angle),s=Math.sin(g.angle);
 let rim=0,outside=0;
 for(let k=0;k<64;k++){
  const a=k*Math.PI/32,x=Math.sin(a)*g.width*g.edge[k]/2,y=-Math.cos(a)*g.length*g.edge[k]/2;
  let metal=false;
  for(let j=10;j<=14;j++){
   const u=Math.floor(g.x+(x*c-y*s)*j/10),v=Math.floor(g.y+(y*c+x*s)*j/10);
   if(u<0||v<0||u>=w||v>=h)continue;
   const i=u+v*w;
   if(data[i*4+3]<128)continue;
   if(j>10)outside+=marks[i];
   if(chroma[i]>neutralCut&&hue[i]>10&&hue[i]<60||chroma[i]<31&&luma[i]<131)metal=true
  }
  if(metal)rim++
 }
 if(rim<12||outside>48)return null;
 const angle=((Math.round(g.angle*1800/Math.PI)+5400)%3600-1800)/10;
 return {...g,angle,color:'#e8eef4',setting:'bezel',lift:0}
};
})();
