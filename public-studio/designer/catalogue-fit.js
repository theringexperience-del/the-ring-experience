// Recognize a still from the showroom's standard viewing angle. Offer the
// editable starter only after both the outline and reflections match.
(()=>{
'use strict';
const pose={az:.32,elev:.457,roll:-.19};
const size=112,cache=new WeakMap();
function fingerprint(src,rendered){
 const {fg,data,chroma,luma,diff,n,w,h,noise}=src;
 const {close,components}=window.PhotoRegions;
 let dark=0,tinted=0;
 for(let i=0;i<n;i+=3)if(!fg[i]&&luma[i]<108&&data[4*i+3]>120){
  dark++;if(chroma[i]>17)tinted++
 }
 const colour=dark>n*.065&&tinted>dark*.66;
 const mask=rendered?fg.map((_,i)=>+(data[4*i+3]>127)):
  close(fg.map((p,i)=>+(data[4*i+3]>110&&(colour?chroma[i]<16||luma[i]>122||diff[i]>43:
   p&&(diff[i]>Math.max(25,noise*3)||data[4*i+3]<225)))),w,h,2);
 const body=components(mask,w,h,n*.03)[0];
 if(!body||body.edge||body.width<68||body.height<35)return;
 // In the default studio light, bare metal has a consistent hue.
 // Disallow mixed colours and reject a changed alloy.
 const aspect=body.height/body.width;
 if(aspect<.50||aspect>.90)return;
 const metal=new Uint8Array(n);
 let warm=0,rose=0;
 for(const i of body.pixels){
  metal[i]=1;
  if(chroma[i]>28){warm++;if(src.hue[i]<26)rose++}
 }
 const alloy=warm<body.size*.08?'silver':warm<body.size*.75?null:
  rose>warm*.75?'rose':rose<warm*.2?'yellow':null;
 if(!alloy)return;
 const scale=Math.max(body.width,body.height)/size;
 const values=new Int16Array(size*size).fill(-1);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const px=Math.floor(body.x+(x+.5-size/2)*scale),py=Math.floor(body.y+(y+.5-size/2)*scale);
  const i=px+py*w;
  if(px>=0&&px<w&&metal[i])values[y*size+x]=luma[i]
 }
 // Average over neighboring metal pixels to tolerate resizing and
 // image compression without bleeding the background into the metal.
 const light=values.map((v,i)=>{
  if(v<0)return -1;
  let sum=v,count=1;
  for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
   const t=values[i+y*size+x];
   if(i%size+x>=0&&i%size+x<size&&t>=0){sum+=t;count++}
  }
  return sum/count
 });
 return {light,alloy}
}
function compare(a,b){
 let union=0,n=0,x=0,y=0,xx=0,yy=0,xy=0;
 for(let i=0;i<a.length;i++){
  const u=a[i],v=b[i];
  if(u>=0||v>=0)union++;
  if(u<0||v<0)continue;
  n++;x+=u;y+=v;xx+=u*u;yy+=v*v;xy+=u*v
 }
 const overlap=n/union;
 const correlation=(n*xy-x*y)/Math.sqrt((n*xx-x*x)*(n*yy-y*y))||0;
 return {overlap,correlation,score:(overlap+correlation)/2}
}
function reference(item){
 if(!cache.has(item)){
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=162;
  const {c,variant}=item.model;
  window.drawRing(canvas,c,variant,{...pose,quick:true,zoom:1});
  cache.set(item,fingerprint(window.PhotoRegions.pixelsFrom(canvas,{x:0,y:0,w:1,h:1},256),true))
 }
 return cache.get(item)
}
function find(image,box,analysis){
 if(analysis?.stones?.length||!window.starterDesign||!window.drawRing||!window.PhotoRegions)return null;
 const source=fingerprint(window.PhotoRegions.pixelsFrom(image,box||{x:0,y:0,w:1,h:1},320));
 if(!source)return null;
 const hits=[];
 for(let i=1;;i++){
  const item=window.starterDesign('sample-'+i);
  if(!item||item.id!=='sample-'+i)break;
  if(!item.model.c.bare||item.model.c.metal!==source.alloy)continue;
  const target=reference(item);
  if(target)hits.push({item,...compare(source.light,target.light)})
 }
 hits.sort((a,b)=>b.score-a.score);
 const best=hits[0];
 if(!best||best.overlap<.925||best.correlation<.915||best.score<.928||best.score-(hits[1]?.score||0)<.06)return null;
 const {item,overlap,correlation}=best;
 return {id:item.id,title:item.title,model:structuredClone(item.model),pose:{...pose},overlap,correlation}
}
window.CatalogueFit={find}
})();
