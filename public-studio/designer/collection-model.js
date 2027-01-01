// The same allowlist runs before a preview is drawn, in the collection API and
// when the design is reopened. Free text, identifiers, photos, file keys,
// custom stone names, recipes and job data are never part of this model.
export function collectionModel(input){
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const within=(n,lo,hi)=>Number.isFinite(n)&&n>=lo&&n<=hi;
 const values=(a,length,valid)=>Array.isArray(a)&&a.length===length&&Array.from(a).every(valid);
 const enumKey=(value,keys)=>typeof value==='string'&&keys.split(' ').includes(value);
 if(!object(input)||!object(input.c)||![0,1,2,3].includes(input.variant))return null;
 const m=input.c;
 if(!enumKey(m.metal,'silver yellow white rose red')||![9,10,14,18,22].includes(m.karat)||
   !enumKey(m.finish,'polished satin brushed hammered')||!enumKey(m.profile,'flat round knife')||
   !enumKey(m.style??'classic','classic taper dome ridge twist wave double chevron signet rope flow melt tide pebble')||
   !within(m.width,1.2,30)||!within(m.thickness,.9,8)||!within(m.diameter,10,35)||
   m.bare!=null&&typeof m.bare!=='boolean'||m.turn!=null&&![0,90].includes(m.turn))return null;
 const c={metal:m.metal,karat:m.karat,finish:m.finish,profile:m.profile,style:m.style??'classic',
  width:m.width,thickness:m.thickness,diameter:m.diameter,bare:!!m.bare,turn:m.turn??0,gems:[]};
 // Decorative inlays only describe a surface. Do not pass arbitrary
 // materials, price fields or full textures across the public boundary.
 if(m.inlay!=null){
  const x=m.inlay;
  if(!object(x)||!enumKey(x.metal,'silver white rose yellow red')||
     !enumKey(x.pattern,'stripe twin edge wave')||!within(x.width,.1,.65))return null;
  c.inlay={metal:x.metal,pattern:x.pattern,width:x.width}
 }
 if(m.widthCurve!=null){
  if(!values(m.widthCurve,32,n=>within(n,.5,1.9)))return null;
  c.widthCurve=m.widthCurve.slice()
 }
 if(m.nestCurve!=null){
  if(!values(m.nestCurve,128,n=>within(n,-40,40)))return null;
  c.nestCurve=m.nestCurve.slice()
 }
 if(m.nestGap!=null){if(!within(m.nestGap,0,2))return null;c.nestGap=m.nestGap}
 if(m.twist!=null){
  if(!Number.isInteger(m.twist)||!m.twist||Math.abs(m.twist)>4)return null;
  c.twist=m.twist
 }
 if(m.liquid!=null){
  if(!within(m.liquid,0,1.4))return null;
  c.liquid=m.liquid
 }
 if(m.goldStandard!=null){
  if(!enumKey(m.goldStandard,'nominal marked'))return null;
  c.goldStandard=m.goldStandard
 }
 // Keep only geometric shoulder adjustments. Never copy labels, history,
 // engraving text, photos or unrelated fields from a shared draft.
 if(m.contours!=null){
  if(!object(m.contours))return null;
  c.contours={};
  for(const [key,s] of Object.entries(m.contours)){
   if(!enumKey(key,'classic taper dome ridge twist wave double chevron signet rope flow melt tide pebble')||!object(s))return null;
   const x={};
   if(s.outline!=null){
    if(!values(s.outline,9,n=>within(n,.45,2.6)))return null;
    x.outline=s.outline.slice()
   }
   if(s.sweep!=null){if(!within(s.sweep,-4,4))return null;x.sweep=s.sweep}
   if(s.flare!=null){if(!within(s.flare,.55,2.2))return null;x.flare=s.flare}
   if(Object.keys(x).length)c.contours[key]=x
  }
 }
 if(m.outline!=null){
  if(!values(m.outline,9,n=>within(n,.45,2.6)))return null;
  c.outline=m.outline.slice();
 }
 if(m.sweep!=null){if(!within(m.sweep,-4,4))return null;c.sweep=m.sweep}
 if(m.flare!=null){if(!within(m.flare,.55,2.2))return null;c.flare=m.flare}
 if(m.zones!=null){
  const stations=(list,lo,hi)=>values(list,8,n=>n===null||within(n,lo,hi)&&Math.round(n*100)/100===n);
  if(!object(m.zones)||!stations(m.zones.width,1.2,30)||!stations(m.zones.thickness,.9,8))return null;
  c.zones={width:m.zones.width.slice(),thickness:m.zones.thickness.slice()};
 }
 if(m.sculpt!=null){
  if(!object(m.sculpt)||m.sculpt.v!==1||!object(m.sculpt.rows))return null;
  const rows=m.sculpt.rows,keys=Object.keys(rows);
  if(!keys.length||keys.length>768)return null;
  c.sculpt={v:1,rows:{}};
  for(const key of keys){
   const i=Number(key),row=rows[key];
   if(String(i)!==key||!Number.isInteger(i)||i<0||i>=768||i>=256&&rows[i&255]||
     !values(row,27,(n,j)=>Number.isInteger(n)&&Math.abs(n)<=(j<25?7100:14400))||!row.some(Boolean))return null;
   c.sculpt.rows[key]=row.slice();
  }
 }
 // A plain band can still have unused stones in the editor. Drop those too.
 if(!c.bare){
  if(m.shoulderSpan!=null){
   // Two projected half extents in mm, including rotated and irregular cuts.
   if(!values(m.shoulderSpan,2,n=>within(n,.1,18.1)))return null;
   c.shoulderSpan=m.shoulderSpan.slice()
  }
  if(m.setting!=null){
   if(![['half','step','eastWest','ropeRim','scallop','flush','channel','raw','molten','reef'],['six','compass','twin','petal','eight','vintage','tulip','solitaire','driftClaw'],['splitClaw','splitSix'],['milgrain','sunburst']][input.variant].includes(m.setting))return null;
   c.setting=m.setting
  }
  if(!Array.isArray(m.gems)||m.gems.length<1||m.gems.length>7)return null;
  const seats={left:0,right:0};
  for(const [i,g] of m.gems.entries()){
   if(!object(g)||!enumKey(g.shape,'oval round emerald cushion pear marquise triangle trillion prism crystal hexagon octagon pentagon trapezoid kite heart halfmoon shield princess radiant baguette freeform rough cabochon')||
     typeof g.color!=='string'||!/^#[0-9a-f]{6}$/i.test(g.color)||!within(g.length,1,i?8:18)||!within(g.width,1,i?8:18)||
     g.turn!=null&&![0,90].includes(g.turn)||g.dome!=null&&typeof g.dome!=='boolean')return null;
   const gem={shape:g.shape,color:g.color,length:g.length,width:g.width,dome:!!g.dome,turn:g.turn??0};
   if(g.side!=null){
    if(!i||!enumKey(g.side,'left right'))return null;
    gem.side=g.side
   }
   if(i&&++seats[gem.side||(i%2?'left':'right')]>3)return null;
   if(g.nest!=null){
    if(!i||typeof g.nest!=='boolean')return null;
    if(g.nest)gem.nest=true
   }
   if(g.mountScale!=null){
    if(!within(g.mountScale,.6,1.8))return null;
    if(g.mountScale!==1)gem.mountScale=g.mountScale
   }
   if(g.mount!=null){
    if(!i||!enumKey(g.mount,'bezel claw six milgrain flush channel molten'))return null;
    gem.mount=g.mount
   }
   for(const [key,limit] of [['offset',4],['shift',4],['angle',360]]){
    if(g[key]==null)continue;
    if(!within(g[key],key==='angle'?0:-limit,limit))return null;
    gem[key]=g[key]
   }
   for(const [key,lo,hi] of [['seatAngle',-180,180],['seatWidth',-20,20],['rise',0,3],['incline',-20,20],['clawTurn',-30,30],['ridge',.1,6]]){
    if(g[key]==null)continue;
    if(!within(g[key],lo,hi))return null;
    gem[key]=g[key]
   }
   if(g.photoSeat!=null){
    if(!values(g.photoSeat,2,(n,j)=>j?within(n,-12,12):within(n,-24,24)))return null;
    gem.photoSeat=g.photoSeat.slice()
   }
   if(g.depth!=null){if(!Number.isFinite(g.depth)||g.depth<=0||g.depth>=18)return null;gem.depth=g.depth}
   if(g.edge!=null&&g.traceCut!==false){
    if(!values(g.edge,64,n=>within(n,.52,1.415)))return null;
    gem.edge=g.edge.slice();
   }
   c.gems.push(gem);
  }
 }
 return {variant:c.bare?0:input.variant,c};
}
