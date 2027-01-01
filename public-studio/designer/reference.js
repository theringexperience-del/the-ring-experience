// All registration is in full-image coordinates. No photo leaves the browser.
(()=>{
'use strict';
const styles={classic:'Classic',taper:'Taper',dome:'Dome',ridge:'Ridge',twist:'Twist',wave:'Wave',double:'Twin rails',chevron:'Chevron',signet:'Signet',rope:'Rope',flow:'Flow',melt:'Melt',tide:'Tide',pebble:'Pebble'};
const forms={
 flow:'M2 18C31 26 37 0 61 8S84 16 94 11M2 28C31 39 42 24 57 25S75 34 94 21',
 melt:'M2 14Q8 7 19 12T39 10Q52 1 67 11T94 9M2 25Q17 36 38 28T67 28Q85 39 94 25',
 tide:'M2 24Q28 23 49 10T94 19M2 33C49 44 49 0 94 29',
 pebble:'M2 16Q9 5 22 12T44 11Q57 1 68 11Q73 16 79 13T94 15M2 24Q9 35 22 28T44 29Q57 39 68 29Q73 24 79 27T94 25',
 classic:'M2 14H94M2 26H94',
 taper:'M2 11Q48 22 94 11M2 29Q48 18 94 29',
 dome:'M2 17Q48 -3 94 17M2 23Q48 43 94 23',
 ridge:'M2 12L48 8L94 12M2 20H94M2 28L48 32L94 28',
 twist:'M2 12C45 12 49 28 94 28M2 17C40 17 55 33 94 33M2 28Q20 28 37 22M2 33Q25 33 45 25M54 19Q78 12 94 12M60 22Q80 17 94 17',
 wave:'M2 17C35 -4 61 35 94 14M2 26C35 5 61 44 94 23',
 double:'M2 10H94M2 16H94M2 24H94M2 30H94',
 chevron:'M2 10L48 24L94 10M2 20L48 34L94 20',
 signet:'M2 16Q21 15 30 6H66Q75 15 94 16M2 24Q21 25 30 34H66Q75 25 94 24M32 10H64V30H32Z',
 rope:'M2 14H94M2 26H94'+Array.from({length:10},(_,i)=>'M'+(i*9+2)+' 26q0 -7 10 -12').join('')
};
const describe={
 flow:'One edge swells softly as the band winds around the finger.',
 melt:'Shallow, asymmetric ripples give polished metal a liquid look.',
 tide:'A smooth crest lifts one side of the band.',
 pebble:'Rounded pools join along the band with soft dips between them.',
 classic:'Constant width with a continuous section.',taper:'Shoulders narrow towards the crown.',dome:'A heavier domed crown flows into a slim palm.',ridge:'A raised centre line runs around the band.',twist:'Interwoven strands cross at the shoulders.',wave:'The shoulders follow a shallow S curve.',double:'Two parallel rails run around the finger.',chevron:'Both shoulders meet in a V at the crown.',signet:'A broad top narrows to the palm.',rope:'Two strands wind around a common axis.'
};
const clip=(x,a,b)=>Math.max(a,Math.min(b,x)),range=(v,l,h)=>Number.isFinite(v)&&v>=l&&v<=h;
const round=x=>Math.round(x*100)/100;
const design=(style)=>Object.hasOwn(styles,style)?style:'classic';
const key=g=>[g.shape,g.color,g.length,g.width,g.tile?.length||0,g.dome?1:0,g.traceCut===false?0:1].join('/');
const outlineOK=a=>Array.isArray(a)&&a.length===9&&a.every(n=>range(n,.45,2.6));
function validate(a,photo){
 if(a.gems.some(g=>!g||g.edge!=null&&(!Array.isArray(g.edge)||g.edge.length!==64||g.edge.some(v=>!range(v,.52,1.415)))||
    g.dome!=null&&typeof g.dome!=='boolean'||g.traceCut!=null&&typeof g.traceCut!=='boolean'))return false;
 if(a.style!=null&&(typeof a.style!=='string'||!Object.hasOwn(styles,a.style))||
   a.bare!=null&&typeof a.bare!=='boolean'||a.turn!=null&&![0,90].includes(a.turn)||
   a.match!=null&&(!Number.isInteger(a.match)||a.match<0||a.match>3)||
   a.outline!=null&&!outlineOK(a.outline)||a.flare!=null&&!range(a.flare,.55,2.2)||
   a.sweep!=null&&!range(a.sweep,-4,4))return false;
 const t=a.trace;if(t==null)return true;
 const validAnchor=s=>s&&range(s.cx,0,1)&&range(s.cy,0,1)&&range(s.rx,.0001,2)&&range(s.ry,.0001,2)&&range(s.angle,-7,7)&&
  typeof s.base==='string'&&s.base.length<=80&&typeof s.enabled==='boolean';
 return !!a.ref&&photo(t.mask)&&['silver','white','yellow','rose','red'].includes(t.metal)&&range(t.aspect,.01,100)&&
   Array.isArray(t.slots)&&t.slots.length===a.gems.length&&t.slots.every(validAnchor)&&
   (t.outline==null||outlineOK(t.outline))&&(t.crop==null||['x','y','w','h'].every(k=>range(t.crop[k],0,1)));
}
function orientation(a,i){return a.stones?.[i]&&Math.abs(Math.sin(a.stones[i].angle-(a.bandAngle||0)))>.707?90:0}
function suggestion(a){
 const count=a.stones?.length||0;
 return {count,style:design(a.style),turn:orientation(a,0),
  outline:outlineOK(a.outline)?a.outline.slice():null};
}
function dimensions(a,i,c,measured,shape){
 const s=a.stones?.[i],ref=a.stones?.[0],d=c.diameter+2*c.thickness;
 const max=i?8:18;
 const relative=range(a.relativeSize,.045,1.05)?a.relativeSize:null;
 const centre=range(measured,1,18)?measured:relative?d*relative:c.gems[0].length;
 const length=round(clip(i?centre*(s&&ref?s.ry/ref.ry:.42):centre,1,max));
 const ratio=clip(s?.faceRatio||1,1,4);
 return {length,width:(shape||s?.shape)==='round'?length:round(Math.max(1,length/ratio))};
}
function blank(w,h){
 const t=document.createElement('canvas');t.width=Math.max(1,Math.round(w));t.height=Math.max(1,Math.round(h));return t;
}
function maskFromPixels(m,aspect,stones=[]){
 if(!m||!m.data||!m.box)return '';
 const b=m.box,t=blank(m.w,m.h),ctx=t.getContext('2d'),pixels=ctx.createImageData(m.w,m.h);
 for(let i=0;i<m.data.length;i++)pixels.data[4*i+3]=m.data[i];
 ctx.putImageData(pixels,0,0);
 const f=blank(840*Math.min(1,aspect),840/Math.max(1,aspect));
 f.getContext('2d').drawImage(t,b.x*f.width,b.y*f.height,b.w*f.width,b.h*f.height);
 const q=f.getContext('2d');q.globalCompositeOperation='destination-out';
 for(const s of stones){
   q.save();q.translate(s.cx*f.width,s.cy*f.height);q.rotate(s.angle);q.beginPath();
   for(let j=0;j<=96;j++){const [x,y]=window.stoneOutline(s,Math.PI*j/48);q.lineTo(x*s.rx*f.width,-y*s.ry*f.height)}
   q.closePath();q.fill();q.restore()
 }
 return f.toDataURL();
}
function anchor(s,g,i,aspect,first,gems){
 if(s)return {cx:clip(s.cx,0,1),cy:clip(s.cy,0,1),rx:clip(s.rx,.0001,2),ry:clip(s.ry,.0001,2),angle:s.angle,base:g.fromPhoto?key(g):'',enabled:!g.fromPhoto};
 const ry=first?first.ry*.44:Math.min(.16,aspect*.19);
 let cx=.5;
 if(first){
  const side=window.gemSide(g,i);
  const onSide=(a,j)=>j&&window.gemSide(a,j)===side;
  const rank=gems.slice(0,i+1).filter(onSide).length,total=gems.filter(onSide).length;
  const sign=side==='left'?-1:1,room=sign===1?.95-first.cx:first.cx-.05;
  cx=clip(first.cx+sign*Math.min(room*rank/total,first.rx*(1.65+(rank-1)*1.06)),.05,.95)
 }
 return {cx,cy:first?.cy??.5,
   rx:ry/aspect*g.width/g.length,ry,angle:0,base:'',enabled:false};
}
function register(img,a,config,crop){
 const aspect=img.width/img.height,slots=[];
 for(let [i,g] of config.gems.entries()){
  slots.push(anchor(a.stones?.[i],g,i,aspect,slots[0],config.gems));
 }
 return {metal:a.detected?a.metal:config.metal,aspect,mask:maskFromPixels(a.bandMask,aspect,config.bare?[]:a.stones.slice(0,config.gems.length)),slots,outline:suggestion(a).outline,crop:crop||null};
}
function editSlot(c,i,crop){
 const t=c.trace;if(!t)return;
 const g=c.gems[i];
 let s=t.slots[i]||anchor(null,g,i,t.aspect,i?t.slots[0]:null,c.gems);
 if(crop){
  const x=crop.w*t.aspect,y=crop.h;
  s={cx:crop.x+crop.w/2,cy:crop.y+crop.h/2,rx:Math.min(x,y)/(2*t.aspect),ry:Math.max(x,y)/2,angle:x>y?Math.PI/2:0,base:key(g),enabled:false};
 }else if(!g.fromPhoto||s.base!==key(g))s.enabled=true;
 t.slots[i]=s;
}
const faces=new WeakMap();
function face(g){
 const id=key(g),cached=faces.get(g);
 if(cached?.key===id)return cached.t;
 const f=g.dome?window.gemFace(g,224,0):g.texture||window.gemFace(g,224,0),t=blank(f.width,f.height);
 t.getContext('2d').putImageData(new ImageData(f.data,f.width,f.height),0,0);
 faces.set(g,{key:id,t});return t;
}
function jewel(p,g,s,w,h,mark=false){
 const rx=s.rx*w,ry=s.ry*h;
 p.save();p.translate(s.cx*w,s.cy*h);p.rotate(s.angle);
 p.beginPath();
 for(let j=0;j<=128;j++){const [x,y]=window.stoneOutline(g,j*Math.PI/64);p.lineTo(x*rx,-y*ry)}
 p.closePath();
 if(s.enabled){
  p.save();p.clip();p.drawImage(face(g),-rx,-ry,2*rx,2*ry);p.restore();
  p.strokeStyle='rgba(26,19,13,.42)';p.lineWidth=Math.max(.5,rx*.022);p.stroke()
 }
 if(mark){
  p.lineWidth=Math.max(2,w/245);p.strokeStyle='#fff';p.stroke();p.lineWidth*=.57;p.strokeStyle='#007e71';p.setLineDash([7,4]);p.stroke()
 }
 p.restore();
}
// Cache the last decoded pair only. Unchanged metal and unedited faces keep
// the source pixels, including undercuts, engraving and small melee.
let lastSrc='',lastImage,lastMask='',lastMaskImage;
function decode(src){
 return new Promise((yes,no)=>{const i=new Image();i.onload=()=>yes(i);i.onerror=()=>no(Error('Cannot open the reference. Choose another photo.'));i.src=src});
}
async function assets(c){
 if(c.ref!==lastSrc){lastSrc=c.ref;lastImage=decode(c.ref)}
 const mask=c.trace?.mask||'';
 if(lastMask!==mask){lastMask=mask;lastMaskImage=mask?decode(mask):null}
 return Promise.all([lastImage,lastMaskImage]);
}
function colour(p,mask,metal,w,h,overlay){
 const m=blank(w,h),q=m.getContext('2d');q.drawImage(mask,0,0,w,h);
 const dst=p.getImageData(0,0,w,h),d=dst.data,alpha=q.getImageData(0,0,w,h).data;
 const tint={yellow:[1.24,1,.57],silver:[.99,1,1.035],white:[1.05,1,.956],rose:[1.23,.935,.82],red:[1.38,.826,.686]}[metal];
 for(let j=0;j<d.length;j+=4){
  const f=alpha[j+3]/255;if(!f)continue;
  const l=.299*d[j]+.587*d[j+1]+.114*d[j+2],shine=clip((l-193)/62,0,1);
  for(let k=0;k<3;k++){
   const value=overlay?[0,189,160][k]:clip(l*(tint[k]+shine*(1-tint[k])),0,255);
   d[j+k]+=(value-d[j+k])*f*(overlay?.58:1);
  }
 }
 p.putImageData(dst,0,0)
}
function draw(t,c,[img,mask],opts={}){
 const p=t.getContext('2d'),scale=Math.min(t.width/img.width,t.height/img.height),w=Math.round(scale*img.width)||1,h=Math.round(scale*img.height)||1;
 const stage=blank(w,h),q=stage.getContext('2d',{willReadFrequently:true});
 q.drawImage(img,0,0,w,h);
 const metal=opts.metal||c.metal;
 if(!opts.original&&c.trace){
  if(mask&&(opts.paint||metal!==c.trace.metal))colour(q,mask,metal,w,h,opts.paint);
  if(!opts.paint&&!c.bare)c.gems.forEach((g,i)=>{const s=c.trace.slots[i];if(s&&(s.enabled||opts.active===i))jewel(q,g,s,w,h,opts.active===i)});
 }
 p.clearRect(0,0,t.width,t.height);p.drawImage(stage,Math.floor((t.width-w)/2),Math.floor((t.height-h)/2));t.dataset.ready='yes';
}
window.drawReference=async(t,c,v,opts={})=>{if(!c.ref)return;const pair=await assets(c);draw(t,c,pair,opts)};
window.RingReference={styles,forms,describe,design,validate,orientation,suggestion,dimensions,register,anchor,editSlot,assets,draw,blank,key,maskFromPixels};
})();
