// A decorative print is generated from curves, never from biometric data.
(()=>{
 const masks=new Map();
 function fingerprint(ctx,cx,cy,radius,seed){
  ctx.save();ctx.translate(cx,cy);ctx.scale(radius,radius);ctx.rotate(((seed%39)-19)/100);
  ctx.lineWidth=.049;ctx.lineCap='round';
  for(let row=1;row<=9;row++){
   ctx.beginPath();
   const r=row*.098;
   for(let j=0;j<=90;j++){
    const t=-.91+(.92+Math.PI+.85)*j/90,tail=Math.max(0,-Math.sin(t));
    const y=-Math.sin(t)*r*1.1+tail*.19;
    const x=Math.cos(t)*r*.85+Math.sin(y*3+seed)*.095;
    if(j===0||j===((seed+row*29)%67)+11)ctx.moveTo(x,y);
    else ctx.lineTo(x,y)
   }
   ctx.stroke()
  }
  ctx.restore()
 }
 window.engravingMask=(c)=>{
  if(!c.engraving)return null;
  const {text,style,mark,seed}=c.engraving,key=JSON.stringify([text,style,mark,seed]);
  if(masks.has(key))return masks.get(key);
  const len=Math.max(1,[...text].length),w=Math.ceil(110+len*65+(mark?105:0)),h=140;
  let t;
  if(typeof OffscreenCanvas==='function')t=new OffscreenCanvas(w,h);
  else if(typeof document!=='undefined'){t=document.createElement('canvas');t.width=w;t.height=h}
  if(!t)return null;
  const p=t.getContext('2d',{willReadFrequently:true});
  p.fillStyle=p.strokeStyle='black';p.textAlign='center';p.textBaseline='middle';
  p.font=style==='script'?'italic 600 91px Georgia,serif':style==='sans'?'bold 82px Arial,sans-serif':'bold 85px Georgia,serif';
  const tw=text?Math.min(w-(mark?122:20),p.measureText(text).width+18):0;
  const span=Math.min(w,tw+(mark?116:0)+12);
  if(mark)fingerprint(p,(w-span)/2+57,70,60,seed);
  if(text)p.fillText(text,w/2+(mark?55:0),73,tw);
  const image={data:p.getImageData(0,0,w,h).data,w,h,span};
  if(masks.size>=5)masks.delete(masks.keys().next().value);
  masks.set(key,image);return image
 };
})();
