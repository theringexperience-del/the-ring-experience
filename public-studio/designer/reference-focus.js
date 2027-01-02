// A second pass for single photographs. Fit the two shoulders in their
// own coordinate frame, independently of phone rotation and empty margins.
(()=>{
'use strict';
const {cos,sin,atan2,hypot,min,max}=Math;
const whole={x:0,y:0,w:1,h:1};
const quant=(a,f)=>a[Math.min(a.length-1,Math.floor(f*a.length))];
function shoulders(src){
 const {n,w,h,hue,chroma,luma,data}=src;
 const points=[];
 let x=0,y=0,border=0;
 for(let i=0;i<n;i++){
  if(data[4*i+3]<140||luma[i]<16||hue[i]<12||hue[i]>61||
     chroma[i]<max(37,luma[i]*.245))continue;
  const u=i%w+.5,v=Math.floor(i/w)+.5;
  if(u<3||u>w-3||v<3||v>h-3)border++;
  points.push([u,v]);x+=u;y+=v
 }
 if(points.length<max(200,n*.007)||points.length>.38*n||border>points.length*.07)return;
 x/=points.length;y/=points.length;
 let xx=0,yy=0,xy=0;
 for(const [u,v] of points){
  xx+=(u-x)**2;yy+=(v-y)**2;xy+=(u-x)*(v-y)
 }
 if(hypot(xx-yy,2*xy)<.30*(xx+yy))return;
 let angle=.5*atan2(2*xy,xx-yy);
 // Weight the far ends equally. An asymmetric crown biases a PCA fit.
 for(let pass=0;pass<3;pass++){
  const c=cos(angle),s=sin(angle);
  const p=points.map(([u,v])=>[u*c+v*s,v*c-u*s]).sort((a,b)=>a[0]-b[0]);
  const left=quant(p,.004)[0],right=quant(p,.996)[0],span=right-left;
  if(span<max(w,h)*.22)return;
  const k=Math.floor(points.length*.076);
  const mean=group=>group.reduce((acc,row)=>acc+row[1]/k,0);
  const a=mean(p.slice(0,k)),b=mean(p.slice(-k));
  if(pass<2){angle+=atan2(b-a,.94*span);continue}
  const heights=p.map(q=>q[1]).sort((a,b)=>a-b);
  const hi=quant(heights,.006),lo=quant(heights,.994);
  if(lo-hi<.105*span||lo-hi>.86*span||Math.abs(a-b)>.12*span)return;
  const u=(left+right)*.5,v=(a+b)*.5;
  if(p.filter(q=>Math.abs(q[0]-u)<.26*span).length<k)return;
  return {x:u*c-v*s,y:v*c+u*s,angle,span,height:max(.37*span,v-hi,lo-v)*2}
 }
}
// Linear exposure normalisation is used for detection only. Preserve the
// original colours of both the reference and any sampled gemstone facets.
function adjusted(src){
 const values=[];
 for(let i=0;i<src.n;i+=3){
  const x=(i%src.w)/src.w,y=i/src.n;
  if(x>.32&&x<.68&&y>.29&&y<.72&&src.data[4*i+3]>120)values.push(src.luma[i])
 }
 if(!values.length)return src;
 const top=quant(values.sort((a,b)=>a-b),.98);
 if(top<62)return src;
 if(top>=253){
  const clipped=values.filter(x=>x>=251).length/values.length;
  if(clipped>.19&&clipped<.90){
   return {...src,luma:src.luma.map(v=>255*(v/255)**1.65)}
  }
  return src
 }
 if(top>234)return src;
 const gain=Math.min(2.2,250/top);
 return {...src,luma:src.luma.map(v=>min(255,v*gain)),chroma:src.chroma.map(v=>min(255,v*gain))}
}
function align(img,box,src,hint,flip){
 const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
 const w=iw*box.w,h=ih*box.h,ratio=w/src.w;
 const frame=document.createElement('canvas');
 const width=hint.span*1.14;
 frame.width=min(1280,Math.ceil(width*ratio));frame.height=Math.ceil(frame.width*hint.height/width);
 const ctx=frame.getContext('2d');
 ctx.imageSmoothingQuality='high';
 ctx.translate(frame.width/2,frame.height/2);ctx.rotate(-hint.angle+(flip?Math.PI:0));
 ctx.scale(frame.width/(width*ratio),frame.width/(width*ratio));
 ctx.drawImage(img,iw*box.x,ih*box.y,w,h,-hint.x*ratio,-hint.y*h/src.h,w,h);
 return frame
}
// Confirm a coloured centre by its full contour and the surrounding
// shoulders. Exclude stray coloured reflections and multi-stone clusters.
function coloured(src){
 let votes=0;
 for(let i=0;i<src.n;i++){
  const t=src.hue[i];
  if(src.chroma[i]>45&&(t>80&&t<345||t<6||t>353))votes++
 }
 if(votes<.006*src.n||votes>.32*src.n)return;
 const {mask,empty}=window.OutlineModel.segment(src);
 if(empty)return;
 const {gems}=window.OutlineModel.details(src,mask,null);
 if(gems.length!==1)return;
 const g=gems[0];
 if(!g.edge||g.width<src.w*.12||g.length>src.w*.61||g.width*g.length>votes*3.5)return;
 return g
}
// On a tap, trace facets near the fingertip at two scales before falling
// back to the manual placement tool. Never displace a hand-drawn box.
function pickStone(image,box,x,y){
 const regions=window.PhotoRegions;
 for(const resolution of [384,288]){
  const src=regions.pixelsFrom(image,box,resolution);
  const {w,h}=src;
  const {mask}=window.OutlineModel.segment(src);
  const faces=window.OutlineModel.details(src,mask).gems;
  const px=(x-box.x)*w/box.w,py=(y-box.y)*h/box.h;
  let hit,nearest=.58;
  for(const g of faces){
   if(g.width<6||g.length>resolution*.69||g.length/g.width>3)continue;
   const angle=g.angle*Math.PI/180,dx=px-g.x,dy=py-g.y;
   const distance=hypot((dx*cos(angle)+dy*sin(angle))/g.width,(dy*cos(angle)-dx*sin(angle))/g.length);
   if(distance>=nearest)continue;
   nearest=distance;
   hit={cx:box.x+g.x*box.w/w,cy:box.y+g.y*box.h/h,rx:g.width*box.w/(2*w),ry:g.length*box.h/(2*h),
    faceRatio:g.length/g.width,angle,shape:g.shape,color:g.color,edge:g.edge}
  }
  if(hit)return hit
 }
}
function fit(img,box,direct,src){
 if(direct?.model.band)return {image:img,box,result:direct};
 const hint=shoulders(adjusted(src));
 if(!hint)return;
 const {pixelsFrom}=window.PhotoRegions;
 // Look for a compact central face on independent sampling grids. Only
 // accept the fit after both opposed shoulders pass the band checks.
 for(const flip of [false,true]){
  const image=align(img,box,src,hint,flip);
  for(const res of [320,256,384]){
   const s=adjusted(pixelsFrom(image,whole,res));
   const gem=window.OutlineAccents.centre(s)||coloured(s);
   if(!gem||!window.OutlineBand.fit(s,gem))continue;
   const result=window.OutlineModel.fromPhoto(image,whole,'ring',s,gem);
   if(result.model.band&&result.model.gems.length===1)return {image,box:whole,result}
  }
 }
}
// Suggest a tight area of interest on a hand or a busy workbench. We
// deliberately ask the visitor to confirm it before interpreting the metal.
function detailBox(src){
 const {w,h,n,luma,chroma,hue,data}=src;
 const strength=new Uint8Array(n);
 for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
  const i=x+y*w;
  if(data[4*i+3]<128)continue;
  const dx=luma[i+2]-luma[i-2],dy=luma[i+w*2]-luma[i-w*2];
  if(dx*dx+dy*dy<58**2)continue;
  if(chroma[i]<29||luma[i]<52||hue[i]>29&&hue[i]<345)strength[i]=1
 }
 const {close,components}=window.PhotoRegions;
 const radius=max(2,Math.round(min(w,h)*.018));
 const groups=components(close(strength,w,h,radius),w,h,.004*n);
 const choices=[];
 for(const g of groups){
  const span=max(g.width,g.height);
  if(g.edge||span<.18*min(w,h)||span>.94*max(w,h)||g.density<.25||g.size>n*.42)continue;
  let marks=0,gold=0,colour=0,high=0,dark=0,neutral=0;
  for(const i of g.pixels){
   marks+=strength[i];high+=luma[i]>188;dark+=luma[i]<86;
   if(chroma[i]<27)neutral++;
   else if(hue[i]>29&&hue[i]<59)gold++;
   else if(chroma[i]>58&&hue[i]>65&&hue[i]<335)colour++
  }
  if(marks<.14*g.size||high<.042*g.size||dark<.045*g.size||neutral+gold+colour<g.size*.52)continue;
  const pad=span*.09,l=max(0,g.left-pad),t=max(0,g.top-pad);
  const box={x:l/w,y:t/h,w:(min(w,g.left+g.width+pad)-l)/w,h:(min(h,g.top+g.height+pad)-t)/h};
  const angle=window.PhotoRegions.principalAxis(g,w);
  const c=cos(angle),s=sin(angle),u=[],v=[];
  for(const i of g.pixels){
   const x=i%w-g.x,y=Math.floor(i/w)-g.y;
   u.push(c*x+s*y);v.push(c*y-s*x)
  }
  const spanOf=a=>{a.sort((a,b)=>a-b);return quant(a,.975)-quant(a,.025)};
  const size=spanOf(u),ratio=spanOf(v)/size;
  if(size<.18*min(w,h)||ratio>.82)continue;
  // On a hand, a far edge, prong or nail can inflate the bounding box.
  // Use the median thickness across the face of the ring instead.
  const channels=Array.from({length:11},()=>[]);
  const mid=(quant(u,.975)+quant(u,.025))*.5;
  for(const i of g.pixels){
   const x=i%w-g.x,y=Math.floor(i/w)-g.y;
   const k=Math.floor(11*(.5+(c*x+s*y-mid)/size));
   if(k>0&&k<10&&strength[i])channels[k].push(c*y-s*x)
  }
  const widths=channels.filter(a=>a.length>=6).map(a=>{
   a.sort((a,b)=>a-b);return (quant(a,.89)-quant(a,.11))/size
  }).filter(x=>x>.04).sort((a,b)=>a-b);
  const widthRatio=widths.length>=5?quant(widths,.5):ratio;
  const warm=gold>.19*g.size;
  choices.push({box,score:marks*g.central,angle,warm,ratio:widthRatio,texture:marks/g.size})
 }
 choices.sort((a,b)=>b.score-a.score);
 if(choices[0]&&(!choices[1]||choices[1].score<choices[0].score*.58))return choices[0]
}
window.ReferenceFocus={fit,detailBox,shoulders,pickStone};
})();
