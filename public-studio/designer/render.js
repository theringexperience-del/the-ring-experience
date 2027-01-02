// Self-contained parametric model. Coordinates are millimetres, with the finger along Y.
// The software z-buffer works offline, including browsers with WebGL disabled.
(function(){
'use strict';
const {sin,cos,sqrt,abs,max,min,PI,pow,exp,floor,hypot}=Math,TAU=2*PI;
const clip=(a,l=0,h=1)=>min(h,max(l,a)),smooth=(t)=>t*t*(3-2*t);
const signed=(v,p)=>Math.sign(v)*pow(abs(v),p);
const principal=a=>abs(a)<=PI?a:a-TAU*floor((a+PI)/TAU);
// Shared by the editor, zone map, silver calculator and showroom. The
// collection API enforces the same limits independently on untrusted models.
const widthRange=[1.2,30],thicknessRange=[.9,8],diameterRange=[10,35];
// Approximate US sizes in half steps. Keep the original 4–12 diameters
// (including interpolated half sizes) for existing projects. New sizes:
// 0–0.5 https://www.jdpn.nyc/jewelry-industry/jewelers-references/standard-us-ring-sizes
// 1–3.5 and 12.5–14.5 https://www.riogrande.com/globalassets/ringblanksizingguidepdf.pdf
// 15–16 https://johnrossjewellers.com/pages/ring-size-chart
const usSizes=[
 11.53,11.95,12.37,12.78,13.21,13.61,14.05,14.45,
 14.86,15.28,15.70,16.105,16.51,16.93,17.35,17.77,18.19,18.59,18.99,19.415,19.84,20.26,20.68,21.045,21.41,
 21.79,22.20,22.61,23.01,23.42,23.83,24.23,24.64
].map((diameter,i)=>[i/2,diameter]);
const circumference=diameterRange.map(n=>+(n*PI).toFixed(2));
const maxHeight=Math.round((thicknessRange[1]-thicknessRange[0])*1000);
const maxEdge=Math.round((widthRange[1]-widthRange[0])*500);
window.bandMeasurements={
 width:widthRange,thickness:thicknessRange,diameter:diameterRange,circumference,usSizes,
 fromCircumference(n){
  // The displayed endpoints are rounded. Keep a 10 or 35 mm bore exact.
  const i=circumference.indexOf(n);
  return i<0?+(n/PI).toFixed(3):diameterRange[i]
 },
 text(raw){
  // Leave unfinished entries untouched. Convert only complete fractions
  // before normal range and precision checks, without moving the caret.
  const text=raw.trim().replace(/\s*mm$/i,'');
  const glyph=text.match(/^(\d*)\s*([¼½¾])$/);
  if(glyph)return String(Number(glyph[1])+({'¼':.25,'½':.5,'¾':.75})[glyph[2]]);
  const fraction=text.match(/^(?:(\d+)\s+)?(\d+)\s*[/⁄]\s*(\d+)$/);
  if(fraction&&+fraction[3]>0)return String(Number(fraction[1]||0)+fraction[2]/fraction[3]);
  return text
 }
};
// The palm mesh and all dimensioned cross sections use the same contour.
function crossPoint(type,b){
 let y=sin(b),r=cos(b);
 if(abs(y)<1e-10)y=0;
 if(abs(r)<1e-10)r=0;
 if(type==='flat'){y=signed(y,.30);r=signed(r,.30)}
 else if(type==='knife'){y=signed(y,.84);r=r>0?(1-2*pow(abs(y),1.21))*.94+.06:-1+.13*pow(y,6)}
 else{y=signed(y,.89);r=r<0?signed(r,.37):r}
 return [y,r]
}
window.sectionContour=function(type,w,t,x=0,y=0){
 return Array.from({length:128},(_,i)=>{
  const [a,b]=crossPoint(type,i*TAU/128);
  return (i?'L':'M')+(x+a*w/2).toFixed(2)+' '+(y-b*t/2).toFixed(2)
 }).join('')+'Z'
};
const norm=([a,b,c])=>{let k=1/(hypot(a,b,c)||1);return [a*k,b*k,c*k]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const delta=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// Clockwise stations, starting at the top. Keep vertices explicit so the
// rim, stones, facet planes, guard seats and 2D guides use the same girdle.
const polygons={
 triangle:[[0,1],[1,-1],[-1,-1]],
 trillion:[[0,1],[1,-.85],[-1,-.85]],
 prism:[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]],
 crystal:[[0,1],[1,.57],[1,-.57],[0,-1],[-1,-.57],[-1,.57]],
 hexagon:[[0,1],[1,.5],[1,-.5],[0,-1],[-1,-.5],[-1,.5]],
 octagon:[[0,1],[.414,1],[1,.414],[1,-.414],[.414,-1],[0,-1],[-.414,-1],[-1,-.414],[-1,.414],[-.414,1]],
 pentagon:[[0,1],[1,.236],[.618,-1],[-.618,-1],[-1,.236]],
 trapezoid:[[0,1],[.51,1],[.755,0],[1,-1],[0,-1],[-1,-1],[-.755,0],[-.51,1]],
 kite:[[0,1],[1,.26],[0,-1],[-1,.26]],
 shield:[[0,1],[.89,.82],[1,-.18],[0,-1],[-1,-.18],[-.89,.82]],
 princess:[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]],
 radiant:[[0,1],[.76,1],[1,.76],[1,-.76],[.76,-1],[0,-1],[-.76,-1],[-1,-.76],[-1,.76],[-.76,1]],
 baguette:[[0,1],[.97,1],[1,.97],[1,-.97],[.97,-1],[0,-1],[-.97,-1],[-1,-.97],[-1,.97],[-.97,1]],
 rough:[[-.14,1],[.74,.71],[.71,.33],[.98,.07],[1,-.55],[.64,-.86],[.08,-1],[-.59,-.92],[-.93,-.43],[-1,.14],[-.71,.82],[-.44,.76]]
};
const polygon=shape=>Object.hasOwn(polygons,shape)?polygons[shape]:null;
window.cutPolygon=polygon;
const traced=g=>g.edge?.length===64&&g.traceCut!==false;
const uncut=g=>g.shape==='rough',domed=g=>g.shape==='cabochon'||!!g.dome;
const ridged=g=>!domed(g)&&(g.shape==='prism'||g.shape==='crystal');
function outline(shape,t){
 let x=sin(t),y=cos(t);
 if(typeof shape==='object'){
  const edge=shape.edge;
  if(edge?.length===64&&shape.traceCut!==false){
   const q=((t/TAU%1)+1)%1*64,i=floor(q),f=q-i;
   const r=edge[i%64]*(1-f)+edge[(i+1)%64]*f;
   return [clip(x*r,-1,1),clip(y*r,-1,1)]
  }
  shape=shape.shape
 }
 const poly=polygon(shape);
 if(poly){
  const s=(t/TAU%1+1)%1*poly.length,k=floor(s),u=s-k;
  const [a,b]=poly[k%poly.length],[c,d]=poly[(k+1)%poly.length];
  x=a+(c-a)*u;y=b+(d-b)*u;
  if(shape==='trillion'){
   const bow=4*u*(1-u);
   if(k===1)y-=.15*bow;
   else{x+=(k?-1:1)*.16*bow;y+=.105*bow}
  }
  return [x,y]
 }
 if(shape==='heart'){
  const r=(13*y-5*cos(2*t)-2*cos(3*t)-cos(4*t)+2.538)/14.462;
  return [x*x*x,clip(r,-1,1)]
 }
 if(shape==='halfmoon')return [x>0?2*x-1:-1,y];
 if(shape==='freeform'){
  const m=sin(2*t)*(.16*cos(3*t+.3)+.075*sin(4*t));
  return [x*(1+m*y*y),y*(1+.65*m*x*x)]
 }
 if(shape==='cushion')return [signed(x,2/3),signed(y,2/3)];
 if(shape==='emerald'){let k=max(abs(x),abs(y),(abs(x)+abs(y))/1.66);return [x/k,y/k]}
 // The pear widens to the measured girdle below centre, like the bench
 // elevation. A tangent at the waist joins the pointed tip to the bulb.
 if(shape==='pear')x=Math.sign(x)*(y>-.26?sin((1-y)*PI/2.52):sqrt(max(0,1-((y+.26)/.74)**2)));
 if(shape==='marquise')x=signed(x,1.55);
 return [x,y]
}
window.stoneOutline=outline;
const faces=new Map(),textureIds=new WeakMap();
let textureCounter=0;
function cropId(gem){
 const crop=gem.texture;
 if(!crop?.data)return gem.textureId??'';
 // Two independent photos may describe the same cut and colour. Cache
 // against the image object when no persistent crop ID is supplied.
 if(gem.textureId!=null)return gem.textureId;
 if(!textureIds.has(crop))textureIds.set(crop,++textureCounter);
 return 'crop'+textureIds.get(crop)
}
// Facet boundaries can span several screen pixels under the loupe. Blend
// only high-contrast edges of the synthetic ray field, leaving photographed
// textures, inclusions and the low-contrast body colour untouched.
function filterFacets(face){
 const {data,width}=face,step=width*4,src=data.slice();
 for(let y=1;y<width-1;y++)for(let x=1,i=step*y+4;x<width-1;x++,i+=4){
  for(let j=i;j<i+3;j++){
   const a=src[j-step],b=src[j+step],c=src[j-4],d=src[j+4],e=src[j];
   const contrast=max(a,b,c,d,e)-min(a,b,c,d,e);
   if(contrast>24)data[j]=e+min(1,(contrast-24)/50)*.14*(a+b+c+d-4*e)
  }
 }
}
// Resolve the camera ray in the actual setting's frame. Inverse seat
// angle, stone turn and lean are independent of the selected light.
function facetView(mat,az,elev){
 const a=az-(mat.angle||0),turn=mat.turn||0,pitch=mat.pitch||0;
 const x=sin(a)*cos(elev),y=-sin(elev),z=cos(a)*cos(elev);
 const u=x*cos(turn)-y*sin(turn),v=x*sin(turn)+y*cos(turn);
 return [u,v*cos(pitch)+z*sin(pitch)]
}
window.ringFacetView=facetView;
function face(gem,az,quick,elev=0,rig='softbox',view){
 // Use the same lighting for a pose regardless of which design was
 // visited first. Small accents never need the centre stone's full atlas.
 const small=gem.length<=4&&gem.width<=4;
 const size=quick?(small?72:128):small?144:320;
 const step=Math.round(principal(az)*116),pitch=Math.round(elev*116);
 const a=step/116,b=pitch/116;
 const vx=view?Math.round(view[0]*128)/128:sin(a)*cos(b);
 const vy=view?Math.round(view[1]*128)/128:-sin(b);
 const key=JSON.stringify([gem.color,gem.shape,gem.rough,gem.ridge,gem.dome,gem.name,size,step,pitch,rig,vx,vy,cropId(gem)]);
 if(!faces.has(key)){
   if(faces.size>22)faces.delete(faces.keys().next().value);
   const tile=window.gemFace(gem,size,a,b,rig,vx,vy);
   if(!quick&&!small&&!gem.texture&&!gem.dome&&!gem.rough)filterFacets(tile);
   faces.set(key,tile);
 }
 return faces.get(key)
}
window.clearFaces=()=>faces.clear();
// Eight nominal sections around the bore, clockwise from the crown.
// A null station follows the main measurement even after it changes.
// Use the same limits and precision as the width and thickness fields.
function validStations(list,lo,hi){
 if(!Array.isArray(list)||list.length!==8)return false;
 for(let i=0;i<8;i++){
  const n=list[i];
  if(n!==null&&(!Number.isFinite(n)||n<lo||n>hi||Math.round(n*100)/100!==n))return false;
 }
 return true
}
function validZones(z){
 return z==null||typeof z==='object'&&!Array.isArray(z)&&Object.keys(z).length===2&&
  validStations(z.width,...widthRange)&&validStations(z.thickness,...thicknessRange)
}
function hasZones(c){
 const z=c?.zones;
 return !!z&&validZones(z)&&(z.width.some(x=>x!==null&&x!==c.width)||
  z.thickness.some(x=>x!==null&&x!==c.thickness))
}
// A monotone cubic runs through the specified sections. The tangent
// vanishes at a crest or a flat run, so local thinning cannot create a
// notch beyond the two adjacent sectors. Wrap the neighbours at the seam.
const slope=(x,y)=>x*y<=0?0:2*x*y/(x+y);
function gaugeAt(c,z,a){
 if(!z)return {width:c.width,thickness:c.thickness};
 const q=(a%TAU)*8/TAU,base=floor(q),t=q-base;
 function sample(list,fallback){
  const p=list[(base-1)&7]??fallback,x=list[base&7]??fallback;
  const y=list[(base+1)&7]??fallback,n=list[(base+2)&7]??fallback;
  if(t===0||x===y)return x;
  const v=x+(y-x)*smooth(t)+t*(1-t)*((1-t)*slope(x-p,y-x)-t*slope(y-x,n-y));
  return clip(v,min(x,y),max(x,y))
 }
 return {width:sample(z.width,c.width),thickness:sample(z.thickness,c.thickness)}
}
window.validZones=validZones;
window.hasZones=hasZones;
window.bandGauge=(c,a)=>gaugeAt(c,validZones(c.zones)?c.zones:null,a);
// A sparse cylindrical displacement field in thousandths of a millimetre.
// Indices 0..255 follow the common band. The next two turns are separate
// tracks for individual rails. Each row stores 25 heights and 2 edge moves.
// Integer samples and copy-on-write rows keep saved jobs and undo compact.
const turns=256,across=24,channels=across+3;
function validSculpt(data){
 if(data==null)return true;
 if(data.v!==1||Array.isArray(data)||Object.keys(data).length!==2||
    !data.rows||typeof data.rows!=='object'||Array.isArray(data.rows))return false;
 const keys=Object.keys(data.rows);
 if(!keys.length||keys.length>3*turns)return false;
 for(const key of keys){
  const index=Number(key),row=data.rows[key];
  if(String(index)!==key||!Number.isInteger(index)||index<0||index>=3*turns||
     !Array.isArray(row)||row.length!==channels)return false;
  if(index>=turns&&data.rows[index&255])return false;
  let painted=false;
  for(let i=0;i<channels;i++){
   if(!Number.isInteger(row[i])||abs(row[i])>(i<=across?maxHeight:maxEdge))return false;
   if(row[i])painted=true
  }
  if(!painted)return false
 }
 return true
}
function hasSculpt(c){return !!c?.sculpt?.rows&&Object.keys(c.sculpt.rows).length>0}
function acrossWall(c,y){
 const x=abs(clip(y,-1,1));
 if(c.style==='rope'){const r=sqrt(1-x*x);return [r,-r]}
 if(c.profile==='knife')return [(1-2*pow(x,1.21))*.94+.06,-1+.13*pow(x,6)];
 if(c.profile==='flat'){
  const r=pow(max(0,1-pow(x,2/.30)),.15);
  return [r,-r]
 }
 const r=sqrt(max(0,1-pow(x,2/.89)));
 return [r,-pow(r,.37)]
}
// Cubic interpolation which cannot introduce a dent at an untouched seam.
function interpolate(p,x,y,n,t){
 if(x===y)return x;
 return x+(y-x)*smooth(t)+t*(1-t)*((1-t)*slope(x-p,y-x)-t*slope(y-x,n-y))
}
function sectionRow(rows,q,track){
 const i=floor(q),t=q-i;
 const x=rows[track+(i&255)],y=rows[track+((i+1)&255)];
 if(!x&&!y)return null;
 if(!t)return x;
 const p=rows[track+((i-1)&255)],n=rows[track+((i+2)&255)];
 const out=new Float64Array(channels);
 for(let k=0;k<channels;k++)out[k]=interpolate(p?.[k]||0,x?.[k]||0,y?.[k]||0,n?.[k]||0,t);
 return out
}
function heightAt(row,y){
 const t=clip((y+1)*.5)*across,i=floor(t);
 if(i===across)return row[across];
 return interpolate(row[max(0,i-1)],row[i],row[i+1],row[min(across,i+2)],t-i)
}
function railShape(f,common,branch,mix,lock){
 if(!common&&(!branch||!mix))return null;
 const delta=new Float64Array(channels),single=f.rails===1;
 const low=min(0,(single?thicknessRange[0]:.5)-f.gauge),high=max(0,thicknessRange[1]-f.gauge);
 for(let i=0;i<channels;i++){
  const d=((common?.[i]||0)+mix*(branch?.[i]||0))*.001;
  delta[i]=lock*(i<=across?clip(d,low,high):d)
 }
 // Widen only the indicated edge. Suppress over-trimming without moving
 // an unpainted edge or allowing the lateral parameter to fold over.
 let left=delta[across+1],right=delta[across+2];
 const total=left+right;
 const room=clip(total,min(0,(single?widthRange[0]:.6)-f.breadth),max(0,widthRange[1]-f.breadth));
 if(room!==total){left*=room/total;right*=room/total}
 return {delta,left,right,width:f.breadth+left+right}
}
function sculptAt(f,rows,a,lock){
 const q=a*turns/TAU;
 const common=sectionRow(rows,q,0);
 const left=sectionRow(rows,q,turns),right=sectionRow(rows,q,2*turns);
 if(!common&&!left&&!right||!lock)return f;
 // In a fork, both rails become a single piece at the palm. Ease any
 // separate displacement to a common surface before the rails coincide.
 const mix=smooth(clip(hypot(f.offset,f.rise)/.15));
 const l=railShape(f,common,left,mix,lock);
 const r=f.rails===1?l:railShape(f,common,right,mix,lock);
 if(!l&&!r)return f;
 f.cut=[l,r];
 const a0=-f.offset-f.breadth/2-(l?.left||0),a1=-f.offset+f.breadth/2+(l?.right||0);
 const b0=f.offset-f.breadth/2-(r?.left||0),b1=f.offset+f.breadth/2+(r?.right||0);
 f.width=max(a1,b1)-min(a0,b0);f.gap=max(0,a0-b1,b0-a1);
 return f
}
// A design may be previewed with a different setting or shank. Convert
// the two half-widths only at stations where the rail count has changed.
// The saved field stays intact until the alternative itself is painted.
function projectTracks(source,paired,at){
 let rows=source;
 const seen=new Set();
 function put(i,row){
  if(rows===source)rows={...source};
  if(row&&row.some(Boolean))rows[i]=row;else delete rows[i]
 }
 for(const key of Object.keys(source)){
  const i=key&255;
  if(seen.has(i))continue;
  seen.add(i);
  const common=source[i],dual=paired&&at(i*TAU/turns).rails===2;
  if(dual&&common){
   for(const side of [-1,1]){
    const row=Array(channels).fill(0);
    for(let j=0;j<=across;j++)row[j]=Math.round(heightAt(common,j/across+(side<0?-1:0)));
    const edge=across+(side<0?1:2);
    row[edge]=common[edge];
    put(i+(side<0?turns:2*turns),row)
   }
   put(i,null)
  }else if(!dual&&!common){
   const left=source[i+turns],right=source[i+2*turns],row=Array(channels).fill(0);
   for(let j=0;j<=across;j++){
    const l=j*2<=across&&left?left[j*2]:0;
    const r=j*2>=across&&right?right[j*2-across]:0;
    row[j]=j*2===across?Math.round((l+r)/2):l+r
   }
   for(const [k,arm] of [[1,left],[2,right]]){
    if(arm)row[across+k]=clip(arm[across+1]+arm[across+2],-maxEdge,maxEdge)
   }
   put(i,row);put(i+turns,null);put(i+2*turns,null)
  }
 }
 return rows
}
function beginStroke(c,v,options={}){
 const {mode='add',axis='thickness',radius=1.6,depth=.15,mirror=false}=options;
 if(!['add','remove','restore','smooth'].includes(mode)||!['thickness','width','both'].includes(axis)||
   !Number.isFinite(radius)||!Number.isFinite(depth)||radius<=0||depth<0||!validSculpt(c.sculpt))
  throw Error('Invalid brush settings.');
 const surface=bandModel({...c},v),ri=c.diameter/2;
 const initial=surface.rows||{},rows={...initial},changes=new Map(),bounds=new Map();
 const reach=clip(radius,.5,12),step=clip(depth,0,1)*1000*(mode==='remove'?-1:1);
 let changed=false,finished=false;
 // A stroke lays down one layer. Repeated pointer samples at a point
 // cannot deepen it merely because an input device reports more often.
 function mark(key,index,distance,lo,hi){
  const t=distance/reach;
  const strength=mode==='restore'?1-smooth(clip((t-1)*4)):1-smooth(clip(t));
  if(strength<=0)return false;
  const old=initial[key]?.[index]||0;
  let value=mode==='restore'?Math.round(old*(1-strength)):
    clip(clip(old,lo,hi)+Math.round(step*strength),lo,hi);
  if(mode==='smooth'){
   // Symmetric low-pass filter in band coordinates. Sample only the
   // pre-stroke field so the result does not depend on drag direction.
   const row=initial[key],offset=key&~255;
   const sample=(r,i)=>r?.[i]||0;
   const around=sample(initial[offset+((key-1)&255)],index)+sample(initial[offset+((key+1)&255)],index);
   const acrossBand=index<=across?sample(row,max(0,index-1))+sample(row,min(across,index+1)):around;
   const blend=(around+acrossBand)*.25;
   value=clip(Math.round(old+(blend-old)*strength*clip(depth*2)),lo,hi)
  }
  if(old===value)return false;
  const row=changes.get(key);
  if(row&&abs(value-old)<=abs(row[index]-old))return false;
  const target=row||initial[key]?.slice()||Array(channels).fill(0);
  target[index]=value;
  if(!row)changes.set(key,target);
  return true
 }
 const layer={v:1,rows};
 function strokeAt(hit){
  if(finished||!hit||!Number.isFinite(hit.a)||!Number.isFinite(hit.y)||![-1,0,1].includes(hit.rail))return false;
  const a=principal(hit.a),q=a*turns/TAU,y=clip(hit.y,-1,1),track=hit.rail<0?turns:hit.rail>0?turns*2:0;
  if(abs(a)<surface.stop)return false;
  const f=surface.at(a),R=ri+f.gauge+f.lift;
  const half=(f.cut?.[hit.rail>0?1:0]?.width??f.breadth)*.5;
  // A fine brush can fall between two samples on a broad or flared band.
  // Cover at least one grid interval, sharing a dab between its neighbours.
  const pitch=min(TAU*R/turns,reach),breadth=min(half,reach*across/2);
  const extent=reach*(mode==='restore'?1.25:1),span=extent/pitch,spread=extent/breadth;
  const first=max(0,floor((y+1-spread)*across/2)),last=min(across,Math.ceil((y+1+spread)*across/2));
  let result=false;
  for(let j=Math.ceil(q-span);j<=q+span;j++){
   const angle=principal(j*TAU/turns);
   if(abs(angle)<surface.stop||surface.stop&&angle*a<0&&abs(angle)+abs(a)<PI)continue;
   const key=track+(j&255),along=abs(j-q)*pitch;
   let limits=bounds.get(key);
   if(!limits){
    const section=surface.at(angle),single=section.rails===1;
    if(track?single:!single)continue;
    limits={t0:Math.ceil(min(0,(single?thicknessRange[0]:.5)-section.gauge)*1000),
      t1:Math.floor(max(0,thicknessRange[1]-section.gauge)*1000),
      w0:Math.ceil(min(0,(single?widthRange[0]:.6)-section.breadth)*1000),
      w1:Math.floor(max(0,widthRange[1]-section.breadth)*1000)};
    bounds.set(key,limits)
   }
   let dirty=false;
   if(axis!=='width'){
    for(let k=first;k<=last;k++){
     const d=(k*2/across-1-y)*breadth;
     if(mark(key,k,sqrt(d*d+along*along),max(-maxHeight,limits.t0),min(maxHeight,limits.t1)))dirty=true
    }
   }
   if(axis!=='thickness'){
    if(mode==='restore'&&axis==='both'){
     for(let k=0;k<2;k++){
      const near=(k===0)===(y<0),d=near?0:half*(k*2-1-y);
      if(mark(key,across+1+k,sqrt(along*along+d*d),-maxEdge,maxEdge))dirty=true
     }
    }else{
     const edge=across+(y<0?1:2),other=across+(y<0?2:1);
     const placed=rows[key]?.[other]||0;
     if(mark(key,edge,along,max(-maxEdge,limits.w0-placed),min(maxEdge,limits.w1-placed)))dirty=true
    }
   }
   if(dirty){
    const row=changes.get(key);
    if(row.some(Boolean))rows[key]=row;else delete rows[key];
    result=true
   }
  }
  if(result){
   changed=true;
   if(Object.keys(rows).length)c.sculpt=layer;else delete c.sculpt
  }
  return result
 }
 function dab(hit){
  const direct=strokeAt(hit);
  // A second pass targets the opposite shoulder in the same metal layer.
  // Keep the rail and axial edge, and never double the seam or crown.
  if(!mirror||!hit||!Number.isFinite(hit.a)||abs(sin(hit.a))<1e-8)return direct;
  return strokeAt({...hit,a:-hit.a})||direct
 }
 function finish(){finished=true;return changed}
 return {dab,finish}
}
// The fast preview and offscreen pick map consume this same geometry.
// A solitary gemstone and its setting can be mounted on a different
// piece. Exclude every shank vertex, including the shoulders and supports.
window.pieceHead=(c,v,quick=false)=>geometry(c,v,quick,false,false,false,1,1,true).filter(mesh=>mesh.seat===0);
window.ringMeshData=(c,v,explode)=>geometry(c,v,true,!!explode,false,false);
window.ringFace=(gem,az,elev=0,rig,view)=>face(gem,az,true,elev,rig,view);
window.ringPicker=(hits,w,h,c,v,scale)=>picker(hits,w,h,bandModel(c,v),scale,c.style,c.profile);
window.hasSculpt=hasSculpt;
window.Sculpt={begin:beginStroke,valid:validSculpt,has:hasSculpt,across:acrossWall};
// Carved, single-piece bands. The inside diameter is always cylindrical.
// Broad, periodic swells make a continuous seam with a quiet palm side.
// Width is a multiplier, drift an axial movement in mm, and wall the
// extra height above the base thickness. Roll moves the ridge sideways.
function fluidSection(style,a,W,T,bare,shoulder,pitchWidth){
 const j=abs(a),palm=smooth(clip((2.92-j)/1.12));
 const active=bare?1:smooth(clip(j/shoulder));
 const crest=palm*active,driftScale=clip(W,1.9,3.95);
 const pool=(x,k)=>exp(k*(cos(a-x)-1));
 let width=1,drift=0,wall=0,roll=0;
 if(style==='flow'){
  // A thin stream opens into a single lopsided, rounded shoulder.
  const left=pool(-.64,5.9),right=pool(.92,8),bend=pool(.35,14);
  width=.96+.84*left+.35*right-.13*bend;
  wall=.32*left+.15*right;
  drift=.56*sin(2.41*a+.46)+.21*sin(3.5*a-1.1);
  roll=.22*sin(2.2*a+.86)
 }else if(style==='melt'){
  // Rounded irregular lips break up both edges and the reflected highlights.
  const l=pool(-1.24,42)+1.14*pool(.06,29)+.72*pool(.83,50)+.85*pool(1.73,30);
  const r=pool(-1.82,30)+1.1*pool(-.7,30)+.86*pool(.48,68)+1.24*pool(1.25,44);
  width=.97+.53*l+.49*r;
  wall=.11+.17*l+.22*r+.09*sin(7*a+.3);
  drift=.24*(l-r)+.13*sin(3.4*a+.6);
  roll=.16*sin(7*a-.24)+.09*cos(11*a+.55)
 }else if(style==='tide'){
  // A high rounded crest and a lower return wave, with a small off-axis tail.
  const high=pool(-.48,14),low=pool(.53,7.5),tail=pool(1.64,13);
  width=.91+.51*high+.30*low+.27*tail;
  wall=.60*high+.28*low+.22*tail;
  drift=1.03*high-.87*low+.48*tail-.54*pool(-1.57,9);
  roll=.24*cos(3.2*a+.4)
 }else{
  // Alternating pools stay joined by generous waists, with no separate beads.
  const phase=clip(31/pitchWidth,7,17)*a+.39*sin(3*a+.08)-.27*cos(2*a+.18);
  const rounded=1-pow(.5-.5*cos(phase),1.65);
  const pools=rounded*(1+.16*cos(3*a+.15)+.07*sin(5*a-.55));
  width=.78+1.14*pools;
  wall=.56*pools;
  drift=.1*sin(4.66*a+.47);
  roll=.09*sin(3.66*a-.51)
 }
 return {ratio:1+palm*(width-1),sweep:driftScale*crest*drift,
  gauge:T*(1+wall*crest),roll:roll*crest}
}
// Existing designs fit the shoulders to their first stone. Keep that
// footprint once the gem is edited. The actual seat always uses the new cut.
function centreFootprint(c,v){
 return footprint(settingStone(c.gems[0],mountKind(c,v,0)),gemAngle(c,0))
}
window.bandFootprint=(c,v)=>c.shoulderSpan||centreFootprint(c,v);
// Sweep a cross-section about the finger. The same function also supplies the
// workshop elevations, so their shoulders agree with the rotating model.
function bandModel(c,v){
 const zones=hasZones(c)?c.zones:null;
 let rows=null;
 const crown=gaugeAt(c,zones,0);
 const ri=c.diameter/2,ro=ri+crown.thickness;
 // Keep the pitch and repeat count stable when one part of the ring
 // changes. For a uniform override use its dimensions throughout.
 const uniform=key=>zones&&zones[key].every(x=>(x??c[key])===crown[key])?crown[key]:c[key];
 const pitchWidth=uniform('width'),R=ri+uniform('thickness')/2;
 const style=c.style||'classic',bare=c.bare===true||!c.gems?.length;
 const g=bare?null:c.gems[0],turn=!!g&&!!gemAngle(c,0);
 const [stoneX,stoneY]=g?centreFootprint(c,v):[0,0];
 const [halfX,halfY]=g&&c.shoulderSpan||[stoneX,stoneY];
 const split=!!g&&v===2,claw=!!g&&v===1,beaded=!!g&&v===3;
 const rope=style==='rope',braid=style==='twist',double=style==='double';
 const fluid=style==='flow'||style==='melt'||style==='tide'||style==='pebble';
 const twin=double||braid||rope,paired=split||twin;
 const samples=Array.isArray(c.outline)&&c.outline.length===9&&c.outline.every(Number.isFinite)?c.outline:null;
 const flare=Number.isFinite(c.flare)?clip(c.flare,.55,2.2):null;
 const wave=Number.isFinite(c.sweep)?clip(c.sweep,-4,4):style==='wave'?clip(pitchWidth*1.2,1.9,3.4):0;
 const original=!bare&&style==='classic'&&!samples&&!turn&&!wave&&(flare===null||flare===1);
 const seat=style==='dome'?.85*crown.thickness:style==='ridge'?.45*crown.thickness:style==='signet'?.65:0;
 const open=!split?0:original?Math.asin(clip((halfX+.3)*.68/(ro+.65),.035,.9)):Math.atan2(.56*halfX,ro+seat-.24);
 // The ends of a broad split must still reach the gallery floor.
 const stop=zones&&split&&original?min(open,Math.acos((ro-.25)/(ro+.55))):open;
 const cap=Math.atan2(clip(halfX+1.25,3.5,ro*.8),ro+.65);
 const turns=clip(Math.round(TAU*R/(pitchWidth*3.75)),4,10);
 function measured(a){
  // Nine widths read at equal angle intervals from left to right. Catmull–
  // Rom interpolation preserves each observed shoulder without hard creases.
  let t=clip(4+8*a/PI,0,8),i=floor(t),q=t-i;
  const sample=k=>samples[clip(k,0,8)];
  let p=sample(i-1),r=sample(i),s=sample(i+1),z=sample(i+2);
  let ratio=r+.5*q*((s-p)+q*((2*p-5*r+4*s-z)+q*(3*(r-s)-p+z)));
  return 1+(clip(ratio,.55,2.2)-1)*smooth(clip(1-(abs(a)-PI/2)/.61))
 }
 function at(a){
  a=principal(a);
  const local=zones?gaugeAt(c,zones,a):c;
  const W=local.width,T=local.thickness;
  const j=abs(a),near=smooth(clip((1.78-j)/(1.58-stop))),head=smooth(clip(1-j));
  const fork=!split?0:smooth(clip((1.28-j)/(original?1.08:1.28-stop)));
  let ratio=1,lift=0,sweep=wave*sin(2*a)*smooth(clip((2.72-j)/1.6)),flat=0;
  let gauge=T,roll=0;
  if(fluid){
   const section=fluidSection(style,a,W,T,bare,clip(cap,.41,.86),pitchWidth);
   // Scale deviations from a cylinder, not the finger opening.
   const amount=Number.isFinite(c.liquid)?clip(c.liquid,0,1.4):1;
   ratio=1+amount*(section.ratio-1);gauge=T+amount*(section.gauge-T);
   roll=amount*section.roll;sweep+=amount*section.sweep;
  }
  if(style==='taper')ratio=1-.54*near+.18*sin(PI*near);
  if(style==='dome'){ratio=1+1.2*near;lift=.85*T*near}
  if(style==='ridge')lift=.45*T;
  if(style==='signet'){
   // A planar table above the circular bore with continuously rounded shoulders.
   flat=smooth(clip((cap+.51-j)/.51));
   const u=clip((j-cap)/.16);
   const bend=j<=cap?j:cap+.08*u*(2-u);
   const table=(ro+.65)/cos(bend);
   lift=(table-(ri+T))*smooth(clip((1.75-j)/(1.75-cap-.16)));
   if(lift<0){gauge+=lift;lift=0}
   ratio=1+(max(halfY*2+1.9,7.6,1.78*W)/W-1)*smooth(clip((1.85-j)/(1.85-cap)));
  }
  if(style==='chevron'){
   const cusp=(sqrt(j*j+.0025)-.05)/.94,drop=clip(W*1.8,3.15,5.1);
   sweep+=drop*(bare?pow(max(0,1-.68*cusp),2):-sin(min(PI/2,cusp*1.65))*smooth(clip((2.01-j)/1.15)));
  }
  if(samples)ratio=measured(a);
  else if(flare!==null)ratio=1+(flare-1)*near;
  // Periodic correction to the natural width, including the palm side.
  // Interpolate through the join with the same tangent on both sides.
  if(c.widthCurve?.length===32){
   const t=(a/TAU%1+1)%1*32,i=floor(t),u=t-i;
   const [p,r,s,z]=[-1,0,1,2].map(k=>c.widthCurve[(i+k)&31]);
   ratio=clip(ratio*clip(r+.5*u*((s-p)+u*(2*p-5*r+4*s-z+u*(3*(r-s)+z-p))),.5,1.9),.36,2.75)
  }
  let breadth=W*ratio,offset=0,rise=0;
  if(claw)lift+=.95*smooth(clip((1-j)/.87));
  if(!samples&&flare===null){
   if(claw)breadth*=1-.23*head;
   if(beaded)breadth*=1+.28*head;
  }
  if(double){
   // Leave an open channel between two complete, linked rails.
   offset=max(.65,.49*breadth);
   breadth=max(.69,breadth*.54);
  }else if(braid){
   const weft=smooth(clip((2.28-j)/1.05));
   const twist=Number.isInteger(c.twist)&&c.twist?clip(c.twist,-4,4)/2:1;
   const phase=bare?2.46*a*twist+PI/2:2.24*a*twist;
   offset=weft*cos(phase)*max(1.13,breadth*.72);
   breadth*=1-.49*weft;
   gauge=T*(1-.29*weft);
   rise=.48*gauge*weft*pow(sin(phase),3);
  }else if(rope){
   // Opposed helices. An integral turn count closes the seam on the palm.
   offset=.242*breadth*cos(turns*a);
   rise=.242*T*sin(turns*a);
   breadth*=.516;gauge*=.516;
  }
  if(split){
   if(original){
    breadth*=1-.5*fork;offset=fork*max(halfY*.77,W*.6);
    lift=fork*(.55+min(halfX*.19,.8));
    if(zones){
     // A split has no section at zero. Blend the tips into the setting
     // height rather than leaving a gap below a thicker crown.
     const neck=smooth(clip(1-(j-stop)/.39));
     gauge+=(crown.thickness-gauge)*neck;
     offset+=(fork*halfY*.77-offset)*neck;
     breadth+=(min(breadth,.95*halfY)-breadth)*neck
    }
   }else{
    // Ease each fork into the gallery, with room for long east-west stones.
    const neck=smooth(clip(1-(j-stop)/.42)),tip=.56*halfY;
    sweep*=.75*smooth(clip((j-stop)/.84));rise*=1-neck;
    const spread=max(.8*halfY,W*.59);
    offset=offset*(1-fork)+spread*fork+(tip-spread)*neck;
    breadth+=(max(.7,W*clip(ratio,.7,1.48)*.51)-breadth)*(twin?neck:fork);
    if(zones)breadth+=(min(breadth,.9*halfY)-breadth)*neck;
    gauge+=(T-gauge)*neck;roll*=1-neck;
    const extra=max(.62,(ro+seat+.30)/cos(stop)-ro-seat);
    lift+=extra*fork;
    lift+=(extra+seat-lift)*neck;
   }
  }
  let gap=max(0,abs(offset)*2-breadth),width=abs(offset)*2+breadth;
  if(c.nestCurve?.length===128){
   const u=(a/TAU%1+1)%1*128,k=floor(u);
   sweep+=c.nestCurve[k&127]*(1-u+k)+c.nestCurve[(k+1)&127]*(u-k)
  }
  const f={width,thickness:T,sweep,lift,rails:paired&&(abs(offset)+abs(rise)>.001)?2:1,gap,rise,offset,breadth,gauge,flat,fork,roll};
  if(!rows)return f;
  const lock=bare?1:smooth(clip((j-stop)*ri/.65));
  return sculptAt(f,rows,a,lock)
 }
 // Share the exact section coordinates with the silver estimator. Angular
 // stations go from -π to +π, with zero directly under the centre gem.
 const point=b=>rope?[sin(b),cos(b)]:crossPoint(c.profile,b);
 const shifted=(f,y)=>f.roll ? y+f.roll*(1-y*y) : y;
 function lateral(f,y,s){
  // An even sideways displacement preserves the section's area and span.
  const cut=f.cut?.[s>0?1:0];
  if(cut)return f.sweep+shifted(f,y)*cut.width/2+s*f.offset+(cut.right-cut.left)/2;
  return f.sweep+shifted(f,y)*f.breadth/2+s*f.offset
 }
 function radius(a,f,y,r,s){
  const {gauge,lift,flat,fork,rise,thickness:T}=f;
  if(flat>0&&r>0)r+=(pow(r,.13)-r)*flat;
  let rr=ri+gauge*(1+r)/2;
  if(rope)rr+=(T-gauge)/2+s*rise;
  else rr+=abs(rise)+s*rise;
  let crest=lift-.07*fork*s*shifted(f,y);
  if(style==='ridge')crest-=T*.45*min(1,1.6*abs(y));
  rr+=crest*pow((r+1)/2,.83);
  if(split&&!original){
   // Ease each arm into the gallery floor, ending inside the metal.
   const end=smooth(clip(1-(abs(principal(a))-stop)/.39));
   rr+=((ro+seat-.49+.2*r)/cos(stop)-rr)*end;
  }
  const cut=f.cut?.[s>0?1:0];
  // Anchor the bore. Stretch the wall without translating the inside or
  // modifying the rise of the rail on the far side of a twisted shank.
  if(cut)rr+=heightAt(cut.delta,y)*(1+r)/2;
  return rr
 }
 if(hasSculpt(c))rows=projectTracks(c.sculpt.rows,paired,at);
 return {at,point,lateral,radius,style,bare,turn,halfX:stoneX,halfY:stoneY,split,paired,stop,seat,original,fluid,crown,zones,rows}
}
window.bandSweep=bandModel;
window.bandSection=(c,v,radians)=>bandModel(c,v).at(radians);
// A stone's place on the ring is independent of its array index. Older
// projects without an explicit side retain their original left/right order.
function gemSide(g,index){return index?g.side||(index%2?'left':'right'):'centre'}
function gemAngle(c,i){return (c.gems[i].angle??(i?c.gems[i].turn:c.turn)??0)%360}
function settingStone(g,kind){
  if(uncut(g))return {...g,rough:true,dome:false};
  if(g.shape==='cabochon')return {...g,dome:true};
  // A measured outline, photograph, dome or pointed cut always keeps
  // its shape. Approximate a crystal edge for an otherwise plain oval.
  if(kind==='raw'&&!g.dome&&!g.texture&&['oval','round','cushion'].includes(g.shape)){
   if(g.edge)return {...g,rough:true};
   const edge=Array.from({length:64},(_,i)=>{
    const t=i*TAU/64;
    return 1+sin(2*t)*(.116*cos(3*t+.75)+.091*sin(5*t+.32)+.035*sin(13*t))
   });
   return {...g,rough:true,edge}
  }
  return g
}
window.settingStone=settingStone;
function footprint(g,degrees){
 const x=g.width/2,y=g.length/2;
 if(!(degrees%180))return [x,y];
 if(!(degrees%90))return [y,x];
 const a=degrees*PI/180,u=cos(a),v=sin(a);
 // Project the actual girdle, including pear tips, corners and traced cuts.
 let w=0,h=0;
 for(let i=0;i<96;i++){
  const [l,r]=outline(g,TAU*i/96);
  w=max(w,abs(l*x*u+r*y*v));h=max(h,abs(r*y*u-l*x*v))
 }
 return [w,h]
}
const mountScale=g=>clip(g.mountScale||1,.6,1.8);
const liquidHead=k=>k==='molten'||k==='reef'||k==='driftClaw'||k==='raw';
// Standalone workers only load the geometry. Keep automatic accent choices
// aligned with the catalogue without requiring a UI module in that context.
function mountKind(c,v,i){
 const head=headFamily[c.setting]===v?c.setting:'';
 return i?c.gems[i].mount||(liquidHead(head)?'molten':head==='channel'||head==='flush'?head:''):head
}
const rimWidths={solitaire:.43,ropeRim:.95,scallop:1,step:.86,petal:.87,vintage:.65,tulip:.83,sunburst:1.75,milgrain:.75};
function rimSpace(c,v,i){
 const id=mountKind(c,v,i),s=mountScale(c.gems[i]);
 // Shared metal can flow between two adjacent molten settings. Channel
 // stones share rails, so only reserve the girdle along the row.
 if(id==='channel')return 0;
 if(id==='flush')return .19*s;
 if(liquidHead(id))return (i?.21:.46)*s;
 if(i)return s*(id==='milgrain'?.75:id==='bezel'||(!id&&v!==1)?.32:.36);
 return s*(rimWidths[id]||[.47,.45,.47,1.4][v])
}
const headFamily={flush:0,channel:0,solitaire:1,molten:0,driftClaw:1,reef:0,raw:0,half:0,step:0,six:1,compass:1,twin:1,petal:1,splitClaw:2,milgrain:3,eastWest:0,ropeRim:0,scallop:0,eight:1,vintage:1,tulip:1,splitSix:2,sunburst:3};
function gemMounts(c,v,model=bandModel(c,v)){
 if(model.bare)return [];
 const {at,radius,halfX,split,seat,original,crown:topSection,zones}=model;
 const ri=c.diameter/2,T=topSection.thickness,ro=ri+T,rope=model.style==='rope';
 // A new row expands radially. Use each rotated girdle plus its own
 // surrounding metal to reserve an arc on that shoulder. Preserve the
 // legacy positions for the original single and trilogy templates.
 const head=mountKind(c,v,0),inset=head==='flush'||head==='channel';
 const dense=inset||liquidHead(head)||head==='solitaire'||c.gems.length>3||c.gems.some((g,i)=>i&&g.mount)||
  c.gems.length===3&&gemSide(c.gems[1],1)===gemSide(c.gems[2],2)||
  ['eastWest','ropeRim','scallop','eight','vintage','tulip','splitSix','sunburst'].includes(c.setting)&&headFamily[c.setting]===v;
 const ends={},rows={left:[],right:[]};
 return c.gems.map((g,index)=>{
  const kind=mountKind(c,v,index);
  const claw=index&&kind?kind==='claw'||kind==='six':v===1;
  const side=gemSide(g,index),degrees=gemAngle(c,index),rotated=!!degrees;
  const x=g.width/2,y=g.length/2;
  let crown=g.depth?min(g.depth*.26,x*.48):max(.38,x*.31);
  let h=g.depth?g.depth-crown:max(.8,x*.83);
  if(ridged(g)){
   crown=min(g.ridge||clip(x*.75,.35,3),g.depth?g.depth*.9:6);
   h=g.depth?g.depth-crown:max(.32,x*.45)
  }else if(domed(g)){
   h=g.depth?min(.62,g.depth*.24):clip(x*.20,.26,.62);
   crown=g.depth?g.depth-h:max(.5,x*.72)
  }
  let base=ro-.24,angle=0,centre=0;
  const sign=side==='left'?-1:1;
  const [span,across]=footprint(settingStone(g,kind),degrees);
  // A clustered accent sits in the valley above two larger neighbours.
  // It doesn't use up the next point along the shoulder.
  const manual=Number.isFinite(g.seatAngle)||Number.isFinite(g.seatWidth);
  const anchors=rows[side],nest=!manual&&head==='reef'&&kind!=='flush'&&kind!=='channel'&&!!g.nest&&anchors?.length>=2;
  const near=nest&&anchors[anchors.length-2],far=nest&&anchors[anchors.length-1];
  if(nest){
   angle=(near.angle+far.angle)/2
  }else if(index){
   const pointed=[g.shape,c.gems[0].shape].some(s=>s==='pear'||s==='marquise');
   const gap=v===3?2.22:claw?(pointed?.78:.38):1.18;
   if(dense){
    const clearance=k=>k==='channel'?.055:liquidHead(k)?.07:.16;
    const reach=Math.atan2(span+rimSpace(c,v,index)+clearance(kind),ro);
    angle=sign*((ends[side]??Math.atan2(halfX+rimSpace(c,v,0)+clearance(head),ro))+reach);
    ends[side]=abs(angle)+reach
   }else{
    // Legacy trilogy positions remain continuous through the 100% mark.
    const extra=i=>rimSpace(c,v,i)*(1-1/mountScale(c.gems[i]));
    angle=sign*2*Math.asin(clip((halfX+span+gap+extra(0)+extra(index))/(2*(ro+h)),0,.95))
   }
   if(split)base+=.22
  }
  // Signed distances are measured on the shank, relative to the normal
  // seat for this head. Keep the tip of a split band under its setting.
  const along=index?min(4,ri*.54):min(3,ri*.35,halfX*(split?.28:.8));
  // A traced landmark is an absolute arc length on the shank plus
  // the lateral residual left after applying the normal editable shift.
  // Keep offsets relative to that point so sizing a neighbour cannot
  // dislodge it. Only the two bounded numbers travel in a shared design.
  const anchor=!manual&&g.photoSeat;
  if(anchor)angle=clip(anchor[0]/ro,-1.43,1.43);
  const lo=!anchor&&!nest&&index&&sign===1?-min(along,.7):-along,hi=!anchor&&!nest&&index&&sign===-1?min(along,.7):along;
  const offset=manual?0:clip(g.offset||0,lo,hi);
  angle=Number.isFinite(g.seatAngle)?clip(g.seatAngle,-180,180)*PI/180:clip(angle+offset/ro,-PI+.02,PI-.02);
  let z=ro+h+(claw?.95:split?.54:.12)+(index&&split?.67:0);
  const followsCurve=c.nestCurve?.length===128&&!split;
  const supported=followsCurve||manual||!!anchor||!original||!!index&&(claw||rotated||dense)||!!zones&&(split||!!index&&at(angle).thickness!==T)||!!offset||!!g.shift;
  const f=at(angle);
  let support;
  if(index&&split&&!supported){
   support=[angle,f.offset,ro+.46,.52]
  }else if(supported){
   if(index||manual&&split&&abs(angle)>model.stop){
    const top=zones?max(radius(angle,f,0,1,-1),radius(angle,f,0,1,1)):
     ri+f.gauge+f.lift+(rope?(T-f.gauge)/2+abs(f.rise):2*abs(f.rise));
    centre=f.sweep;
    const reach=abs(f.offset);
    if(reach>.5)support=[angle,reach,top-.29,min(.51,.42*f.thickness),centre];
    base=zones?max(ri+.5,top-.24):top-.24;z=top+h+(claw?.28:.12)
   }else{
    base+=seat;z+=seat;
    if((manual||offset||anchor||followsCurve)&&!split){
     const delta=radius(angle,f,0,1,1)-radius(0,at(0),0,1,1);
     base+=delta;z+=delta;centre=f.sweep
    }
   }
  }
  const limit=manual?20:min(4,.38*f.width,split&&!index?.4*across:4);
  const shift=clip((manual?g.seatWidth:g.shift)||0,-limit,limit);
  // A manual position follows the local edge of a wavy or sculpted band.
  // It no longer depends on the dimensions, order or presence of neighbours.
  centre=manual?f.sweep+shift:centre+shift;
  // Seat nearly level with the band for flush work, reserve enough wall
  // beneath the culet and surface a fit warning for an oversized stone.
  const top=max(radius(angle,f,0,1,-1),radius(angle,f,0,1,1));
  if(kind==='flush'||kind==='channel'||liquidHead(kind)){
   const channel=kind==='channel',molten=liquidHead(kind);
   const depth=h+crown;
   if(!molten&&!domed(g)&&!ridged(g)){
    crown=min(crown,(channel?.36:.205)*min(x,y));h=depth-crown
   }
   const rise=molten?max(.22,h*.74):channel?.13:.025;
   z=max(top+rise,ri+h+.23);
   base=max(ri+.19,top-min(.57,(top-ri)*.54))
  }else if(kind==='solitaire')z+=.68;
  if(nest){
   centre=max(near.centre+.77*near.across,far.centre+.77*far.across)+.39*across+shift;
   z=max(z,.5*(near.z+far.z)+.04)
  }
  if(anchor)centre+=clip(anchor[1],-12,12);
  // Lean around the girdle. Clear the low edge without resizing the band.
  const level=kind==='flush'||kind==='channel',pitch=level?0:clip(g.incline||0,-20,20)*PI/180;
  if(!level)z+=clip(g.rise||0,0,3)+max(0,abs(sin(pitch))*y-h*.45);
  const apex=z+crown*cos(pitch),dy=-crown*sin(pitch),dx=dy*sin(degrees*PI/180);
  const m={kind,nest:!!nest,top,width:f.width,degrees,angle,side,centre,base,z,h,crown,supported,support,span,across,ro,
   offset,shift,lo,hi,limit,manual,track:centre-f.sweep,pitch,position:[apex*sin(angle)+dx*cos(angle),centre+dy*cos(degrees*PI/180),apex*cos(angle)-dx*sin(angle)]};
  if(!index){rows.left.push(m);rows.right.push(m)}
  else if(!nest)anchors?.push(m);
  return m
 })
}
// A conservative layout check, not a substitute for a physical dry fit.
window.seatConcerns=(c,v,seats=gemMounts(c,v))=>{
 const issues=new Set();
 const pad=seats.map((m,i)=>Math.atan2(m.span+rimSpace(c,v,i),max(m.ro,m.z-.1)));
 seats.forEach((m,i)=>{
  const residual=m.manual?0:c.gems[i].photoSeat?.[1]||0;
  if(!m.nest&&abs(m.shift+residual)>m.width*.5+m.across*.45)
   issues.add(m.manual?'A setting extends off the band. Check the support or move it closer.':'A traced stone sits off the band. Check the band angle or move the stone closer.');
  if(m.kind==='flush'||m.kind==='channel'){
   const channel=m.kind==='channel',id=channel?'Channel':'Flush';
   const margin=(channel?.48:.35)*mountScale(c.gems[i]);
   if((m.across+abs(m.shift+residual)+margin)*2>m.width+.005)
    issues.add(id+' setting needs a wider band or a smaller stone.');
   if(m.top-c.diameter/2<m.h+(channel?.14:.28))
    issues.add(id+' setting needs a thicker wall or a shallower stone.');
  }
  if(abs(m.angle)+pad[i]>2.3)issues.add('Stones reach under the finger. Try fewer or smaller side stones.');
  for(let j=0;j<i;j++){
   const other=seats[j];
   const d=abs(principal(m.angle-other.angle)),gap=abs(m.centre-other.centre);
   const pooled=m.nest||other.nest;
   const touch=pooled?hypot(d*min(m.z,other.z)/(m.span+other.span+.07),gap/(m.across+other.across+.07))<1
    :d<pad[i]+pad[j]-.002&&gap<m.across+other.across+.5;
   if(touch)
    issues.add('Settings may touch. Space the stones further apart or choose smaller stones.')
  }
 });
 return [...issues]
};
window.gemMounts=gemMounts;
window.gemSide=gemSide;
window.gemAngle=gemAngle;
const clawSize=g=>clip(.0675*min(g.width,g.length),.15,.43);
// Fixed guards sit on exposed points. A fine rotation moves the other
// claws along the girdle, keeping the tip covered even on an angled seat.
const triangleTips=[0,TAU/3,TAU*2/3],squareTips=[PI/4,3*PI/4,5*PI/4,7*PI/4];
const guards={
 pear:[0],marquise:[0,PI],triangle:triangleTips,trillion:triangleTips,prism:squareTips,
 crystal:[0,PI],halfmoon:[0,PI],shield:[PI],heart:[PI],kite:[0,PI/2,PI,PI*1.5],
 princess:squareTips,trapezoid:squareTips,pentagon:[0]
};
const guardAngles=g=>!traced(g)&&Object.hasOwn(guards,g.shape)?guards[g.shape]:[];
const pointGuard=(g,t)=>guardAngles(g).some(k=>abs(principal(t-k))<.001);
window.pointGuard=pointGuard;
window.guardAngles=guardAngles;
// Shared with the workshop plates. Angles are local to the stone and
// start at the north tip, before the complete assembly is turned.
function prongAngles(g,kind){
 const tips=guardAngles(g);
 const count=kind==='eight'?8:['six','petal','splitSix'].includes(kind)?6:kind==='compass'?4:0;
 const turn=clip(g.clawTurn||0,-30,30)*PI/180;
 let angles;
 if(count)angles=Array.from({length:count},(_,i)=>i*TAU/count);
 else if(tips.length>=3)angles=tips.slice();
 else if(g.shape==='pear')angles=[0,1.47,-1.47,2.54,-2.54];
 else if(g.shape==='marquise')angles=[0,1.13,-1.13,PI,PI-1.13,PI+1.13];
 else if(g.shape==='halfmoon'||g.shape==='crystal')angles=[0,PI/2,PI,PI*1.5];
 else if(g.shape==='heart'||g.shape==='shield')angles=[.87,-.87,PI];
 else if(g.shape==='pentagon')angles=Array.from({length:5},(_,i)=>i*TAU/5);
 else angles=[.72,-.72,PI-.72,PI+.72];
 if(tips.length){
  // Anchor the closest free claw to each point, keeping the chosen count.
  const free=angles.slice();
  for(const t of tips){
   const dist=u=>abs(principal(u-t));
   const a=free.reduce((a,b)=>dist(b)<dist(a)?b:a);
   free.splice(free.indexOf(a),1)
  }
  angles=tips.concat(free.map(t=>{
   const d=min(...tips.map(a=>abs(principal(t-a))))*.46;
   return t+clip(turn,-d,d)
  })).sort((a,b)=>a-b)
 }else if(turn)angles=angles.map(t=>t+turn);
 if(kind!=='twin')return angles;
 return angles.flatMap(t=>{
  if(pointGuard(g,t))return [t];
  // Place the pair along the local tangent, including clipped corners.
  const [a,b]=outline(g,t-.02),[l,r]=outline(g,t+.02);
  const d=min(.29,.078*clawSize(g)/max(.001,hypot(g.width*(a-l),g.length*(b-r))));
  return [t-d,t+d]
 })
}
window.prongAngles=prongAngles;
function geometry(c,v,quick,explode,pick,changes,form=1,assembly=1,headOnly=false){
 const model=bandModel(c,v);
 const {at,point,lateral,radius,style,bare,turn,halfX,halfY,split,paired,stop,seat,original,fluid,crown,zones}=model;
 let meshes=[],ri=c.diameter/2,T=crown.thickness,ro=ri+T,R=(ri+ro)/2;
 const rope=style==='rope';
 // A comparison card may use another family with the very same draft.
 const head=headFamily[c.setting]===v?c.setting:'';
 const sculpt=hasSculpt(c);
 let N=rope?(quick?144:344):fluid?(quick?128:288):(quick?100:204);
 if(sculpt)N=max(N,quick?144:320);
 // vertices: position, surface normal, coordinates, local contact shading
 function mesh(n,m,f,mat=0,wrapU=true,wrapV=true){
  let l=m+1,p=new Array((n+1)*l),i,j;
  for(i=0;i<=n;i++)for(j=0;j<=m;j++){
   const a=f(i/n,j/m,i,j);
   p[i*l+j]=[a[0],a[1],a[2],0,0,0,a[3]||0,a[4]||0,a[5]??1];
  }
  // Compute normals in place. Avoid allocating five temporary vectors
  // per vertex, especially while the user is rotating a detailed ring.
  for(i=0;i<=n;i++)for(j=0;j<=m;j++){
   let a=i*l+j,h=p[a];
   const b=p[a+(i===n?(wrapU?1-n:0):1)*l],c=p[a+(i===0?(wrapU?n-1:0):-1)*l];
   const d=p[a+(j===m?(wrapV?1-m:0):1)],e=p[a+(j===0?(wrapV?m-1:0):-1)];
   const ux=b[0]-c[0],uy=b[1]-c[1],uz=b[2]-c[2];
   const vx=d[0]-e[0],vy=d[1]-e[1],vz=d[2]-e[2];
   const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
   const s=1/(sqrt(x*x+y*y+z*z)||1);
   h[3]=x*s;h[4]=y*s;h[5]=z*s;
  }
  meshes.push({p,n,m,mat});
 }
 function ball(x,y,z,r,ao=1,fine=false){
   mesh(fine?(quick?8:14):(quick?10:24),fine?(quick?5:9):(quick?6:14),(u,q)=>{let a=u*TAU,b=(q-.5)*PI*.9998;return [x+r*cos(a)*cos(b),y+r*sin(a)*cos(b),z+r*sin(b),0,0,ao*(.86+.14*sin(b))]},0,true,false)
 }
 function pipe(f,r,k=26){
  // All vertices on a cross-section share the same frame and radius.
  let p,X,Y,rr;
  mesh(quick?Math.ceil(k*.6):k,quick?8:18,(u,q,i,j)=>{
    if(!j){
     const dir=norm(delta(f(u+.0001),f(u-.0001)));
     p=f(u);X=norm(cross(dir,abs(dir[1])>.999?[1,0,0]:[0,1,0]));Y=cross(X,dir);
     rr=typeof r==='function'?r(u):r
    }
    const a=cos(q*TAU),b=sin(q*TAU);
    return [p[0]+rr*(a*X[0]+b*Y[0]),p[1]+rr*(a*X[1]+b*Y[1]),p[2]+rr*(a*X[2]+b*Y[2])]
  },0,false,true)
 }
 const broad=sculpt&&(c.width>=16||zones?.width.some(w=>w>=16));
 const M=broad?(quick?48:96):sculpt?(quick?28:68):rope?(quick?12:24):paired&&!original?(quick?20:36):(quick?28:52);
 // A freestanding head needs the nominal seat dimensions but none of
 // the ring's swept sections (over 10,000 unused vertices per still).
 const contour=headOnly?null:Array.from({length:M+1},(_,j)=>{
  const b=TAU*j/M;
  if(!sculpt)return point(b);
  // Evenly sample the broad face, including the middle of a flat band.
  const y=sin(b),r=acrossWall(c,y);
  return [y,r[cos(b)>=0?0:1]]
 });
 // The shadow cast by a raised stone follows its seat, including offsets,
 // shoulder accents and all the intermediate steps of the assembly view.
 const mounts=bare||!assembly?[]:gemMounts(c,v,model);
 const stations=headOnly?null:Array.from({length:N+1},(_,i)=>{
  const a=split?stop+i/N*(TAU-2*stop):(i/N-.5)*TAU;
  // Bend the existing shank around its nominal neutral line. Preserve
  // station spacing, both rail sections, tapers and hand-sculpted profiles.
  if(form<1){
   const q=a-(split?PI:0),sign=split?-1:1;
   return {...at(a>PI?a-TAU:a),a,j:split?min(a,TAU-a):abs(a),
    sa:sign*sin(q*form),ca:sign*cos(q*form),
    x:sign*(form?R*sin(q*form)/form:R*q),z:sign*(form?R*(cos(q*form)-1)/form:0)+R*sign}
  }
  return {...at(a>PI?a-TAU:a),a,j:split?min(a,TAU-a):abs(a),sa:sin(a),ca:cos(a)}
 });
 for(let s of headOnly?[]:paired?[-1,1]:[0]){
  mesh(N,M,(u,q,i,k)=>{
    const {a,j,sa,ca}=stations[i],[y,r]=contour[k];
    const dy=lateral(stations[i],y,s);
    const rr=radius(j,stations[i],y,r,s);
    let occluded=0;
    for(const seat of mounts){
     const da=abs(principal(a-seat.angle))*R-seat.span;
     if(da>2)continue;
     const side=abs(dy-seat.centre)-seat.across;
     occluded=max(occluded,smooth(clip((1.9-max(da,side))/2.45)))
    }
    const ao=1-occluded*assembly*(explode?.1:.38)*(.74+.26*r)-.053*max(0,-r);
    if(form<1)return [stations[i].x+(rr-R)*sa,dy,stations[i].z+(rr-R)*ca,a*R,dy,ao];
    return [rr*sa,dy,rr*ca,a*R,dy,ao]
  },1,!split&&form===1);
  if(pick||changes||c.inlay){
   const band=meshes[meshes.length-1];
   band.rail=s;
   // Store the parameter before drift/roll, so a side-facing edge can be
   // edited without assuming the band is circular in the screen plane.
   for(let i=0;i<band.p.length;i++){
    const [y,r]=contour[i%(M+1)];
    band.p[i][9]=y;
    if(!changes)continue;
    const cut=stations[floor(i/(M+1))].cut?.[s>0?1:0];
    let d=0;
    if(cut){
     const wall=heightAt(cut.delta,y)*(1+r)/2;
     const edge=(y<0?cut.left:cut.right)*smooth(clip((abs(y)-.22)/.78));
     d=abs(edge)>abs(wall)?edge:wall
    }
    band.p[i][10]=d
   }
  }
  if(form<1||split){
   // Close the four arm ends. These are visible with the gallery lifted.
   const arm=meshes[meshes.length-1].p;
   for(const i of [0,N]){
    const k=i*(M+1),tip=arm[k],inner=arm[k+M/2];
    const centre=[(tip[0]+inner[0])/2,(tip[1]+inner[1])/2,(tip[2]+inner[2])/2];
    mesh(1,M,(u,q,b,j)=>{
     const e=b?arm[k+j]:centre;
     return [e[0],e[1],e[2],0,0,.74]
    },0,false,true);
   }
  }
 }
 if(form<1)return meshes;
 function bridge(a,span,height,radius,centre=0){
  pipe(q=>[height*sin(a),centre+span*(2*q-1),height*cos(a)],radius,8)
 }
 if(style==='double'){
  for(const a of [-1.77,1.77]){
   const f=at(a);
   bridge(a,f.offset,ri+(f.gauge+f.lift)*.5,min(.43,.36*f.gauge),f.sweep);
  }
 }
 if(bare||assembly===0)return meshes;
 if(paired&&!split){
  const f=at(0);
  // Small stones may fall entirely between the two rails. Seat them on a
  // crossbar with its ends buried in the metal below the crown.
  if(style==='double'||f.gap>halfY*.92||rope){
   const railTop=ri+f.gauge+f.lift+(rope?(T-f.gauge)/2:0);
   bridge(0,f.offset,min(ro-.49,railTop-.04),min(.42,T*.37));
  }
 }
 const settingLift=index=>(explode?1:1-assembly)*(index?2.6:3.8);
 // Sweep two rails through each consecutive run of channel stones.
 // Interpolation happens in shank angle so the centre and accents share
 // uninterrupted walls even when their sizes or shoulder heights differ.
 function channel(run){
  const last=run.length-1;
  const path=run.map(m=>{
   const i=mounts.indexOf(m),size=mountScale(c.gems[i]),lift=settingLift(i);
   return {a:m.angle,b:m.base+lift,t:m.z+lift+min(.25,m.crown*.9),c:m.centre,w:m.across,d:.48*size}
  });
  const end=(m,r,d)=>({...m,a:m.a+d*Math.atan2(r.span+.24,m.t)});
  path.push(end(path[last],run[last],1));path.unshift(end(path[0],run[0],-1));
  const steps=quick?6:12;
  const track=Array.from({length:(path.length-1)*steps+1},(_,i)=>{
   const k=min(path.length-2,floor(i/steps)),p=path[k],r=path[k+1],f=i/steps-k;
   const a=p.a+(r.a-p.a)*f,lerp=key=>p[key]+(r[key]-p[key])*smooth(f);
   const b=lerp('b'),t=lerp('t'),c=lerp('c'),w=lerp('w'),d=lerp('d');
   const l=min(1,(k+f)*4,(path.length-1-k-f)*4);
   return {s:sin(a),u:cos(a),b,t,c,w,d,l:sqrt(l*(2-l))}
  });
  for(const sign of [-1,0,1]){
   // Round the lips over each stone, and close both end faces. The
   // shallow bearing is recessed below the polished side walls.
   const profile=sign?[[.12,0],[.68,0],[.92,.21],[.98,.68],[.98,.82],[.92,.94],[.73,1],[.18,1],[-.09,.97],[-.22,.91],[-.18,.79],[.03,.6],[.12,0]]:
    [[-.9,0],[.9,0],[1,.3],[1,.49],[-1,.49],[-1,.3],[-.9,0]];
   mesh(track.length-1,profile.length-1,(u,q,i,j)=>{
    const {s,u:ca,b,t,c,w,d,l}=track[i],[x,y]=profile[j];
    const z=b+(t-b)*(.44+(y-.44)*l);
    return [s*z,c+(sign?sign*(w+(.37+(x-.37)*l)*d):x*l*(w+d*.29)),ca*z,0,0,sign?.63+.37*y:.54]
   },0,false,true)
  }
 }
 if(mounts.some(m=>m.kind==='channel')){
  let run=[];
  for(const m of [...mounts].sort((a,b)=>a.angle-b.angle)){
   if(m.kind==='channel'){
    const last=run.at(-1);
    if(last&&(m.manual||last.manual)&&(m.angle-last.angle)*m.ro>m.span+last.span+1.5){
     channel(run);run=[]
    }
    run.push(m)
   }
   else if(run.length){channel(run);run=[]}
  }
  if(run.length)channel(run)
 }
 function mount(g,index){
  const {kind}=mounts[index],fork=kind==='splitClaw'||kind==='splitSix';
  const scale=mountScale(g),liquid=liquidHead(kind),inset=kind==='flush'||kind==='channel';
  g=settingStone(g,kind);
  const claw=index&&kind?kind==='claw'||kind==='six':v===1||fork,beads=index?kind==='milgrain':v===3;
  const {degrees,angle,centre,crown,h,supported,support}=mounts[index];
  let {base,z}=mounts[index];
  const x=g.width/2,y=g.length/2,wall=index?.32:.47;
  if(support)bridge(...support);
  // Four stays from the actual cut ends to the basket floor. These stay
  // attached to the shoulders when the centre is rotated or lifted.
  const bridgeSplit=!index&&split&&c.shoulderSpan&&
   (abs(c.shoulderSpan[0]-halfX)>.001||abs(c.shoulderSpan[1]-halfY)>.001);
  const freeSplit=split&&!index&&mounts[index].manual&&abs(angle)>stop;
  if(freeSplit){
   // Keep the original split closed locally. A straight strut to a setting
   // moved around the finger would cut through the bore.
   for(const s of [-1,1])pipe(q=>{
    const a=(2*q-1)*stop,f=at(a),r=radius(a,f,0,0,s);
    return [r*sin(a),lateral(f,0,s),r*cos(a)]
   },min(.36,T*.31),16)
  }else if(fork||bridgeSplit||split&&!index&&mounts[index].manual)for(const a of [-stop,stop])for(const s of [-1,1]){
   const f=at(a),r=radius(a,f,0,0,s),d=base-.27;
   pipe(q=>[r*sin(a)*(1-q)+d*sin(angle)*q,lateral(f,0,s)*(1-q)+centre*q,r*cos(a)*(1-q)+d*cos(angle)*q],
    min(.4,f.breadth*.43,f.gauge*.41),8)
  }
  // All later meshes belong to this local setting. Its support bridges
  // remain in the shank frame and are never rotated with the gemstone.
  const first=meshes.length;
  const basket=claw&&!liquid&&!fork&&!['solitaire','tulip','petal','vintage'].includes(kind);
  const collet=kind==='bezel'||(!kind&&!claw&&(index||v===0));
  // Follow the actual shoulder height: on a raised claw band, the shank
  // top can be over a millimetre higher than the nominal mounting plane.
  const floorHeight=basket?min(z-.32,max(base,mounts[index].top-.04)):base;
  // A narrow joining bar supports deliberately offset settings without
  // altering the band profile or the height of the selected gemstone.
  if(mounts[index].manual&&abs(mounts[index].track)>.4*mounts[index].width){
   const f=at(angle),start=f.sweep+.3*f.width*Math.sign(mounts[index].track);
   const t=degrees*PI/180,dy=start-centre;
   pipe(q=>[-sin(t)*dy*(1-q),cos(t)*dy*(1-q),floorHeight-.12+.08*q],min(.35,.31*f.thickness),10)
  }
  // Displace along the normal of each shoulder. Keep the bridges on the shank.
  const lift=settingLift(index);
  const free=explode?(index?4.8:7.6):clip(1.5*(1-assembly))*(index?4.8:7.6);
  base+=lift;z+=lift;
  const count=polygon(g.shape)?.length||1;
  const side=g.shape==='emerald'?(quick?64:128):Math.ceil((quick?64:96)/count)*count;
  function setting(rows,start=0,arc=TAU){
   const full=arc===TAU,n=full?side:2*Math.ceil(side*arc/(2*TAU)),m=rows.length-1;
   mesh(n,m,(u,q,i,j)=>{
    let [a,b]=outline(g,start+u*arc),[e,d,shade=1,k=1]=rows[j];
    return [(x*k+e*scale)*a,(y*k+e*scale)*b,d,0,0,shade]
   },0,full,false);
   if(!full){
    const {p}=meshes[meshes.length-1];
    for(const k of [0,n*(m+1)])mesh(1,m,(u,q,i,j)=>i?p[k+j].slice(0,3):[0,1,2].map(l=>(p[k][l]+p[k+4][l])/2),0,false,true)
   }
  }
  // The classic basket has a low, radiused foot across the shank.
  const foot=floorHeight+lift;
  const rise=z-foot;
  if(basket){
   const bed=max(ri+lift+.04,foot-.31);
   const rim=min(.16,.17*rise);
   const levels=[[.001,bed],[.39,bed],[.48,bed+.035],[.535,foot-.11],
     [.54,foot],[.525,foot+rim*.62],[.49,foot+rim],[.42,foot+rim],[.001,foot]];
   mesh(side,levels.length-1,(u,q,i,j)=>{
    const [a,b]=outline(g,u*TAU),[k,d]=levels[j];
    return [x*a*k,y*b*k,d,0,0,.77]
   },0,true,false)
  }else if(!inset&&!liquid&&(supported||kind||bridgeSplit)){
   const edge=kind==='solitaire'?.45:claw||collet?.68:.96;
   const levels=[[.001,-.5],[edge*.87,-.5],[edge,-.34],[edge,-.11],[.001,-.11]];
   mesh(side,levels.length-1,(u,q,i,j)=>{
    const [a,b]=outline(g,u*TAU),[scale,d]=levels[j];
    return [x*a*scale,y*b*scale,base+d,0,0,.76]
   },0,true,false)
  }
  // Pooled metal around the stone. Each angular station carries the
  // entire cross-section from the buried foot to a soft rolled edge.
  if(inset){
   if(kind==='flush'){
    const lip=min(.125,crown*.59);
    setting([[-.13,base,.7],[.14,base],[.35,z-.18],[.31,z-.035],[.18,z+.014],[.056,z+lip*.65],
     [-.034,z+lip,.92],[-.086,z+lip*.62,.72],[-.09,z-.08,.58],[-.13,base,.7]])
   }
  }else if(liquid){
   const raw=kind==='raw',reef=kind==='reef',drift=kind==='driftClaw';
   const shift=.29+index*2.1+(reef?2:raw?3.4:0);
   const wide=clip(.42*min(x,y),.52,1.21)*scale;
   const lobes=prongAngles(g,kind);
   const sides=quick?(index?48:72):index?96:160;
   // Variable lip height and run-out produce cradles on the high side
   // of the stone and pools that blend down into each shoulder.
   let row;
   mesh(sides,14,(u,q,i,j)=>{
    if(!j){
     const t=u*TAU,[a,b]=outline(g,t);
     const p=t+shift,swirl=sin(3*p+.65*sin(2*t)),fold=cos(5*t+shift),vein=sin(8*t+shift);
     const pool=.51+.22*swirl+.19*fold+.08*vein;
     let point=0;
     for(const k of lobes)point=max(point,exp((cos(t-k)-1)*(drift?30:15)));
     const high=drift?point:raw?.75*pool+.25*point:reef?.45*pool+.55*point:pool;
     const lip=z+min(crown+.045,.92)*(
      drift?-.34+1.26*point:raw?-.29+.94*high:reef?.035+.8*high:.12+.49*high);
     const amount=drift?.3+.57*point:raw?.45+.65*pool:reef?.55+1.08*high:.55+.76*pool;
     const w=wide*amount,cast=clip(min(x,y)*.29,.09,.46)*min(1.3,scale)*high;
     const dir=t+degrees*PI/180;
     const wing=abs(sin(dir))**4;
     const run=wide*wing*(index?.55:1.35)*(1+.2*fold);
     const floor=base-.07,body=lip-floor;
     const roll=clip(w*.29,.09,.45),wave=.059*vein+.043*cos(11*t-.37)+.023*sin(17*t+shift);
     const line=[
      [-.47,floor,.54],[run*.3,floor,.74],[w*.71+run,floor+body*.16],
      [w*.88+run*.82,floor+body*.24],[w*.96+run*.55,floor+body*.36+wave],
      [w+run*.27,floor+body*.53],[w*.98+run*.1,floor+body*.7+wave*.82],
      [w*.91,lip-roll],[w*.72,lip-.29*roll],[w*.47-cast*.19,lip+wave*.46],
      [w*.25-cast*.53,lip+roll*.08],[-cast,lip-roll*.31],
      [-cast-.048,lip-roll*.81,.82],[-.14,lip-.48*body,.58],[-.47,floor,.54]
     ];
     row=line.map(([d,l,ao=1],k)=>{
      const ripple=k===0||k===14?0:.054*sin(6*p+.61*k)+.023*sin(13*p-.53*k)+.024*sin(18*p+.39*k);
      const radius=d+min(1,w)*ripple;
      return [(x+radius)*a,(y+radius)*b,l,0,0,ao]
     })
    }
    return row[j]
   });
  }else if(kind==='half'||kind==='eastWest'){
   // A continuous low bearing with two end caps enclosing the tips.
   const neck=base+min(.39,(z-base)*.42);
   setting([[-.3,base-.24],[0,base-.18],[.19,neck-.1],[.13,neck],[-.12,neck],[-.3,base-.24]]);
   const cap=(a,r)=>setting([[.03,neck-.09],[wall,z-.2],[wall,z+.1],[.39,z+.22],[.25,z+.27],
    [0,z+.24],[-.09,z+.12],[-.09,neck-.09],[.03,neck-.09]],a-r,2*r);
   const axes=kind==='half'?[0,PI]:[PI/2,-PI/2],arc=kind==='half'?.86:.74;
   for(const a of axes)cap(a,arc);
   for(const a of guardAngles(g))if(axes.every(k=>abs(principal(k-a))>arc-.06))cap(a,.32)
  }else if(!claw){
   if(kind==='step')setting([[.08,base-.12],[.75,z-.66],[.86,z-.49],[.86,z-.23],[.77,z-.12],
    [.58,z-.12],[.48,z-.19,.64],[.28,z-.33],[.08,base-.12]]);
   if(collet){
    // Taper the collet into the shoulder and ease its bottom edge. A
    // narrow bright cut separates the rolled lip from the tapered wall.
    const b=base-.19,h=z-b,w=min(wall,.34*min(x,y)/scale);
    const lip=min(.24,.47*crown,.57*w*scale);
    const neck=z-min(.41,.32*h);
    setting([[0,b,.49,.26],[0,b,.66,.64],[.15*w,b+.035,.82,.71],
      [.2*w,b+.09,.94,.75],[.34*w,b+.15,1,.79],[.73*w,neck-.09,1,.99],
      [.76*w,neck-.03],[.68*w,neck,.71],[.72*w,neck+.03],
      [.86*w,neck+.07],[.9*w,z-.09],[.9*w,z+.12*lip],
      [.84*w,z+.54*lip],[.72*w,z+.81*lip],[.59*w,z+.96*lip],[.45*w,z+lip],
      [.14*w,z+.92*lip],[0,z+.78*lip],[-.14*w,z+.53*lip,.85],
      [-.18*w,z-.06,.65],[0,b+.14,.54,.48],[0,b,.49,.26]])
   }else setting([[-.30,base-.24,.45],[.00,base-.18,.62],[wall-.12,z-.66,.95],[wall,z-.28],[wall,z+.10],[wall*.91,z+.20],[wall*.66,z+.26],[wall*.26,z+.27],[0,z+.22],[-.07,z+.13,.86],[-.09,z-.08,.66],[-.25,base,.45]]);
  }else if(basket){
    // A single rounded bearing under the girdle leaves a clear gallery
    // window. Keep its depth proportional to the available pavilion.
    const rail=min(.43*scale,rise*.36);
    const w=min(.19,.22*min(x,y)/scale);
    const d=z-min(.12,rise*.16);
    setting([[-w,d-rail,.68,.94],[.35*w,d-rail,.75,.94],
      [.78*w,d-.86*rail,.97,.94],[.86*w,d-.68*rail,1,.94],
      [.86*w,d-.3*rail,1,.94],[.7*w,d-.12*rail,1,.94],
      [.37*w,d,1,.94],[-w,d,.69,.94],[-w,d-rail,.68,.94]])
  }else{
    for(let f of [.33,.9]){
      let e=(f-1)*(kind?min(x,y):x)*.61,d=base+f*(z-base)-.34;
      setting([[e-.15,d-.14,.7],[e+.06,d-.14,.8],[e+.16,d-.04],[e+.16,d+.09],[e+.08,d+.15],[e-.13,d+.15],[e-.15,d-.14]])
    }
  }
  if(kind==='ropeRim'){
   // Wind opposed strands around the actual girdle rather than a circle.
   const turns=clip(Math.round((x+y+1)*2.8),9,36);
   for(const phase of [0,PI])mesh(turns*(quick?6:12),quick?6:12,(u,q)=>{
    const t=u*TAU,p=t*turns+phase,[a,b]=outline(g,t);
    const d=.62+.15*cos(p)+.164*cos(q*TAU);
    return [(x+scale*d)*a,(y+scale*d)*b,z-.02+scale*(.15*sin(p)+.164*sin(q*TAU))]
   })
  }
  if(kind==='scallop'||kind==='sunburst'){
   const rays=kind==='sunburst',n=2*clip(Math.round((x+y+1)*(rays?1.6:1.1)),5,22);
   // The rolled flange follows each lobe or tapers to a narrow raised ray.
   mesh(n*(quick?6:12),8,(u,q,i,j)=>{
    const t=u*TAU,[a,b]=outline(g,t),p=n*t,f=(cos(p)+1)*.5;
    const h=rays?f*f*(.71+.32*cos(p/2)):sqrt(f)*.48;
    const d=(rays?.65:.55)+h;
    const e=[.24,d-.18,d-.07,d,d-.07,d-.16,.43,.28,.24][j];
    const l=[-.46,-.41,-.32,-.21,.02,.09,.14,.08,-.46][j]+.125*f;
    return [(x+e*scale)*a,(y+e*scale)*b,z+l,0,0,.74+.26*f]
   })
  }
  let rows=[[.001,z-h],[.62,z-h*.38],[1,z-min(.15,h*.28)],[1,z],[.82,z+crown*.6],[.56,z+crown],[0,z+crown]];
  // A triangular prism ends along a line, never a flat brilliant table.
  // The crystal has sloped terminations above both pointed ends.
  if(ridged(g)){
   const end=g.shape==='crystal'?.56:.94;
   rows.splice(4,3,[.46,z+crown*.54,1-.54*(1-end)],[0,z+crown,end])
  }
  if(g.dome)rows=[[.001,z-h],[1,z-h],[1,z],...Array.from({length:12},(_,k)=>{
    const q=(k+1)*PI/24;return [k===11?0:cos(q),z+crown*sin(q)]
  })];
  mesh(side,rows.length-1,(u,q,i,j)=>{
    let [a,b]=outline(g,u*TAU),[scale,level]=rows[j];
    if(g.rough&&j>2&&j<6){
     const t=u*TAU;
     level-=crown*(.105+.068*sin(4*t+.3*j)+.037*cos(11*t))
    }
    const sy=rows[j][2]??scale;
    return [x*a*scale,y*b*sy,level+free,.5+.5*a*scale,.5-.5*b*sy,j<2?.34:j===2?.6:1];
  },{gem:g,angle,turn:degrees*PI/180,pitch:mounts[index].pitch},true,false);
  if(claw&&!liquid){
    const twin=kind==='twin',petal=kind==='petal',prongs=prongAngles(g,kind);
    const size=scale*(index?clip(.123*x,.135,.34):kind?clawSize(g):clip(.135*x,.26,.43));
    if(petal)for(const t of prongs)pipe(q=>{
     const [a,b]=outline(g,t+q*TAU/6),s=sin(q*PI);
     const k=.795+.205*s,e=(c.gems.length>1?.35:.64)*s;
     return [(x*k+e)*a,(y*k+e)*b,base+.14+(z-base)*(.5+.46*s)]
    },size*.61,20);
    for(let t of prongs){
      const [a,b]=outline(g,t),rad=twin&&!pointGuard(g,t)?size*.68:size;
      const tipLift=index?clip(.14*x,.18,.43):.50;
      const tip=pointGuard(g,t);
      const arm=(q)=>{
        let k= .47+.66*q-.16*pow(q,8);
        return [x*a*k,y*b*k,base-.18+(z-base+.18+tipLift)*q]
      };
      if(kind==='solitaire'&&!tip){
       // A high, open cathedral with a tapering gallery and inward
       // sweeping claw tips. Each shoulder rises into a pair of posts.
       const stem=q=>{
        const e=.21+.84*sin(q*1.63)-.125*pow(q,9);
        return [x*a*e,y*b*e,base-.29+(z-base+.72)*q]
       };
       pipe(stem,q=>rad*(.8+.2*sin(q*PI)));
       ball(...stem(1),rad*.78);
       const turn=degrees*PI/180,sign=Math.sign(a*cos(turn)+b*sin(turn));
       const shoulder=sign*Math.atan2(halfX+1.65,ro),station=at(angle+shoulder);
       const seat=radius(angle+shoulder,station,0,.48,1),l=seat*sin(shoulder),r=station.sweep-centre;
       const root=[l*cos(turn)-r*sin(turn),r*cos(turn)+l*sin(turn),seat*cos(shoulder)+lift];
       const target=stem(.67);
       pipe(q=>{
        const pt=root.map((l,i)=>l+(target[i]-l)*q);
        pt[2]-=.4*sin(PI*q);return pt
       },q=>rad*(.78+.42*(1-q)),16)
      }else if(kind==='tulip'&&!tip){
       // A pair of sweeping ribs joins each claw and rises from the seat.
       for(const step of [-1,1])pipe(q=>{
        const s=sin(PI*q),[l,r]=outline(g,t+step*(1-q)*.83);
        const d=.69+.31*q+.29*s-.04*pow(q,8);
        return [l*(x*d+.22*s),r*(y*d+.22*s),base-.2+(z-base+.2+tipLift)*q]
       },q=>rad*(.55+.32*q),22);
       ball(...arm(1),rad*.95)
      }else if(kind==='vintage'&&!tip){
       // A broad leaf with a convex midrib curls across the girdle.
       pipe(arm,q=>rad*(.74+.22*q));
       const u=x*a,l=y*b,r=hypot(u,l)||1;
       mesh(quick?12:24,quick?8:16,(q,s)=>{
        const d=(q-.55)*3.25*rad,e=sin(PI*q)*rad;
        const w=1.38*e*signed(sin(s*TAU),.74);
        return [u+(u*d+l*w)/r,l+(l*d-u*w)/r,z+.49-d*.32+e*signed(cos(s*TAU),1.6)]
       },0,false,true)
      }else if(basket&&!tip){
       // Forge the post and claw as one sweep. The oval cross-section
       // bends into the crown, then tapers to a polished rounded point.
       // Avoid spherical caps and exposed pipe ends on the front posts.
       const u=x*a,v=y*b,r=hypot(u,v)||1,dx=u/r,dy=v/r;
       const w=min(rad,.33*r,.45*rise),cap=min(.56*crown,1.06*w);
       const profile=[
        [.41*r,foot-.14,.83,.94,0],[.45*r,foot,.92,1,0],
        [.55*r,foot+.18*rise,.86,.9,0],[.74*r+.18*w,foot+.46*rise,.82,.84,0],
        [.92*r+.22*w,foot+.75*rise,.79,.84,0],
        [r+.24*w,z-.38*w,.78,.88,0],[r+.24*w,z-.06*w,.77,.9,.13],
        [r+.15*w,z+cap*.43,.72,.87,.51],[r-.14*w,z+cap*.78,.63,.79,.98],
        [r-.46*w,z+cap*.95,.52,.67,1.26],[r-.8*w,z+cap,.4,.48,1.48],
        [r-.98*w,z+cap,.26,.31,1.57],[r-1.07*w,z+cap,.12,.16,1.57],
        [r-1.1*w,z+cap,.001,.001,1.57]
       ];
       mesh(profile.length-1,quick?10:18,(q,s,i)=>{
        const [distance,height,depth,width,bend]=profile[i];
        const dr=depth*w*cos(TAU*s),lane=width*w*sin(TAU*s);
        const reach=distance+dr*cos(bend);
        return [dx*reach-dy*lane,dy*reach+dx*lane,height+dr*sin(bend)]
       },0,false,true)
      }else if(tip){
       // A protective V over the point, with separate wings along the flanks.
       const joint=kind?1-.37/(z-base+.68):.84;
       const post=basket?q=>{
        const k=.43+.57*q+.035*sin(PI*q);
        return [x*a*k,y*b*k,foot-.11+(rise+.11+tipLift*.28)*q]
       }:q=>arm(q*joint);
       const root=post(1),span=min(x*.55,rad*2.4);
       pipe(post,q=>rad*(.73+(basket?.26:.32)*q));
       for(let side of [-1,1]){
        const [l,r]=outline(g,t+side*.14);
        const dx=(l-a)*x,dy=(r-b)*y,d=span/max(.0001,hypot(dx,dy));
        const wing=q=>[root[0]+dx*d*q,root[1]+dy*d*q,root[2]+q*(z+.72*tipLift-root[2])];
        pipe(wing,rad*.78,12);ball(...wing(1),rad*.78)
       }
      }else{
       const small=!!index&&c.gems.length>3;
       pipe(arm,q=>rad*(.73+.33*q),small?12:26);ball(...arm(1),rad*1.05,1,small)
      }
    }
  }
  if(beads&&kind!=='sunburst'){
    const fine=kind==='milgrain',offset=fine?.54:.88;
    let edge=(t,k)=>{let [a,b]=outline(g,t);return [(x+k*scale)*a,(y+k*scale)*b]};
    setting(fine?[[.32,z-.24],[.61,z-.18],[.7,z-.12],[.7,z+.09],[.61,z+.15],[.29,z+.15,.68]]:
     [[.23,z-.66,.65],[1.13,z-.65,.78],[1.22,z-.56],[1.22,z-.45],[1.08,z-.31,.7],[.3,z-.3,.57]]);
    let path=[],sum=0,prev=edge(0,offset);
    for(let i=0;i<=256;i++){let p=edge(i/256*TAU,offset);sum+=hypot(p[0]-prev[0],p[1]-prev[1]);path.push([sum,...p]);prev=p}
    // Limit mesh growth for traced outlines with many sharp notches.
    const count=fine?min(index?84:256,Math.round(sum/(.36*scale))):Math.round(sum/(.96*scale));
    const bead=fine?min(.184*scale,sum/count*.495):sum/count*.495;
    let k=0;
    for(let i=0;i<count;i++){
      const target=i*sum/count;
      while(path[k][0]<target)k++;
      let [d,a,b]=path[k];
      if(fine&&k){
       const [last,l,r]=path[k-1],q=(d-target)/(d-last);
       a+=(l-a)*q;b+=(r-b)*q
      }
      ball(a,b,z+(fine?.15:-.14),bead,.99,fine)
    }
  }
  const pitch=mounts[index].pitch;
  if(pitch){
   const cp=cos(pitch),sp=sin(pitch);
   for(let i=first;i<meshes.length;i++)for(const p of meshes[i].p){
    // Ease into the lean above the seat so that the gallery stays joined.
    const w=clip((p[2]-base)/max(.01,z-base));
    const x=p[1],d=p[2]-z;
    p[1]+=w*(x*(cp-1)-d*sp);p[2]+=w*(x*sp+d*(cp-1));
    const n=p[4],m=p[5];
    p[4]=n*cp-m*sp;p[5]=n*sp+m*cp
   }
  }
  if(degrees||index||angle||centre){
   // Turn the complete assembly around its face normal before tilting it
   // onto its shoulder. The faceted table retains its original UVs.
   const ca=cos(angle),sa=sin(angle),r=degrees*PI/180;
   const u=degrees===90?0:cos(r),w=degrees===90?1:sin(r);
   for(let i=first;i<meshes.length;i++)for(const p of meshes[i].p){
    for(let k=0;k<=3;k+=3){
     const a=p[k]*u+p[k+1]*w,b=p[k+1]*u-p[k]*w,d=p[k+2];
     p[k]=a*ca+d*sa;p[k+1]=b+(k?0:centre);p[k+2]=d*ca-a*sa;
    }
   }
  }
  for(let i=first;i<meshes.length;i++)meshes[i].seat=index
 }
 c.gems.forEach(mount);
 return meshes
}
// The same rectangular diffusers, flags and strip lights as the turntable
// render. Each row is a camera-relative unit direction, horizontal tangent,
// two angular half extents, distance in mm and linear emitted radiance.
// Project them once into the shared environment map, never per frame.
const boxes=[
  [0.38883, -0.43068, -0.81445, 0.90561, 0.34118, 0.25194, 1.71053, 1.57895, 38.0, 1.38],
  [0.42075, -0.64804, -0.63483, -0.8893, -0.43286, -0.14755, 0.98315, 0.09363, 42.72, 6],
  [0.25456, 0.03787, -0.96632, 0.88752, 0.3877, 0.249, 0.86969, 0.07052, 42.544, 12],
  [0.91101, -0.23074, 0.34178, -0.34722, -0.87633, 0.33389, 0.09857, 0.56954, 45.651, 6],
  [-0.90399, 0.12458, 0.40899, 0.05884, 0.98375, -0.1696, 0.37999, 0.55369, 46.054, 4.7],
  [0.4776, 0.30641, 0.82341, 0.14644, -0.95187, 0.26927, 0.12763, 0.59561, 47.011, 5.8],
  [-0.20148, 0.85615, 0.47582, 0.42556, -0.36102, 0.8298, 0.29211, 0.21908, 47.927, 3.3],
  [-0.18957, 0.85701, -0.47916, 0.86321, 0.37803, 0.33462, 1.18257, 0.32849, 38.053, 0.048],
  [-0.31207, 0.93831, -0.14892, 0.87241, 0.34509, 0.34614, 0.85087, 0.10636, 47.011, 6],
  [0.22943, -0.8937, 0.38558, -0.95087, -0.2904, -0.10731, 1.20053, 0.16007, 37.483, 0.039],
  [0.09462, -0.57459, 0.81296, -0.91351, -0.37467, -0.15849, 0.90922, 0.28339, 42.344, 2.9],
  [-0.90561, -0.34118, -0.25194, -0.20734, 0.87435, -0.43877, 0.17568, 0.56757, 37.0, 0.055],
  [0.90561, 0.34118, 0.25194, 0.2147, -0.88108, 0.42143, 0.29167, 0.97222, 36.0, 0.061],
  [-0.38883, 0.43068, 0.81445, -0.50944, -0.83708, 0.19943, 0.10784, 0.47059, 51.0, 0.041],
  [-0.52647, -0.03654, 0.84941, -0.73656, -0.47938, -0.47715, 0.08257, 0.7982, 36.332, 0.018],
  [-0.07121, 0.51859, 0.85205, 0.83967, -0.42992, 0.33184, 0.04543, 0.57244, 55.027, 7],
  [-0.45059, -0.68402, 0.57366, -0.8923, 0.32517, -0.31315, 0.09938, 0.1118, 40.249, 12],
  [0.23795, 0.88176, 0.40729, 0.44121, -0.4717, 0.76344, 0.09671, 0.10638, 51.701, 18],
  [-0.16783, -0.25726, 0.95166, -0.97827, 0.16268, -0.12854, 0.70674, 0.06839, 43.863, 8],
  [-0.8818, 0.10839, 0.459, -0.00346, 0.97172, -0.2361, 0.08808, 0.83679, 34.059, 10],
].map(b=>{
 const [x,y,z,u,v,w]=b;
 b.push(y*w-z*v,z*u-x*w,x*v-y*u);
 return b
});
function tent(x,y,z,soft){
 const blur=.028+.35*soft;
 // A neutral sweep with the falloff of the key light across the floor.
 // Flat fills between panels turn a broad convex band into a cartoon.
 const horizon=y-.16*x+.06*z;
 let value=.56+.077*x+.052*z+.19*horizon*horizon-.16/(1+88*(horizon+.14)**2),near=Infinity;
 for(let i=0;i<boxes.length;i++){
  const b=boxes[i];
  const dot=x*b[0]+y*b[1]+z*b[2];
  if(dot<.31||dot*near<b[8])continue;
  const u=b[6]*dot-abs(x*b[3]+y*b[4]+z*b[5]);
  if(u<-blur)continue;
  const v=b[7]*dot-abs(x*b[10]+y*b[11]+z*b[12]);
  if(v<-blur)continue;
  // Feather the actual diffuser towards the hem, keeping a crisp edge
  // between it and the adjacent flag. The broad under-card is warm.
  const diffuse=b[9]>.3;
  const glow=.10*x+.08*z-.10*y;
  const extent=max(0,1-min(u/b[6],v/b[7])/dot);
  const light=diffuse?1.10*sqrt(b[9]/(b[9]+.69))+.30*glow-.092*extent*extent:
    .035+.79*sqrt(b[9]/(b[9]+.69))+.35*glow+.075*extent;
  const a=smooth(.5+.5*min(1,min(u,v)/blur));
  value+=a*(light-value);
  if(a>.5)near=b[8]/dot
 }
 return value
}
// The daylight surround has an open sky, a shaded horizon and a warm
// terrace. The indoor palm side reflects a tall divided window, a wall
// and two recessed lights. Filter their contours with the metal finish.
function surroundings(x,y,z,soft,rig){
 const width=.021+soft*.27;
 const edge=(a,s=width)=>.5+.5*a/sqrt(a*a+s*s);
 const spot=(d,r)=>r/(r+1-min(1,d));
 const h=y+.032*x-.08*z;
 const shadow=edge(h+.19,.055)*edge(.095-h,.076);
 const glint=1-soft*.78;
 if(rig==='sunlight'){
  const sky=.90-.22*y+.13*edge(-x-.14,.36);
  const ground=.79+.085*edge(-z-.05,.22)-.19*edge(h+.69,.12)+.05*x;
  let value=ground+(sky-ground)*edge(h);
  value-=shadow*(.62+.16*x);
  value-=.48*edge(x-.27)*edge(.59-x)*edge(h+.47,.33)*edge(.46-h,.15);
  value-=.28*edge(-.85-x,.13)*edge(h+.34)*edge(.17-h,.07);
  value+=glint*(.37*edge(-h-.21)*edge(h+.255)+.3*edge(x-.64)*edge(.75-x));
  const sun=-.52*x+.78*y+.347*z;
  value+=glint*(.23*spot(sun,.085)+1.8*spot(sun,.0017+soft*.016));
  return value
 }
 const u=x-.08*y+.14*z,v=h+.04*x;
 const reveal=edge(-u-.18)*edge(u+.88)*edge(v+.56)*edge(.75-v);
 const crossbar=edge(abs(v-.19)-.048)*edge(abs(u+.53)-.036);
 let value=.25+.26*edge(-x+.12,.49)+.13*edge(y-.33,.26)+.065*z;
 value+=reveal*(.24+.56*crossbar);
 value+=.41*edge(-v-.41,.09)-.18*edge(-v-.85,.10);
 value-=.19*shadow*edge(u+.15);
 value+=.47*edge(u-.66)*edge(.91-u)*edge(v+.38);
 value+=glint*(.44*edge(v+.39)*edge(-v-.34)*edge(.65-u)+.17*edge(u-.08)*edge(.12-u));
 value+=glint*(1.94*spot(.423*x+.808*y+.41*z,.009+soft*.035)+1.76*spot(.25*x+.727*y-.64*z,.006+soft*.024));
 return value
}
function studio(x,y,z,soft,rig){
 // A seamless diffusion tent. The horizon sweeps away from the camera,
 // with a graduated key on the left, a narrow rim and an off-axis flag.
 const blur=.021+soft*.27;
 function edge(d,s=blur){return .5+.5*d/sqrt(d*d+s*s)}
 // Folded neutral sweep, large diffusers and dark studio flags.
 // Use a broad shoulder on the back wall, keeping the front crisp.
 const h=y+.128*x-.081*z,a=x+.135*y+.26*z;
 const floor=.81-.21*edge(h+.41,.27)-.065*x;
 const wall=.29+.33*edge(-x+.12,.46)+.11*z;
 let val=floor+(wall-floor)*edge(h+.27,.15);
 val+=.49*edge(h-.44,.21)-.23*edge(h-.94,.09);
 val-=.49*edge(h+.19)*edge(.16-h,.145)*edge(a+.63,.11);
 val+=.75*edge(a+.72)*edge(-.28-a,.21)*edge(h+.45);
 val-=.5*edge(a-.42,.1)*edge(.735-a)*edge(h+.49)*edge(.62-h);
 val+=.72*edge(a-.758)*edge(.95-a,.12)*edge(h+.32);
 val+=.43*edge(h-.28)*edge(.37-h,.075)*edge(.57-a,.19);
 val-=.33*edge(-z-.12)*edge(.1-x,.19)*edge(h+.31)*edge(.26-h,.14);
 val+=.58*edge(-z-.14)*edge(.23-x)*edge(x-.1,.065);
 val+=.34*edge(-h-.57,.11);
 val-=.46*edge(-h-.79,.08);
 val+=.64*edge(.94+h)*edge(-h-.88,.065)*edge(x-.05,.16);
 val+=.54*edge(.38-x)*edge(x-.02,.11)*edge(.84-h)*edge(h-.49,.12);
 val-=.18*edge(-.07-a)*edge(a+.17,.09)*edge(.65-y);
 val+=.27*edge(.95-z,.075)*edge(z-.78,.13)*edge(h-.08);
 val-=.34*edge(h-.77,.045)*edge(.91-h,.05);
 val+=.39*edge(-h-.345)*edge(h+.42,.05)*edge(.3+x,.18);
 val-=.38*edge(.14-z,.21)*edge(-.12-y,.09)*edge(y+.58,.18);
 // Long strip boxes give the shape a readable travelling catchlight.
 // The lit seams on the sweep are progressively diffused for matte metal.
 const key=a+.072*h,strip=h-.095*x,detail=1-soft*.83;
 val+=detail*(
    .59*edge(key+.744)*edge(-.684-key)*edge(y+.62)
   -.44*edge(key+.807)*edge(-.747-key)*edge(y+.65,.19)
   +.81*edge(strip+.305)*edge(-.255-strip)*edge(z+.23,.16)*edge(.73-a,.08)
   -.53*edge(strip+.254)*edge(-.19-strip)*edge(a-.06,.23)
   +.86*edge(strip-.595)*edge(.67-strip)*edge(-.18-a,.2)
   +.7*edge(a-.303)*edge(.354-a)*edge(.14-h,.19)*edge(h+.63,.09)
   -.37*edge(a-.33)*edge(.38-a)*edge(-.4-h,.12)
   +.29*edge(.43-x,.23)*edge(-.5-h,.16)*edge(h+.72)
   -.51*edge(-.04+x,.045)*edge(.175-x)*edge(h+.585)*edge(-.48-h)
  );
 // A soft white shoulder retains hue in the broad cards and lets the
 // hottest strip lights desaturate without clipping whole faces to white.
 val=val>.845?1.12-.075625/(val-.57):val<.2?.074+.015876/(.326-val):val;
 const box=tent(x,y,z,soft);
 const fill=val+(.855-.51*soft)*(box-val);
 // Rim diffusers give rounded rails and bezel lips a fine specular
 // return. Vary the beam width with roughness before caching the map.
 const specLine=h-.34*x+.055*z;
 const w=.026+soft*.17;
 const accent=(.64/(1+((specLine+.29)/w)**2)*edge(z-.42,.12) +
   .43/(1+((a-.29)/w)**2)*edge(.63-y,.25)*edge(.57+y,.12)+
   .55/(1+((specLine-.49)/w)**2)*edge(-.2-z,.15) -
   .24/(1+((specLine-.55)/(w*1.75))**2)*edge(-.1-z,.18))*(1-soft)**2;
 const boxes=clip(fill+accent,.045,1.1199);
 if(rig==='softbox')return boxes;
 const blend=rig==='sunlight'?.68:.69;
 const room=surroundings(x,y,z,soft,rig);
 return clip(boxes+blend*(room-boxes),.035,1.1199)
}
// The lighting changes with the surface finish, not with the camera.
// Cache an octahedral map of the sphere. Interpolate across neighbouring
// texels so moving polished highlights stay smooth on small phone screens.
const lighting=new Map(),L=192;
function lightMap(soft,rig='softbox'){
 const key=rig+':'+soft;
 if(lighting.has(key))return lighting.get(key);
 const table=new Float32Array((L+1)*(L+1));
 for(let j=0,k=0;j<=L;j++)for(let i=0;i<=L;i++,k++){
  let x=2*i/L-1,y=2*j/L-1,z=1-abs(x)-abs(y);
  if(z<0){x+=x<0?-z:z;y+=y<0?-z:z}
  let s=1/sqrt(x*x+y*y+z*z);
  table[k]=studio(x*s,y*s,z*s,soft,rig)
 }
 lighting.set(key,table);
 return table
}
function reflect(map,x,y,z){
 const k=(L*.5-.001)/(abs(x)+abs(y)+abs(z));
 if(z<0){
  x=(x<0?-1:1)*(abs(x)-z);
  y=(y<0?-1:1)*(abs(y)-z)
 }
 const u=x*k+L*.5,v=y*k+L*.5,i=floor(u),j=floor(v);
 const q=i+(L+1)*j,fx=u-i,fy=v-j;
 const a=map[q]+(map[q+1]-map[q])*fx;
 return a+(map[q+L+1]+(map[q+L+2]-map[q+L+1])*fx-a)*fy
}
// Hammer marks repeat at fixed positions in metal coordinates. Cache the
// offsets for each column so neighbouring pixels share the same centres.
const marks=[];
function hammerColumn(i){
 const column=new Float64Array(256);
 for(let j=-64;j<64;j++){
  column[128+j*2]=.415*sin(i*18.31+j*4.45+13*sin(i*4.73-j*21.2));
  column[129+j*2]=.415*cos(i*10.3-j*42.7+13*cos(j*4.73+i*21.2))
 }
 return column
}
const colors={silver:[1,.995,.986],white:[1,.975,.923],yellow:[1,.842,.61],rose:[1,.763,.70],red:[1,.62,.545]};
window.ringPanels=lightMap;
// A view can carry its own light for exports and the offscreen renderer.
// Rotate the sampled environment, keeping its prefiltered textures cached.
window.ringLights=[
 {mode:'softbox',name:'Studio',angle:-.062},
 {mode:'sunlight',name:'Sunlight',angle:-.28},
 {mode:'indoor',name:'Indoor',angle:.40}
];
window.ringLight={mode:'softbox',angle:-.062};
const lights={
 softbox:{rig:'softbox',tint:[1.017,.997,.989],contrast:1.21,exposure:.044,shadow:.91,radius:43,key:[-.528,.84,.12],bias:.011},
 sunlight:{rig:'sunlight',tint:[1.015,1.014,1.035],contrast:1.115,exposure:.039,shadow:1.11,radius:560,key:[-.52,.78,.347],bias:.034},
 indoor:{rig:'indoor',tint:[1.061,.979,.89],contrast:1.094,exposure:.018,shadow:1.02,radius:105,key:[.423,.808,.41],bias:.024}
};
// Older jewellery views also use these lighting profiles.
lights.boutique=lights.softbox;
lights.daylight=lights.sunlight;
lights.evening=lights.indoor;
window.ringLightProfile=function(light=window.ringLight){
 const angle=Number.isFinite(light.angle)?light.angle:0;
 const profile=Object.hasOwn(lights,light.mode)?lights[light.mode]:lights.softbox;
 return {...profile,angle,cs:cos(angle),sn:sin(angle)}
};
// The drop shadow is registered to the projected silhouette, including
// cropped high-resolution views. A side key light pushes it off axis.
// A one-millimetre lower envelope is small enough to rebuild for every
// pose. Measure it before fitting so zooming keeps the same contact area.
window.ringFloor=()=>new Float32Array(65).fill(Infinity);
window.ringShadow=function(ctx,profile,center,foot,bw,scale,contact=center,floor,dx,dy){
 const sun=profile.rig==='sunlight',indoor=profile.rig==='indoor';
 const drift=bw*(sun?.102*profile.cs+.035*profile.sn:indoor?-.047*profile.cs+.035*profile.sn:.033*profile.cs+.065*profile.sn);
 ctx.save();ctx.globalCompositeOperation='destination-over';
 function shadow(x,y,rx,ry,alpha){
  ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,'rgba(41,32,26,'+alpha+')');
  g.addColorStop(.46,'rgba(53,43,37,'+alpha*.45+')');
  g.addColorStop(1,'rgba(41,32,26,0)');
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 shadow(center+drift*1.65,foot-scale*.92,bw*.57,scale*2.45,.085*profile.shadow);
 if(sun)shadow(center+drift*1.42,foot-scale*.15,bw*.49,scale*.89,.17);
 shadow((center+contact)*.5+drift,foot-scale*.05,bw*.43,scale*1.15,.17*profile.shadow);
 // Project the low points of a bent band onto the surface. The shadow
 // spreads and softens with separation, including a second contact on
 // a sculpted ring. The broad bounce remains independent of this pass.
 if(floor){
  for(let i=0;i<floor.length;i++){
   const gap=floor[i]-(foot-dy)/scale;
   if(gap>=2.5)continue;
   const x=dx+scale*(i-32)+gap*.24*drift;
   const alpha=.31*profile.shadow*(1-gap*.4)/(1+gap*2.8);
   shadow(x,foot+scale*(gap*.024-.018),scale*(1.52+gap*.74),scale*(.16+gap*.52),alpha)
  }
 }
 shadow(contact,foot+scale*.025,bw*.225,scale*.55,.25*profile.shadow);
 // Narrow contact umbra inside the broad penumbra. Its height is
 // measured in the same world units as the jewellery.
 shadow(contact,foot-scale*.032,min(bw*.125,scale*2.65),scale*.20,(floor?.15:.32)*profile.shadow);
 ctx.restore()
};
window.ringTint=c=>{
 const rgb=colors[c.metal].slice();
 if(c.metal==='yellow'||c.metal==='rose'||c.metal==='red'){
  const tint=c.karat===18?-.055:c.karat===9?.09:c.karat===22?-.09:c.karat===10?.068:0;
  rgb[1]+=tint*.52;rgb[2]+=tint
 }
 return rgb
};
// Inlay follows each rail in its own swept coordinates. The normalized
// distance to the trim edge is evaluated continuously across triangles.
// No channel depth or extra alloy mass is inferred from this visual layer.
window.ringTrim=function(c){
 const x=c.inlay;
 if(!x||!Object.hasOwn(colors,x.metal)||x.metal===c.metal||!Number.isFinite(x.width))return null;
 const kind=['stripe','twin','edge','wave'].indexOf(x.pattern);
 if(kind<0)return null;
 const width=clip(x.width,.1,.65);
 const radius=c.diameter/2+window.bandGauge(c,0).thickness*.5;
 return {kind,width,freq:3/radius,tint:window.ringTint({metal:x.metal,karat:c.karat}),
  cool:x.metal==='silver'||x.metal==='white'}
};
function trimDistance(trim,u,s){
 const {width,kind,freq}=trim;
 if(kind===1)return abs(abs(s)-.54)-width*.45;
 if(kind===2)return abs(s-(.91-width*.57))-width*.57;
 if(kind===3)return abs(s-(.84-width)*sin(u*freq))-width;
 return abs(s)-width
}
// Each ring in a stack keeps its alloy, finish, inlay and engraving.
// Reserve three material IDs per ring regardless of bead or claw count.
function alloy(c,mats,rig){
 const [rr,gg,bb]=window.ringTint(c),silver=c.metal==='silver'||c.metal==='white',brush=c.finish==='brushed',hammer=c.finish==='hammered',satin=c.finish==='satin';
 const engraving=c.engraving&&window.engravingMask?.(c);
 const arc=engraving?PI*(c.diameter+window.bandGauge(c,0).thickness):0,palm=!c.bare&&!!c.gems?.length;
 const pixelSize=engraving?min(c.width*.89/engraving.h,arc*.34/engraving.span):1;
 const shank=lightMap(hammer?.26:brush?.64:satin?.97:0,rig),trim=window.ringTrim(c);
 const metal={rr,gg,bb,silver,brush,hammer,satin,engraving,arc,palm,pixelSize,shank,trim,width:c.width};
 return {trim,setting:mats.push({metal,band:false}),band:mats.push({metal,band:true,exterior:true}),
  bore:engraving||trim?mats.push({metal,band:true,exterior:false}):0}
}
// Sample two concentric rings in millimetres. Each tap is compared with
// the local tangent plane, so a steep but smooth face cannot shadow itself.
// Elevate the weight of samples that interrupt the main diffuser.
function contactTaps(w,scale,profile){
 const probes=[];
 for(let ring=0;ring<2;ring++){
  const r=max(1,(ring?.82:.26)*scale);
  for(let j=0;j<8;j++){
   const a=(j+.5*ring)*PI/4,x=Math.round(cos(a)*r),y=Math.round(sin(a)*r);
   const ray=a-profile.angle,weight=.058+.026*cos(ray-2.18);
   const size2=(x*x+y*y)/(scale*scale);
   probes.push(y*-w+x,x/scale,y/scale,size2,weight,max(.018,.06*sqrt(size2)))
  }
 }
 return probes
}
// Short glossy reflections, evaluated only on settled frames. March a
// reflected ray through the already projected depth field in physical
// units. Reject silhouettes that lie well above its expected depth and
// gently fade long rays into the surrounding light tent. The now unused
// UV storage holds the unreflected image to prevent feedback on a scanline.
function localReflections(w,pixels,normals,uv,mats,ids,depth,scale,dx,dy,lens){
 const src=new Uint8ClampedArray(uv.buffer,0,pixels.length),h=ids.length/w;
 src.set(pixels);
 const start=max(.068,1.55/scale);
 for(let k=0;k<ids.length;k++){
  const id=ids[k];
  if(!id)continue;
  const mat=mats[id-1];
  if(!mat.metal)continue;
  // Limit high-contrast aliasing at polished shared edges. Silhouettes
  // and photographed inclusions retain their own independent coverage.
  const o=4*k;
  if(k>w&&k<ids.length-w-1&&k%w!==0&&k%w<w-1&&ids[k-1]&&ids[k+1]&&ids[k-w]&&ids[k+w]){
   const x=o+1,a=src[x-4],b=src[x+4],c=src[x-4*w],d=src[x+4*w];
   const contrast=max(a,b,c,d,src[x])-min(a,b,c,d,src[x]);
   if(contrast>62){
    const amount=.097*clip((contrast-62)/71);
    for(let i=o;i<o+3;i++)pixels[i]+=amount*(src[i-4]+src[i+4]+src[i-4*w]+src[i+4*w]-4*src[i])
   }
  }
  const n=k*3,rx=normals[n],ry=normals[n+1],rz=normals[n+2];
  // Rays travelling towards the camera don't re-enter shallow surfaces.
  if(rz>.82||rz<-.8)continue;
  const x=k%w,y=floor(k/w),d=depth[k],s=1-d*lens;
  const u=rx*scale+(x-dx)*rz*lens,v=-ry*scale+(y-dy)*rz*lens;
  const finish=mat.band?mat.metal:null;
  const reflectivity=finish?.satin ? .085 : finish?.brush ? .17 : finish?.hammer ? .27 : .44;
  let free=0;
  for(let t=start;t<4.8;t=t*1.48+.036){
   const projected=t/(s-t*rz*lens);
   const i=x+u*projected,j=y+v*projected;
   if(i<.5||i>=w-1.5||j<.5||j>=h-1.5)break;
   const ix=floor(i+.5),iy=floor(j+.5),index=iy*w+ix;
   const diff=depth[index]-d-t*rz;
   if(!ids[index]||diff<.02){free=t;continue}
   const gem=!mats[ids[index]-1].metal;
   if(id===ids[index]&&!free)continue;
   const thickness=(gem?.76:.39)+.29*t;
   if(diff>=thickness)break;
   const fade=(1-.19*t)*clip((thickness-diff)*3)*clip((diff+.018)*12);
   const edge=clip(.33*min(ix,iy,w-ix,h-iy));
   const amount=fade*edge*reflectivity*(gem?1.52:1);
   if(amount<.01)break;
   const a=4*index;
   // Include the next texel in each direction on the same surface. Do
   // not pick up RGB from empty pixels outside a thin wire or prong.
   let count=2,r=2*src[a],g=2*src[a+1],b=2*src[a+2];
   for(let j=0;j<4;j++){
    const q=index+(j<2?(j?-1:1):(j===2?w:-w));
    if(ids[q]!==ids[index])continue;
    const z=q*4;
    r+=src[z];g+=src[z+1];b+=src[z+2];count++
   }
   // A reflected stone returns through the metal response once. This
   // retains the gemstone hue while warming blue light in a gold bezel.
   const {rr,gg,bb}=mat.metal,gain=.87/count;
   pixels[o]+=amount*(gain*r*rr-pixels[o]);
   pixels[o+1]+=amount*(gain*g*(.43+.57*gg)-pixels[o+1]);
   pixels[o+2]+=amount*(gain*b*(.43+.57*bb)-pixels[o+2]);
   break
  }
 }
}
function shade(w,pixels,normals,uv,mats,ids,depth,scale,quick,changes,railPos,profile,dx,dy,ax,ay,az,bottom,lens,cylindrical){
 const {cs,sn,contrast,exposure,tint,radius,key,bias}=profile,glossy=lightMap(0,profile.rig);
 const probes=quick?null:contactTaps(w,scale,profile);
 const safe=max(1,Math.round(.82*scale));
 const reflectLocal=!quick&&!changes&&bottom!==Infinity;
 for(let k=0;k<ids.length;k++){
  let id=ids[k];if(!id)continue;
  let mat=mats[id-1],o=4*k,n=k*3,u=uv[n],v=uv[n+1],ao=uv[n+2];
  let nx=normals[n],ny=normals[n+1],nz=normals[n+2];
  let q=(Math.imul(k^(k>>>7),0x6c8e9cf5)>>8)/16777216;
  let occ=0;
  if(!quick){
   const x=k%w,dep=depth[k];
   const inside=x>=safe&&x<w-safe;
   const side=nz<0?-1:1;
   for(let i=0;i<probes.length;i+=6){
    const sample=k+probes[i];
    if(sample<0||sample>=ids.length||!ids[sample])continue;
    if(!inside){
     const target=x+probes[i+1]*scale;
     if(target<-.5||target>=w-.5)continue
    }
    const delta=depth[sample]-dep;
    if(abs(delta)>3.9)continue;
    const lift=side*(nx*probes[i+1]+ny*probes[i+2]+nz*delta)-probes[i+5];
    if(lift<=0)continue;
    const dist=probes[i+3]+delta*delta;
    occ+=probes[i+4]*lift/(sqrt(dist)*(1+.44*dist))
   }
   ao*=1-min(.56,occ)
  }
  if(!mat.metal){
   // Filtering the UVs keeps tiny accents and oblique facets smooth.
   const tx=clip(u)*(mat.width-1.001),ty=clip(v)*(mat.height-1.001);
   const x=floor(tx),y=floor(ty),fx=tx-x,fy=ty-y;
   const a=4*(x+y*mat.width),b=a+4*mat.width,tex=mat.data;
   // View-dependent specular reflection of the overhead softboxes.
   // The facet atlas supplies the transmitted colour underneath.
   const sx=nx*cs+ny*sn,sy=ny*cs-nx*sn;
   const light=(1.012+.054*sy+exposure)*ao;
   const A=sx*nz+.23,B=sy*nz-.135,C=sx*nz-.085,D=sy*nz+.28;
   // A travelling key reflection remains distinct from transmitted light.
   const alignment=2*nz*(sx*key[0]+sy*key[1]+nz*key[2])-key[2];
   const glint=clip((alignment-.96)*25);
   const spec=(.085/(1+pow(490*A*A+145*B*B,2))+.058/(1+pow(145*C*C+680*D*D,2))+
    8*bias*glint*glint)*ao;
   for(let j=0;j<3;j++){
    const f=tex[a+j]+(tex[a+j+4]-tex[a+j])*fx;
    const refracted=light*(f+(tex[b+j]+(tex[b+j+4]-tex[b+j])*fx-f)*fy);
    pixels[o+j]=(refracted+(255-refracted)*spec)*tint[j]
   }
   pixels[o+3]=255;continue
  }
  const {exterior,band,metal}=mat;
  const {rr,gg,bb,silver,brush,hammer,satin,engraving,arc,palm,pixelSize,shank,trim}=metal;
  let soft=0,variation=0;
  if(band){
    let across=0,around=0;
    if(hammer){
      let a=u*.86,b=v*.86,ix=floor(a),iy=floor(b),d=10,second=10,dx=0,dy=0;
      for(let i=ix-1;i<=ix+1;i++){
       const col=marks[i+128]??(marks[i+128]=hammerColumn(i));
       for(let j=iy-1;j<=iy+1;j++){
        const ex=a-i-.5-(col[128+2*j]??.415*sin(i*18.31+j*4.45+13*sin(i*4.73-j*21.2))),ey=b-j-.5-(col[129+2*j]??.415*cos(i*10.3-j*42.7+13*cos(j*4.73+i*21.2)));
        const dd=ex*ex+ey*ey;
        if(dd<d){second=d;d=dd;dx=ex;dy=ey}else second=min(second,dd)
       }
      }
      const gain=.31*(.32+.68*clip((second-d)*6));
      around=dx*gain;across=dy*gain;soft=.26
    }
    if(brush){
     const line=sin(v*61+2.4*sin(19*v+.24*sin(u))+.26*sin(u*2.3));
     across=line*.038+q*.056;variation=line*7+q*12;soft=.64
    }
    // The tool marks turn with the shank. T is the sweep direction and
    // the cross product gives the tangent across the width of the band.
    if(brush||hammer){
     const tx=ay*nz-az*ny,ty=az*nx-ax*nz,tz=ax*ny-ay*nx;
     const f=1/sqrt(tx*tx+ty*ty+tz*tz+.035);
     const x=tx*around+(ny*tz-nz*ty)*across;
     const y=ty*around+(nz*tx-nx*tz)*across;
     nz+=(tz*around+(nx*ty-ny*tx)*across)*f;
     nx+=x*f;ny+=y*f
    }
    if(satin){soft=.97;nx+=.052*q;ny+=.047*q;variation=q*17}
  }
  let inv=1/(sqrt(nx*nx+ny*ny+nz*nz)||1);nx*=inv;ny*=inv;nz*=inv;
  // Match the projection used by the mesh. A close camera sees a
  // different part of the light tent at each end of a broad band.
  const d=depth[k],px=(k%w+.5-dx)/scale,py=(dy-floor(k/w)-.5)/scale;
  const vx=px*lens,vy=py*lens,dotV=nz-nx*vx-ny*vy;
  const rx=2*nx*dotV+vx,ry=2*ny*dotV+vy,z=2*nz*dotV-1;
  const sy=ny*cs-nx*sn,x=rx*cs+ry*sn,y=ry*cs-rx*sn;
  if(reflectLocal){
   // Avoid marching away from a fully exposed, convex patch.
   normals[n]=rx;normals[n+1]=ry;normals[n+2]=occ<.002?2:z
  }
  // Correct the environment direction for a nearby jewellery lightbox.
  // The reflected line starts at the visible surface, not the ring centre.
  // Intersect it with a sphere fitted to the average light distance.
  const proj=1-d*lens,px0=proj*px,py0=proj*py;
  const pDot=px0*rx+py0*ry+d*z;
  const toLight=1/max(9,sqrt(max(0,pDot*pDot+radius*radius-px0*px0-py0*py0-d*d))-pDot);
  let value=reflect(band?shank:glossy,x+toLight*(px0*cs+py0*sn),y+toLight*(py0*cs-px0*sn),z+d*toLight);
  // Follow an inward reflection to the opposite wall of the shank.
  // The ray meets its starting cylinder again at -2(P.R)/|R|² in
  // the radial plane. Fade the return across the rounded lips.
  let bounce=0;
  if(band&&cylindrical){
   const s=1-d*lens,axial=s*(ax*px+ay*py)+az*d,along=rx*ax+ry*ay+z*az;
   const inward=axial*along-s*(rx*px+ry*py)-z*d;
   if(inward>0){
    const t=2*inward/max(.001,1+vx*vx+vy*vy-along*along);
    const reach=abs(v+t*along)/(.5*metal.width+.12);
    bounce=clip(t*.27)*clip(1.65-1.25*reach)*(1-soft*.64);
    // Reflect the returning ray about the far wall once more. The
    // projected return stays aligned with the studio when orbiting.
    const bx=s*px+t*rx-(axial+t*along)*ax;
    const by=s*py+t*ry-(axial+t*along)*ay;
    const bz=d+t*z-(axial+t*along)*az;
    const f=2*(rx*bx+ry*by+z*bz)/max(.001,bx*bx+by*by+bz*bz);
    const reflected=bounce>0?reflect(shank,x-f*(bx*cs+by*sn),y-f*(by*cs-bx*sn),z-f*bz):0;
    value+=bounce*(.109+.18*min(1,reach*reach)+.67*reflected-.86*value)
   }
  }
  if(bottom+py<1.6)ao*=1-.17*clip((1.6-bottom-py)*.625)*clip(.5-ry);
  const diff=.64+.19*(nz<0?-sy:sy);
  value=(value*(1-soft*.54)+diff*soft*.54-.58)*contrast+.58+exposure;
  let rim=1-abs(dotV);rim*=rim;rim*=rim;
  // Preserve the bright grazing return of polished metal. In direct sun,
  // the small, distant key produces a narrow highlight within the sky.
  const h=clip((x*key[0]+y*key[1]+z*key[2]-.979)*48);
  value+=(.78-value)*.36*rim+7*bias*h*h*(1-soft);
  // A soft shoulder keeps bright studio strips from burning through
  // the underlying metal colour, especially at grazing angles.
  if(value>.87)value=.87+.228*(value-.87)/(value-.642);
  // The underside is close enough to the stage to mask reflected
  // light. The return contracts to the support as the ring turns.
  const gap=bottom+py;
  if(gap<.7)ao*=1-.39*clip(.53-ry)/(1+17*gap*gap);
  let shine=clip((value-.713)*2.57+.41*rim);
  // A small amount of negative fill inside the ring separates its far
  // shoulder from the front edge without dulling the strongest glints.
  const back=clip(-depth[k]*.10)*.055*(1-shine);
  let f=clip(value*ao*(1-back)+.055*rim,0,1.12)*255;
  // Stable undulation of hand-polished metal in its own coordinates.
  // Avoid adding structure to settings or overwriting a chosen finish.
  const polish=band&&!soft?sin(v*17.3+.15*u)*sin(1.67*u-2.7*v):0;
  let grain=variation+q*4.3+polish*1.6;
  let tone=clip((value-.1)*1.2);
  let r=rr,g=gg,b=bb,chill=silver;
  if(trim&&exterior){
   const dist=trimDistance(trim,u,railPos[k]),edge=clip(2/(scale*metal.width),.004,.075);
   if(dist<edge){
    const mix=smooth(clip(.5-.5*dist/edge));
    r+=mix*(trim.tint[0]-r);g+=mix*(trim.tint[1]-g);b+=mix*(trim.tint[2]-b);
    if(mix>.5)chill=trim.cool;
    f*=.84+.16*clip(abs(dist)/edge);
   }
  }
  // Retain a cool ceiling and a warm work surface in broad silver bands.
  const sky=(bias+.017)*(1-.6*shine)*(y-.28*x);
  const cool=chill?(.48+.52*y)*(1-tone):0;
  pixels[o]=f*tint[0]*(r+.016*(1-tone)-.102*cool-sky)+grain;
  pixels[o+1]=f*tint[1]*(g+(1-g)*shine-(1-g)*.37*bounce)+grain;
  pixels[o+2]=f*tint[2]*(b+(1-b)*shine-(1-b)*.37*bounce+(chill?.22*cool-.083*(1-tone):-.065*(1-tone))+1.33*sky)+grain;
  if(engraving&&exterior){
   const {w:mw,h:mh,data}=engraving;
   const du=palm?(u>0?u-arc/2:u+arc/2):u;
   const ex=floor(du/pixelSize+mw/2),ey=floor(mh/2-v/pixelSize);
   if(ex>=0&&ey>=0&&ex<mw&&ey<mh){
    const edge=(ex+ey*mw)*4+3,ink=data[edge]/255;
    const bevel=((data[edge-4]||0)-(data[edge+4]||0))*.19;
    for(let ch=0;ch<3;ch++)pixels[o+ch]=pixels[o+ch]*(1-.72*ink)+bevel
   }
  }
  if(changes&&changes[k]){
   // Inspection overlay, not a metal finish. Feather tiny changes and
   // retain the polished highlights and shading underneath the colour.
   const d=changes[k],amount=.82*(1-exp(-abs(d)*55))*(1-shine*.55);
   const light=amount*(.55+tone*.65),base=1-amount;
   pixels[o]=pixels[o]*base+(d>0?11:193)*light;
   pixels[o+1]=pixels[o+1]*base+(d>0?141:90)*light;
   pixels[o+2]=pixels[o+2]*base+(d>0?123:43)*light
  }
  pixels[o+3]=255
 }
 if(reflectLocal)localReflections(w,pixels,normals,uv,mats,ids,depth,scale,dx,dy,lens)
}
// Full-size stills evaluate four rotated coverage samples per silhouette
// pixel. The interior is shaded once. One byte per pixel avoids four large
// colour, depth and normal buffers on mobile. Motion uses a small edge filter.
const opacity=[0,64,64,128,64,128,128,191,64,128,128,191,128,191,191,255];
function feather(data,ids,w,coverage){
 for(let i=w+1;i<ids.length-w-1;i++){
  if((i+1)%w===0){i++;continue}
  const alpha=coverage?opacity[coverage[i]]:0;
  if(coverage&&(ids[i]||!alpha)){data[4*i+3]=alpha;continue}
  const a=ids[i-1],b=ids[i+1],c=ids[i-w],d=ids[i+w];
  if(ids[i]){
   if(!(a&&b&&c&&d))data[4*i+3]=255-38*(!a+!b+!c+!d)
  }else if(a||b||c||d){
   let from=4*(a?i-1:b?i+1:c?i-w:i+w);
   data[4*i]=data[from];data[4*i+1]=data[from+1];data[4*i+2]=data[from+2];
   data[4*i+3]=alpha||38*(4-!a-!b-!c-!d)
  }
 }
}
// Recycle one small drawing buffer while dragging or painting the four
// cards. Larger inspector and export buffers are released after use.
let buffer;
function frameBuffer(size){
 if(buffer?.ids.length===size)return buffer;
 const frame={depth:new Float32Array(size),ids:new Uint8Array(size),
  normals:new Float32Array(3*size),uv:new Float32Array(3*size)};
 if(size<=650000)buffer=frame;
 return frame
}
// Adapt only the temporary raster to observed rendering time. Stepped,
// asymmetric changes keep the canvas size steady under normal jitter.
window.ringMotion=function(maximum=560,minimum=min(384,maximum)){
 let quality=maximum,slow=0,fast=0;
 return {
  get size(){return quality},
  sample(elapsed){
   slow=elapsed>16?slow+1:0;
   fast=elapsed<8?fast+1:0;
   if(slow>=3){quality=max(minimum,quality-48);slow=0}
   if(fast>=5){quality=min(maximum,quality+32);fast=0}
  }
 }
};
// Callers pass one object for the duration of a camera gesture. Only the
// projection and stone lighting change while orbiting. Geometry edits,
// brush strokes and final renders always build from the current model.
const orbits=new WeakMap(),stackOrbits=new WeakMap();
window.ringLayoutKey=(c,v)=>JSON.stringify([v,c.setting,c.bare,c.turn,c.shoulderSpan,c.width,c.diameter,c.thickness,c.style,c.profile,c.finish,c.metal,c.karat,
 c.nestCurve,c.widthCurve,c.outline,c.sweep,c.flare,c.liquid,c.twist,c.zones,c.sculpt,c.inlay,c.engraving,c.gems?.map(g=>[g.mount,g.mountScale,g.nest,g.side,g.angle,g.turn,g.offset,g.shift,
 g.width,g.length,g.depth,g.shape,g.rough,g.dome,g.color,g.name,cropId(g),g.traceCut,g.edge,g.incline,g.rise,g.clawTurn,g.ridge,g.photoSeat,g.seatAngle,g.seatWidth])]);
function ringMeshes(c,variant,opts,quick,changes){
 const gesture=quick&&opts.orbit,explode=!!opts.explode,pick=!!opts.pick;
 const form=clip(opts.form??1),assembly=form<1?0:clip(opts.assembly??1);
 const cache=gesture&&orbits.get(gesture),layout=gesture&&window.ringLayoutKey(c,variant);
 if(cache&&cache.c===c&&cache.layout===layout&&cache.variant===variant&&cache.explode===explode&&cache.pick===pick&&cache.changes===changes&&cache.form===form&&cache.assembly===assembly)return cache.meshes;
 const meshes=geometry(c,variant,quick,explode,pick,changes,form,assembly);
 if(gesture){
  for(const mesh of meshes)mesh.source=mesh.p.map(a=>a.slice(0,6));
  orbits.set(gesture,{c,layout,variant,explode,pick,changes,form,assembly,meshes})
 }
 return meshes
}
// A worn ring stays centred on the bore. A sphere around the entire assembly
// gives every orientation the same physical scale, even as a high setting
// moves behind the finger. Reserve a small margin for full-detail facets.
function wearBounds(meshes){
 let radius2=0;
 for(const {p,source=p} of meshes)for(const a of source){
  radius2=max(radius2,a[0]*a[0]+a[1]*a[1]+a[2]*a[2])
 }
 return sqrt(radius2)*2.12
}
window.ringWearSpan=(c,v,orbit)=>wearBounds(ringMeshes(c,v,{orbit},true,false));
// The photograph is already the background. Only its depth is needed here.
// Intersect the orthographic view rays with a cylinder through the finger
// opening. Writing depth without colour hides the back shank and any stones
// behind the finger, preserving the silhouette of both exposed shoulders.
function fingerDepth(depth,w,h,scale,radius,elev,roll){
 const u=cos(roll)/scale,v=sin(roll)/scale,ce=cos(elev),se=sin(elev);
 for(let y=0;y<h;y++){
  const dy=y-h*.5;
  let x0=-w*.5*u+dy*v,y0=w*.5*v+dy*u;
  for(let x=0;x<w;x++,x0+=u,y0-=v){
   const r2=radius*radius-x0*x0;
   if(r2>0)depth[y*w+x]=(sqrt(r2)+y0*se)/ce
  }
 }
}
window.drawRing=function(canvas,c,variant,opts={}){
 const {wear=false,roll=wear?0:-.13,zoom=1,quick=false}=opts;
 const lens=wear||opts.orthographic===true?0:1/90;
 const az=wear?-(opts.az??0):opts.az??.46;
 const elev=wear?-clip(opts.elev??0,-1.22,1.22):opts.elev??.59;
 const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d'),size=w*h;
 let front=[sin(az)*cos(elev),-sin(elev),cos(az)*cos(elev)],X=[cos(az),0,-sin(az)],Y=cross(front,X);
 let right=X.map((e,i)=>e*cos(roll)+Y[i]*sin(roll)),up=Y.map((e,i)=>e*cos(roll)-X[i]*sin(roll));
 const changes=opts.changes===true&&hasSculpt(c)?new Float32Array(size):null;
 const profile=window.ringLightProfile(opts.light),parts=opts.partsOnly?[]:null;
 let meshes=opts.meshes||ringMeshes(c,variant,opts,quick,!!changes);
 if(opts.stack?.cfg){
  const {cfg,v=0,offset=0}=opts.stack;
  // Keep both rings in the same depth pass. Translate in model space so
  // their separation is measured in mm and survives rotation and try-on.
  const orbit=quick&&opts.orbit;
  if(orbit&&!stackOrbits.has(orbit))stackOrbits.set(orbit,{});
  const stack=ringMeshes(cfg,v,{...opts,orbit:orbit&&stackOrbits.get(orbit)},quick,false);
  meshes=meshes.concat(stack.map(mesh=>({...mesh,offset,secondary:true})))
 }
 // Fit the set as a whole, but ground each earring independently. An
 // untagged pendant can hang between the two earrings in a matching set.
 const contacts=opts.meshes?[]:null;
 const floorLine=contacts||wear||opts.noShadow||parts?null:window.ringFloor();
 let left=Infinity,top=Infinity,bottom=-Infinity,rightMost=-Infinity,footX=0;
 for(let {p,source=p,offset=0,pairSide=0} of meshes){
  let lo=Infinity,hi=-Infinity,foot=-Infinity,at=0;
  for(let i=0;i<p.length;i++){
   const raw=source[i],a=p[i];
   const z=dot(raw,front)+offset*front[1],s=1/(1-z*lens);
   const x=(dot(raw,right)+offset*right[1])*s,y=-(dot(raw,up)+offset*up[1])*s;
   if(floorLine){
    const bin=32+Math.round(x);
    if(y<floorLine[bin])floorLine[bin]=y
   }
   if(y>foot){foot=y;at=x}
   lo=min(lo,x);hi=max(hi,x);top=min(top,y);
   const nx=raw[3],ny=raw[4],nz=raw[5];
   a[0]=x;a[1]=y;a[2]=z;
   a[3]=nx*right[0]+ny*right[1]+nz*right[2];
   a[4]=nx*up[0]+ny*up[1]+nz*up[2];
   a[5]=nx*front[0]+ny*front[1]+nz*front[2];
  }
  if(foot>bottom){bottom=foot;footX=at}
  left=min(left,lo);rightMost=max(rightMost,hi);
  if(contacts){
   const part=contacts[pairSide]??={lo,hi,foot,at};
   part.lo=min(part.lo,lo);part.hi=max(part.hi,hi);
   if(foot>part.foot){part.foot=foot;part.at=at}
  }
 }
 let scale=min(w*.91/(rightMost-left),h*.90/(bottom-top))*zoom;
 let dx=w/2-scale*(rightMost+left)/2,dy=h*.5-scale*(bottom+top)/2;
 if(wear){
  const span=opts.wearSpan||(quick?wearBounds(meshes):window.ringWearSpan(c,variant));
  scale=min(w,h)/span;dx=w*.5;dy=h*.5
 }else if(opts.camera){
  scale=opts.camera.scale*w;dx=opts.camera.x*w;dy=opts.camera.y*h
 }
 // Reuse one material id for every piece of polished setting metal.
 // Multiple milgrain rows may have more pieces than a byte can address.
 const {depth,ids,normals,uv}=frameBuffer(size),mats=[];
 const first=!parts&&alloy(c,mats,profile.rig),second=!parts&&opts.stack?.cfg&&alloy(opts.stack.cfg,mats,profile.rig);
 // Keep the pick buffer private to this view, including while a card or
 // another preview reuses the drawing buffers. Four bytes per pixel.
 const hits=opts.pick?new Uint32Array(size):null;
 const railPos=first?.trim||second?.trim?new Float32Array(size):null;
 const model=hits?bandModel({...c},variant):null;
 const angleUnits=hits?16384/(TAU*(c.diameter/2+model.crown.thickness*.5)):0;
 const coverage=!quick&&!wear&&!parts&&!hits&&!opts.changes?new Uint8Array(size):null;
 // Also admit mathematically coincident seam vertices rounded to opposite
 // sides of a pixel, or a front-on ring can show a one-pixel vertical slit.
 // Sample the same half-pixel centres as WebGL and the perspective
 // camera ray. Keep the projected vertices exact for hit tests and shadows.
 const margin=coverage?.375:.000001;
 let track=0;
 depth.fill(-100);ids.fill(0);
 if(wear)fingerDepth(depth,w,h,scale,c.diameter/2,elev,roll);
 function tri(a,b,c,id){
  let ax=a[0],ay=a[1],bx=b[0]-ax,by=b[1]-ay,cx=c[0]-ax,cy=c[1]-ay,den=bx*cy-by*cx;
  if(abs(den)<.000001)return;
  const x1=max(0,Math.ceil(min(ax,b[0],c[0])-margin-.5)),x2=min(w-1,floor(max(ax,b[0],c[0])+margin-.5));
  const y1=max(0,Math.ceil(min(ay,b[1],c[1])-margin-.5)),y2=min(h-1,floor(max(ay,b[1],c[1])+margin-.5));
  if(x1>x2||y1>y2)return;
  ax-=.5;ay-=.5;
  const vx=cy/den,vy=-cx/den,tx=-by/den,ty=bx/den;
  // Barycentric offsets for (+3,+1), (-1,+3) and their opposites in eighths.
  const v0=(3*vx+vy)/8,v1=(3*vy-vx)/8,t0=(3*tx+ty)/8,t1=(3*ty-tx)/8,u0=-v0-t0,u1=-v1-t1;
  for(let y=y1;y<=y2;y++){
   let v=(x1-ax)*vx+(y-ay)*vy,t=(x1-ax)*tx+(y-ay)*ty;
   for(let x=x1;x<=x2;x++,v+=vx,t+=tx){
    const u=1-v-t,k=y*w+x;
    if(coverage&&coverage[k]!==15){
     if(v>=v0&&t>=t0&&u>=u0)coverage[k]|=1;
     if(v>=v1&&t>=t1&&u>=u1)coverage[k]|=2;
     if(v>=-v0&&t>=-t0&&u>=-u0)coverage[k]|=4;
     if(v>=-v1&&t>=-t1&&u>=-u1)coverage[k]|=8
    }
    if(v<-.000001||t<-.000001||u<-.000001)continue;
    const z=a[2]*u+b[2]*v+c[2]*t;
    if(z<depth[k])continue;
    depth[k]=z;ids[k]=id;
    if(parts)continue;
    let q=3*k;
    normals[q]=a[3]*u+b[3]*v+c[3]*t;
    normals[q+1]=a[4]*u+b[4]*v+c[4]*t;
    normals[q+2]=a[5]*u+b[5]*v+c[5]*t;
    uv[q]=a[6]*u+b[6]*v+c[6]*t;
    uv[q+1]=a[7]*u+b[7]*v+c[7]*t;
    uv[q+2]=a[8]*u+b[8]*v+c[8]*t;
    if(railPos&&track)railPos[k]=a[9]*u+b[9]*v+c[9]*t;
    if(changes)changes[k]=track?a[10]*u+b[10]*v+c[10]*t:0;
    if(hits){
     if(!track){hits[k]=0;continue}
     const angle=Math.round(uv[q]*angleUnits)&16383;
     const y=Math.round(clip((a[9]*u+b[9]*v+c[9]*t+1)*.5)*1023);
     hits[k]=track<<30|angle<<16|y<<6|clip(Math.round(z)+32,0,63)
    }
   }
  }
 }
 for(let {p,n,m,mat,rail,seat=0,secondary,indices} of meshes){
  const surface=secondary?second:first;
  let material;
  if(parts){
   material=mat===1?1:(mat.gem?10:2)+seat;
   parts[material]={part:mat===1?'band':mat.gem?'gem':'setting',index:mat===1?-1:seat}
  }else{
   material=mat.gem?mats.push(face(mat.gem,az-(mat.angle||0)+profile.angle,quick,elev,profile.rig,facetView(mat,az,elev))):mat===1?surface.band:surface.setting
  }
  // The middle half of each cross-section runs around the inside wall.
  // Its UVs coincide with the outside. Tag the triangles at the edges
  // so the bore keeps its finish without a mirrored copy of the lettering.
  const bore=!parts&&mat===1?surface.bore:0;
  track=mat===1?rail+2:0;
  for(let a of p){a[0]=a[0]*scale+dx;a[1]=a[1]*scale+dy}
  // Traced outlines with openings have shared indexed triangles rather
  // than a rectangular sweep. Reuse projection, depth, shading and picks.
  if(indices){
   for(let i=0;i<indices.length;i+=3)tri(p[indices[i]],p[indices[i+1]],p[indices[i+2]],material);
   continue
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    let a=i*(m+1)+j,b=a+m+1;
    const id=bore&&j>=m/4&&j<3*m/4?bore:material;
    tri(p[a],p[b],p[a+1],id);tri(p[b],p[b+1],p[a+1],id)
  }
 }
 if(parts){
  // A tiny depth-only crop makes a tap exact even on overlapping stones.
  // Prefer the tapped pixel, allowing a small radius for thin claws.
  let best=0,distance=min(w,h)**2/4;
  for(let k=0;k<ids.length;k++)if(ids[k]){
   const d=(k%w-w/2)**2+(floor(k/w)-h/2)**2;
   if(d<distance){distance=d;best=ids[k]}
  }
  return parts[best]||null
 }
 const buf=ctx.createImageData(w,h);
 shade(w,buf.data,normals,uv,mats,ids,depth,scale,quick,changes,railPos,profile,dx,dy,right[1],up[1],front[1],wear?Infinity:bottom,lens,!opts.meshes);
 // The live sculpt overlay must not spread ink past its pick buffer.
 if(!quick||(!hits&&!opts.changes))feather(buf.data,ids,w,coverage);
 ctx.putImageData(buf,0,0);
 const clipped=left*scale+dx<0||rightMost*scale+dx>w||top*scale+dy<0||bottom*scale+dy>h;
 const result={dx,dy,scale,clipped,camera:{x:dx/w,y:dy/h,scale:scale/w}};
 if(hits&&opts.transferHits)result.hits=hits;
 else if(hits)result.pick=picker(hits,w,h,model,scale,c.style,c.profile);
 if(wear||opts.noShadow)return result;
 if(contacts)contacts.forEach(({lo,hi,foot,at})=>{
  const width=(hi-lo)*scale;
  window.ringShadow(ctx,profile,(hi+lo)*.5*scale+dx,foot*scale+dy,width,min(scale,width*.1),at*scale+dx)
 });
 else window.ringShadow(ctx,profile,(rightMost+left)*.5*scale+dx,bottom*scale+dy,(rightMost-left)*scale,scale,footX*scale+dx,floorLine,dx,dy);
 return result
};
function picker(hits,w,h,model,scale,style,profile){
 const section={style,profile};
 return (x,y)=>{
  if(!(x>=0&&y>=0&&x<w&&y<h))return null;
  const packed=hits[floor(y)*w+floor(x)];
  if(!packed)return null;
  let a=principal((packed>>>16&16383)*TAU/16384);
  if(abs(a)<model.stop)a=(a<0?-1:1)*model.stop;
  const f=model.at(a),rail=f.rails===1?0:(packed>>>30)-2;
  const u=(packed>>>6&1023)*2/1023-1;
  const [top,bottom]=acrossWall(section,u);
  const thickness=model.radius(a,f,u,top,rail)-model.radius(a,f,u,bottom,rail);
  const width=f.cut?.[rail>0?1:0]?.width??f.breadth;
  return {a,y:u,rail,width,thickness,scale:scale/(1-((packed&63)-32)/90)}
 }
}
})();
