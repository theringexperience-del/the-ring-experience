// Compare the visible ring, not the filename, to our own published previews.
// The build includes compact descriptors, never the customer's photo.
(()=>{
'use strict';
const index=/* preview-index */[];
const full={x:0,y:0,w:1,h:1};
const cols=28,rows=20;
function describe({data,w,h}){
 if(Math.min(w,h)<56)return;
 const luma=new Float32Array(w*h);
 const xs=new Float32Array(w),ys=new Float32Array(h);
 let total=0,blue=0,warm=0,red=0;
 for(let i=0;i<w*h;i++){
  const a=data[4*i+3]/255,r=data[i*4],g=data[i*4+1],b=data[i*4+2];
  const y=(.25*r+.625*g+.125*b)*a+245*(1-a);
  luma[i]=y;
  const x=i%w,j=i/w|0;
  const v=Math.max(0,190-y);
  if(x<2||x>=w-2||j<2||j>=h-2)continue;
  total+=v;xs[x]+=v;ys[j]+=v;
  blue+=a*Math.max(0,b-r-40);warm+=a*Math.max(0,r-b-44);red+=a*Math.max(0,r-g-55)
 }
 if(total<2*w*h||total>100*w*h)return;
 function end(hist,d){
  let v=0;
  for(let i=d>0?0:hist.length-1;i>=0&&i<hist.length;i+=d){
   v+=hist[i];if(v>total*.009)return i
  }
 }
 const x0=end(xs,1),y0=end(ys,1),dx=end(xs,-1)-x0+1,dy=end(ys,-1)-y0+1;
 if(dx<.38*w||dy<.17*h||dy/dx<.32||dy/dx>1.08)return;
 const bytes=new Uint8Array(cols*rows+4);
 bytes.set([dy/dx*205,...[blue,warm,red].map(n=>Math.min(255,Math.round(150*n/total)))]);
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  let sum=0;
  for(let iy=0;iy<5;iy++)for(let ix=0;ix<5;ix++){
   const x=Math.floor(x0+dx*(i+(ix+.5)/5)/cols),y=Math.floor(y0+dy*(j+(iy+.5)/5)/rows);
   sum+=luma[y*w+x]
  }
  bytes[4+i+j*cols]=Math.round(sum/25)
 }
 return bytes
}
let records;
function match(query){
 if(!query)return;
 records??=index.map(([key,metal,data])=>({key,metal,bytes:Uint8Array.from(atob(data),c=>c.charCodeAt(0))}));
 const hits=[];
 for(const row of records){
  const {bytes}=row;
  if(Math.abs(bytes[0]-query[0])>6)continue;
  const chroma=Math.hypot(bytes[1]-query[1],bytes[2]-query[2],bytes[3]-query[3]);
  if(chroma>10)continue;
  let loss=0,peak=0;
  for(let i=4;i<bytes.length;i++){
   const d=bytes[i]-query[i];
   loss+=d*d;peak=Math.max(peak,Math.abs(d))
  }
  const error=Math.sqrt(loss/(cols*rows))+chroma*.48+Math.abs(bytes[0]-query[0])*.9;
  if(error<29)hits.push({...row,error,peak})
 }
 hits.sort((a,b)=>a.error-b.error);
 const first=hits[0];
 if(!first||first.error>12.8||first.peak>70)return;
 // Two metal variants can share a silhouette. Compare their hue weights
 // before considering a similarly shaped piece with a different model.
 if(hits[1]&&hits[1].error<first.error*1.4+2){
  if(hits[1].key!==first.key||hits[1].error<first.error+1.6)return;
 }
 const item=window.starterDesign?.(first.key);
 if(!item)return;
 const model=structuredClone(item.model);
 if(first.metal)model.c.metal=first.metal;
 return {id:item.id,title:item.title,model,pose:first.metal?{az:.30,elev:.55,roll:-.2}:previewPose(item.id,model.c.bare)}
}
function find(img,box=full){
 for(const res of [288,340]){
  const src=window.PhotoRegions.pixelsFrom(img,box,res);
  const query=describe(src);
  if(!query)return;
  const item=match(query);
  if(item)return item
 }
}
window.PreviewMatch={describe,match,find};
})();
