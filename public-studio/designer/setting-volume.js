// Added setting metal in mm³. Use the same seats and cuts as render.js,
// without building every display mesh on the phone. These are equivalent
// solids for planning, not a casting volume. Buried joints, pooled edges
// and tapered tips are approximations. Stones and shanks are never solid
// parts of a setting. Do not subtract seat cuts from starting stock.
(()=>{
'use strict';
const {PI,sin,cos,abs,min,max,hypot}=Math,turn=2*PI;
const clamp=(x,a,b)=>max(a,min(x,b));
const wire=(r,length)=>PI*r*r*length;

// Measure the actual cut, including photographed outlines, in mm.
function girdle(g,x,y){
 const n=g.edge?64:96;
 let [a,b]=window.stoneOutline(g,0),area=0,length=0;
 for(let i=1;i<=n;i++){
  const [u,v]=window.stoneOutline(g,turn*i/n);
  area+=u*b-v*a;
  length+=hypot(x*(u-a),y*(v-b));a=u;b=v
 }
 return {area:abs(area)*x*y/2,length}
}

function claws(g,m,index,kind,s,x,y,length,area,exposed){
 const split=kind==='splitClaw'||kind==='splitSix';
 const basket=!split&&!['petal','tulip','vintage','solitaire'].includes(kind);
 const rise=basket?max(.32,m.z-max(m.base,m.top-.04)):exposed;
 const r=s*(index?clamp(.123*x,.135,.34):kind==='1'?clamp(.135*x,.26,.43):clamp(.135*min(x,y),.15,.43));
 // Single tapered gallery rail and radiused foot, or two narrow
 // bearing wires at different levels on the open designs.
 const rail=min(.43*s,.36*rise),width=min(.19*s,.22*min(x,y));
 let volume=basket?length*.94*1.78*width*rail+area*.52**2*min(.13,.15*rise):
  length*.29*.27*s*(1.52+.1*s);
 const angles=window.prongAngles(g,kind);
 for(const t of angles){
  const [a,b]=window.stoneOutline(g,t);
  const reach=hypot(a*x,b*y),tip=window.pointGuard(g,t);
  const rad=kind==='twin'&&!tip?.68*r:r;
  const w=basket?min(rad,.33*reach,.45*rise):rad;
  const height=rise+(index?clamp(.14*x,.18,.43):.5);
  const post=hypot(.57*reach,height);
  if(tip){
   // V guards cover the point with a post and two short wings.
   volume+=wire(rad,post*.69+1.22*min(x*.55,2.4*rad))
  }else if(kind==='solitaire'){
   // Cathedral shoulder from the band into each raised stem.
   volume+=wire(rad,.82*hypot(height,.85*reach)+hypot(.67*rise,.8+m.span*.28))
  }else if(kind==='tulip'){
   volume+=2*wire(rad*.72,hypot(height,.95*reach))
  }else if(kind==='vintage'){
   volume+=wire(rad*.85,post)+4.5*rad**3
  }else if(basket){
   // Oval prong posts narrow towards the bent tip.
   volume+=wire(w,.72*hypot(rise,.6*reach)+.58*w)
  }else{
   volume+=wire(w*.89,post)+2*w**3
  }
 }
 if(kind==='petal')volume+=wire(.61*r,hypot(length,angles.length*.92*rise));
 if(split)volume+=4*wire(min(.4,.27*m.width),.58*m.span);
 return volume
}

// Integrate a hollow profile as the difference between its outer and
// inner frusta. Each level is [offset, height, fraction of the girdle].
// The two outline axes vary linearly, so Simpson's formula is exact
// on each segment. Profiles simplify the tiny rolls in render.js.
function shell(x,y,area,levels){
 let volume=0,l=levels.at(-1);
 const axis=([d,,k=1],r)=>max(0,r*k+d);
 let a=axis(l,x),b=axis(l,y);
 for(const p of levels){
  const u=axis(p,x),v=axis(p,y);
  volume+=(p[1]-l[1])*(2*(a*b+u*v)+a*v+u*b);
  l=p;a=u;b=v
 }
 return max(0,volume)*area/(6*x*y)
}

function rim(g,m,index,kind,s,x,y,length,area,height){
 const small=min(x,y);
 if(['molten','reef','raw','driftClaw'].includes(kind)){
  // Mean lip and run-out widths of the undulating sections. The pool
  // at a shared shoulder is narrower than an isolated centre rim.
  const w=s*clamp(.42*small,.52,1.21);
  const [body,lip]=({molten:[.93,.37],reef:[1.25,.51],raw:[.78,.18],driftClaw:[.51,.13]})[kind];
  const section=(body+(index?.10:.24))*w+.15;
  return length*section*(height+min(.92,m.crown+.045)*lip)*.85
 }
 const wall=(index?.32:.47)*s;
 if(kind==='half'||kind==='eastWest'){
  // Two partial walls stand on a continuous lower bearing. Add short
  // guards at exposed points beyond the ends of those walls.
  const arc=kind==='half'?.86:.74;
  const guards=window.guardAngles(g).filter(t=>abs(kind==='half'?cos(t):sin(t))<cos(arc-.06));
  const share=min(1,(4*arc+.64*guards.length)/turn);
  const neck=min(.39,.42*height);
  const lower=shell(x,y,area,[[-.3*s,-.24],[0,-.18],[.19*s,neck-.1],[.13*s,neck],[-.12*s,neck]]);
  const caps=shell(x,y,area,[[.03*s,neck],[wall,height-.2],[wall,height+.1],
   [.39*s,height+.22],[0,height+.24],[-.09*s,height+.12],[-.09*s,neck]]);
  return lower+share*caps
 }
 if(kind==='0'||kind==='bezel'){
  const w=min(wall,.34*small),lip=min(.24,.47*m.crown,.57*w);
  // Tapered hollow collet, with a rolled edge above the girdle.
  const base=-.19,neck=height-min(.41,.32*(height-base));
  return shell(x,y,area,[[0,base,.26],[0,base,.64],[.34*w,base+.15,.79],
   [.73*w,neck-.09,.99],[.68*w,neck],[.9*w,height],[.72*w,height+.81*lip],
   [.45*w,height+lip],[0,height+.78*lip],[-.18*w,height-.06],[0,base+.14,.48]])
 }
 let volume=shell(x,y,area,[[-.3*s,-.24],[0,-.18],[wall-.12*s,height-.66],[wall,height-.28],
  [wall,height+.10],[.66*wall,height+.26],[0,height+.22],[-.09*s,height-.08],[-.25*s,0]]);
 // Only the portion of an ornamental rim outside the base wall counts.
 if(kind==='step')volume+=length*.35*s*(.75+.21*height);
 if(kind==='ropeRim'){
  const turns=clamp(Math.round((x+y+1)*2.8),9,36);
  volume+=2*wire(.164*s,hypot(length+turn*.62*s,turns*turn*.15*s))
 }
 if(kind==='scallop'||kind==='sunburst')volume+=length*(kind==='scallop'?.17:.29)*s;
 if(kind==='milgrain'||kind==='3'){
  const fine=kind==='milgrain',path=length+turn*(fine?.54:.88)*s;
  const count=min(fine?(index?84:256):Infinity,max(1,Math.round(path/((fine?.36:.96)*s))));
  const r=min(fine?.184*s:Infinity,path*.495/count);
  // Exposed bead caps and the rolled flange beneath them.
  volume+=count*4*PI*r**3/3*(fine?.55:.72)+length*(fine?.08:.23)*s
 }
 return volume
}

window.settingVolume=function(c,head=0){
 if(c.bare||!c.gems?.length)return {volume:0,items:[]};
 const seats=window.gemMounts(c,head);
 const items=seats.map((m,index)=>{
  const kind=m.kind||(index?head===1?'claw':'bezel':String(head));
  const item={index,kind,volume:0};
  // Flush lips are displaced from the existing band. Channels are
  // integrated as continuous runs below, rather than per-stone boxes.
  if(kind==='flush'||kind==='channel')return item;
  const g=window.settingStone(c.gems[index],m.kind),s=g.mountScale||1;
  const x=g.width/2,y=g.length/2,{length,area}=girdle(g,x,y);
  const split=!index&&head===2;
  const overlap=split?0:clamp((m.width/2+m.across-abs(m.track))/(2*m.across),0,min(1,m.width/(2*m.across)));
  const height=max(.1,m.z-m.base-overlap*max(0,m.top-m.base));
  const prong=(index?kind==='claw'||kind==='six':head===1||kind==='splitClaw'||kind==='splitSix')&&kind!=='driftClaw';
  item.volume=prong?claws(g,m,index,kind,s,x,y,length,area,height):rim(g,m,index,kind,s,x,y,length,area,height);
  // Raised shells use a thin joining plate. Charge only the part
  // beyond the underlying band. Classic baskets already have a foot.
  const plate=prong?['petal','tulip','solitaire','vintage','splitClaw','splitSix'].includes(kind):
   !['molten','reef','raw','driftClaw'].includes(kind);
  if(plate&&(m.supported||m.kind)){
   const edge=kind==='solitaire'?.45:prong||kind==='0'||kind==='bezel'?.68:.96;
   item.volume+=area*edge**2*.35*max(0,1-overlap/edge)
  }
  if(m.manual&&abs(m.track)>.4*m.width)item.volume+=wire(.35,abs(m.track)-.3*m.width);
  return item
 });
 // Match the renderer's channel breaks. Each stone owns half the
 // distance to each neighbour. The exposed lips sit above band stock.
 if(items.some(item=>item.kind==='channel')){
  const row=items.map(o=>o.index).sort((a,b)=>seats[a].angle-seats[b].angle);
  row.forEach((i,j)=>{
   if(items[i].kind!=='channel')return;
   const m=seats[i],top=m.z+min(.25,.9*m.crown);
   let arc=0;
   for(const side of [-1,1]){
    const other=seats[row[j+side]];
    const gap=other&&abs(m.angle-other.angle);
    const end=other?.kind!=='channel'||((m.manual||other.manual)&&gap*m.ro>m.span+other.span+1.5);
    arc+=end?Math.atan2(m.span+.24,top):gap/2
   }
   items[i].volume=2*arc*(m.top+top)/2*(top-m.top)*.48*(c.gems[i].mountScale||1)
  })
 }
 return {volume:items.reduce((v,item)=>v+item.volume,0),items}
}
})();
