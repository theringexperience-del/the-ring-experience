// Isolate warm metal on a light studio background. Fall back to the
// general-purpose trace for cut-outs, coloured pieces and complex scenes.
(()=>{
'use strict';
function quantile(hist,count,fraction){
 let target=Math.ceil(count*fraction);
 for(let i=0;i<hist.length;i++)if((target-=hist[i])<=0)return i;
 return 255
}
function sample({data,luma,chroma,hue,w,h,n}){
 const light=new Uint32Array(256),tint=new Uint32Array(256),metal=new Uint32Array(256);
 const border=Math.max(3,Math.round(.06*Math.min(w,h)));
 let rim=0,plain=0,warm=0,coloured=0;
 for(let i=0;i<n;i++){
  if(data[4*i+3]<245)return;
  const c=chroma[i],v=luma[i],x=i%w,y=(i/w)|0;
  if(c>42&&hue[i]>9&&hue[i]<67){warm++;metal[c]++}
  else if(c>48)coloured++;
  if(x<1||x>=w-1||y<1||y>=h-1||Math.min(x,w-1-x,y,h-1-y)>border)continue;
  rim++;light[Math.round(v)]++;tint[c]++;
  if(c<39&&v>145&&Math.abs(luma[i-1]-luma[i+1])+Math.abs(luma[i-w]-luma[i+w])<14)plain++
 }
 if(!rim||plain<.62*rim||warm<.017*n||warm>.57*n||coloured>Math.min(warm*.08,n*.002))return;
 const paper=quantile(light,rim,.5),base=quantile(tint,rim,.5);
 const span=quantile(metal,warm,.9)-base;
 if(span<48||quantile(light,rim,.75)-quantile(light,rim,.25)>42)return;
 return {paper,base,span:Math.min(115,span)}
}
function trace(src,levels,sensitivity){
 const {w,h,n,chroma,hue,luma}=src,{paper,base,span}=levels;
 const strong=base+.76*span+.5*sensitivity;
 const medium=base+.4*span+.3*sensitivity,weak=base+.235*span+.3*sensitivity;
 const edge=25+.4*sensitivity;
 const mask=new Uint8Array(n);
 for(let i=0;i<n;i++){
  const c=chroma[i],v=luma[i],warm=hue[i]>9&&hue[i]<67;
  // A warm cast shadow darkens the paper and shifts its colour together.
  // Require a stronger colour shift in dark areas, except deep reflections.
  if(warm&&(c>strong||c>Math.max(medium,weak+.5*(paper-v))||
     c>base+8&&v>paper+15||c>base+18&&v<paper*.47)){
   mask[i]=1;continue
  }
  const x=i%w,y=(i/w)|0;
  if(!x||!y||x===w-1||y===h-1)continue;
  // Neutral facets and narrow highlights have sharp detail in their
  // interior. Ignore neutral border markings such as labels on photographs.
  if(Math.min(x,w-1-x,y,h-1-y)<.095*Math.max(w,h)&&!(warm&&c>base+4))continue;
  const gradient=Math.abs(luma[i+1]-luma[i-1])+Math.abs(luma[i+w]-luma[i-w]);
  if(gradient<=edge)continue;
  const focus=Math.abs(luma[i-1]+luma[i+1]+luma[i-w]+luma[i+w]-4*v);
  if(focus>13||gradient>60||c>base+6&&v>paper*.74&&c<base+.35*span)mask[i]=1
 }
 return mask
}
// Use a wider neighbourhood for substantial bands. Work on the contour
// only, with circular windows to avoid flattening diagonal shoulders.
function smooth(mask,w,h){
 let area=0,perimeter=0;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=y*w+x;
  if(!mask[i])continue;
  area++;perimeter+=4-mask[i-1]-mask[i+1]-mask[i-w]-mask[i+w]
 }
 const tmp=mask.slice(),r=Math.max(1,Math.min(4,Math.floor(area/(2*perimeter||1))));
 const offsets=[];
 for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(x*x+y*y<=r*r+1)offsets.push(y*w+x);
 for(let pass=0;pass<3;pass++){
  tmp.set(mask);
  for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++){
   const i=y*w+x;
   if(tmp[i-1]+tmp[i+1]+tmp[i-w]+tmp[i+w]===4*tmp[i])continue;
   let near=0;
   for(const d of offsets)near+=tmp[i+d];
   mask[i]=+(near>offsets.length/2)
  }
 }
}
window.OutlineSegment=function(src,sensitivity=0){
 const {w,h,n}=src;
 if(Math.min(w,h)<48)return null;
 const levels=sample(src);
 if(!levels)return null;
 const {components,close}=window.PhotoRegions;
 // Ease the low end so that allowing more metal does not suddenly
 // pull in the whole shadow when the slider crosses zero.
 const adjust=sensitivity<0 ? .56*sensitivity : sensitivity;
 const solid=close(trace(src,levels,adjust),w,h,Math.min(w,h)>=105?2:1);

 const parts=components(solid,w,h,Math.max(12,n*.0004));
 const main=parts[0];
 // A single object must dominate. Preserve the separate elements of
 // multi-piece jewellery by letting the ordinary trace handle those photos.
 if(!main||main.edge>1||main.size<.014*n||main.size>.63*n||
    parts.some(p=>p!==main&&p.size>main.size*.08))return null;
 const mask=new Uint8Array(n);
 for(const i of main.pixels)mask[i]=1;
 const holes=components(mask.map(x=>1-x),w,h,1);
 for(const p of holes){
  if(!p.edge&&p.size<Math.min(n*.0025,main.size*.009))
   for(const i of p.pixels)mask[i]=1
 }
 const rounded=mask.slice();
 smooth(rounded,w,h);
 // Smoothing must never sever a thin link or leave new isolated fragments.
 const connected=components(rounded,w,h,1).length===1;
 return {mask:connected?rounded:mask,suspect:false,empty:false}
};
})();
