// Dimensions in mm. Both earrings share dimensions, materials and gemstone sizes.
// Keep the shared format independent of customer records and ring drafts.
import {alloyPlan} from '../lib/gold-alloys.js';

// Coordinated settings share a motif and colourway. The earring mounting and
// default stone sizes are independent so a pendant can have a larger centre.
const matching={
 lotus:'Lotus',halo:'Halo',cascade:'Cascade',leaf:'Tea leaf',wave:'Tide',
 compass:'Compass',moon:'Crescent',heart:'Heart',lantern:'Lantern',knot:'Infinity'
};
export const pieces={
 bangle:{name:'Bangles',styles:{round:'Round',oval:'Oval',cuff:'Open cuff'}},
 earrings:{name:'Earrings',styles:{stud:'Studs',drop:'Drops',hoop:'Hoops',...matching,fan:'Peacock'}},
 nose:{name:'Nose studs',styles:{straight:'Straight',bend:'L bend',screw:'Screw'}},
 pendant:{name:'Pendants',styles:{solo:'Solitaire',circle:'Circle',bar:'Bar',...matching,sun:'Sunburst'}}
};
export const stones={
 sapphire:{name:'Blue sapphire',color:'#174ea9'},
 diamond:{name:'Diamond',color:'#e8eef4'},
 ruby:{name:'Ruby',color:'#bd163f'},
 emerald:{name:'Emerald',color:'#118965'},
 topaz:{name:'Blue topaz',color:'#48bada'},
 pink:{name:'Pink sapphire',color:'#de6995'},
 yellow:{name:'Yellow sapphire',color:'#e5ac29'},
 amethyst:{name:'Amethyst',color:'#8745b3'},
 garnet:{name:'Garnet',color:'#7f142b'},
 aquamarine:{name:'Aquamarine',color:'#9cdce3'}
};
export const cuts={round:'Round',oval:'Oval',pear:'Pear',emerald:'Emerald'};
const widthRatio={round:1,oval:.75,pear:2/3,emerald:.72};
const has=(options,key)=>typeof key==='string'&&Object.hasOwn(options,key);
const autoWidth=p=>Math.round(p.size*widthRatio[p.cut]*100)/100;
export const stoneWidth=p=>p.gemWidth??autoWidth(p);
export const centreCount=p=>p.type==='bangle'?(p.bare?0:p.count??1):p.type==='earrings'?2:1;
export const profiles={round:'Round',flat:'Flat',half:'Domed'};

// Inactive dimensions are placeholders only. Links omit them, so a
// measurement from an earlier design never travels with a new style.
const defaults={
 round:{diameter:60,width:3,thickness:1.8,size:6,cut:'oval'},
 oval:{diameter:62,width:3.5,thickness:1.8,size:6,cut:'emerald',stone:'emerald',metal:'rose'},
 cuff:{diameter:60,width:4,thickness:2,size:6,stone:'topaz',metal:'silver'},
 stud:{post:10,gauge:.8,size:4,setting:'claw'},
 drop:{post:10,gauge:.8,size:6,cut:'pear',stone:'ruby',setting:'claw'},
 hoop:{post:10,gauge:.8,size:4,diameter:16,stone:'diamond'},
 straight:{post:6,gauge:.8,size:2.5,stone:'diamond'},
 bend:{post:6,gauge:.8,size:2.5,stone:'ruby',metal:'rose',setting:'claw'},
 screw:{post:6,gauge:.8,size:2.5},
 solo:{size:8,cut:'pear',setting:'claw'},
 circle:{diameter:16,gauge:1.2,size:8,stone:'emerald'},
 bar:{diameter:20,width:6,thickness:1.2,size:5,cut:'emerald',metal:'rose',stone:'garnet'}
};
const families={
 // Centre size in earrings and pendant, stock width, then a colourway.
 lotus:[4.5,6.5,1,{stone:'sapphire'}],
 halo:[5,8,.95,{cut:'oval',stone:'ruby',setting:'claw'}],
 cascade:[6,9,.95,{cut:'pear',stone:'sapphire',setting:'claw',length:3}],
 leaf:[5,7,1.1,{cut:'pear',stone:'emerald',length:6}],
 wave:[4,6,1.35,{stone:'topaz',metal:'rose'}],
 compass:[4.5,6,.9,{cut:'emerald',stone:'emerald'}],
 moon:[4,6,1.25,{stone:'diamond',accent:'sapphire'}],
 heart:[4.5,6.5,1.15,{stone:'ruby',metal:'rose',cut:'pear'}],
 lantern:[5,8,.95,{stone:'aquamarine',cut:'emerald',length:4}],
 knot:[4,6,1.2,{stone:'pink',metal:'rose',length:5}],
 sun:[5,7,1.05,{stone:'garnet'}],
 fan:[5,7,.95,{stone:'emerald',cut:'pear',length:5}]
};
export const isMotif=p=>has(families,p.style);
const accents={lotus:6,halo:12,cascade:2,leaf:3,compass:4,moon:1,lantern:2,sun:8,fan:5};
export function accentInfo(p){
 if(!has(accents,p.style))return {count:0,size:0,stone:null};
 const {style,size}=p;
 const diameter=style==='cascade'?Math.max(2,size*.52):
  style==='moon'?Math.max(1.6,size*.43):
  style==='halo'?Math.max(1,size*.24):
  style==='lotus'?Math.max(1,size*.21):Math.max(1.1,size*.27);
 return {count:accents[style]*(p.type==='earrings'?2:1),size:Math.round(diameter*100)/100,stone:p.accent}
}
export function defaultPiece(type='bangle',style){
 if(!has(pieces,type))type='bangle';
 const styles=pieces[type].styles;
 if(!has(styles,style))style=Object.keys(styles)[0];
 let options=defaults[style];
 if(has(families,style)){
  const [earring,pendant,width,colourway]=families[style];
  options={size:type==='earrings'?earring:pendant,width,...(has(accents,style)?{accent:'diamond'}:{}),...colourway}
 }
 return {type,style,diameter:16,width:3,thickness:1.5,post:10,gauge:.8,
  cut:'round',stone:'sapphire',setting:'bezel',metal:'yellow',karat:18,finish:'polished',
  mount:100,turn:0,...(type==='bangle'?{count:1,profile:'round',bare:false}:{}),
  ...(style==='bend'?{tail:3.7}:style==='screw'?{coil:1.8}:{}),
  ...options}
}
const field=(key,label,min,max,step=.1)=>({key,label,min,max,step});
export function gemWidthField(p){
 if(p.cut==='round')return null;
 const min=Math.max(1,Math.ceil(p.size*50)/100);
 return {...field('gemWidth','Stone width',min,p.size),default:autoWidth(p),unit:'mm'}
}
const mount={...field('mount','Setting scale',75,135,1),default:100,unit:'%'};
const turn={...field('turn','Stone rotation',-180,180,1),default:0,unit:'°'};
const count={...field('count','Stone count',1,7,1),default:1,unit:''};
const tail={...field('tail','Tail length',2,7),default:3.7,unit:'mm'};
const coil={...field('coil','Coil radius',1.3,2.6),default:1.8,unit:'mm'};
export function advancedFields(p){
 if(p.bare)return [];
 const list=[gemWidthField(p),mount,turn];
 if(p.type==='bangle')list.push(count);
 if(p.style==='bend')list.push(tail);
 if(p.style==='screw')list.push(coil);
 return list.filter(Boolean)
}
// Tangential and vertical spans after turning a stone. The corners of
// an emerald cut project beyond its length when turned diagonally.
export function stoneSpan(p){
 const w=stoneWidth(p),l=p.size;
 if(!p.turn||p.cut==='round')return [w,l];
 const a=p.turn*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
 // The broad shoulder of a pear projects farther than the tip side.
 // On that half of the pear the lower contour is an ellipse centred
 // 0.26 radii below the origin. Its support also encloses the tip.
 const span=(x,y)=>p.cut==='emerald'?Math.max(x+.66*y,.66*x+y):
  p.cut==='pear'?.26*y+Math.hypot(x,.74*y):Math.hypot(x,y);
 return [span(w*c,l*s),span(w*s,l*c)]
}
export function fields(p){
 if(!has(pieces,p?.type)||!has(pieces[p.type].styles,p.style))return [];
 const size=(min,max)=>field('size',p.cut==='round'?'Stone diameter':'Stone length',min,max);
 const gauge=(min,max)=>field('gauge','Wire diameter',min,max,.05);
 const post=(min,max)=>field('post','Post length',min,max);
 if(isMotif(p)){
  const earrings=p.type==='earrings',out=[earrings?size(3,9):size(4,14),field('width','Metal width',.75,1.75,.05)];
  if(families[p.style][3].length)out.push(field('length',p.style==='cascade'?'Link length':'Extension',2,10));
  if(earrings)out.push(post(6,14),gauge(.6,1.2));
  return out
 }
 switch(p.type){
  case 'bangle':return [size(2,12),
   field('diameter',p.style==='round'?'Inside diameter':'Inside width',45,85,.5),
   field('width','Band width',1.5,12),field('thickness','Band thickness',1,5)];
  case 'earrings':
   return p.style==='hoop'?[size(2,8),field('diameter','Inside width',10,36,.5),post(6,14),gauge(.6,.85)]:
    [size(2,10),post(6,14),gauge(.6,1.2)];
  case 'nose':return [size(1.5,4.5),post(4,10),gauge(.5,1)];
  case 'pendant':
   if(p.style==='circle')return [size(3,16),field('diameter','Inside diameter',8,40,.5),gauge(.8,2.5)];
   if(p.style==='bar')return [size(3,16),field('diameter','Bar length',12,50,.5),
    field('width','Bar width',3,14),field('thickness','Bar thickness',.8,3)];
   return [size(3,16)]
 }
}

const metalOK=p=>['silver','yellow','rose','white'].includes(p.metal)&&[9,14,18,22].includes(p.karat);
export function validatePiece(p){
 const dimensions=fields(p);
 if(!dimensions.length)return 'Choose a jewellery style.';
 if(!metalOK(p))return 'Choose a metal and gold purity.';
 if(!['polished','satin','hammered'].includes(p.finish))return 'Choose a finish.';
 if(!['bezel','claw'].includes(p.setting))return 'Choose a setting.';
 if(!has(stones,p.stone)||!has(cuts,p.cut))return 'Choose a stone and cut.';
 if(has(accents,p.style)&&!has(stones,p.accent))return 'Choose an accent stone.';
 for(const {key,label,min,max} of dimensions){
  const value=p[key];
  if(!Number.isFinite(value)||value<min||value>max)return label+' must be between '+min+' and '+max+' mm.';
  if(Math.round(value*100)/100!==value)return 'Use up to two decimal places for '+label.toLowerCase()+'.'
 }
 if(p.bare!==undefined&&typeof p.bare!=='boolean'||p.bare&&p.type!=='bangle')return 'Choose a bangle for a plain band.';
 if(p.profile!==undefined&&(p.type!=='bangle'||!has(profiles,p.profile)))return 'Choose a band profile.';
 if(p.gemWidth!==undefined&&p.cut==='round')return 'A round stone uses its diameter for both measurements.';
 if(p.count!==undefined&&p.type!=='bangle')return 'Stone count is adjustable on bangles.';
 if(p.tail!==undefined&&p.style!=='bend'||p.coil!==undefined&&p.style!=='screw')return 'Choose the matching post style.';
 for(const {key,label,min,max,step,unit} of advancedFields({...p,bare:false})){
  const value=p[key];
  if(value===undefined)continue;
  if(!Number.isFinite(value)||value<min||value>max||
    (step===1?!Number.isInteger(value):Math.round(value*100)/100!==value))
   return label+' must be between '+min+' and '+max+unit+'.'
 }
 if(p.style==='hoop'&&p.post>p.diameter)return 'Shorten the post or increase the hoop width.';
 if(p.style==='circle'&&p.diameter-p.size<1.5-1e-8)
  return 'Leave at least 1.5 mm between the stone length and the inside diameter.';
 if(p.style==='bar'){
  const [w,l]=stoneSpan(p);
  if(p.diameter-l<2-1e-8)return 'Make the bar at least 2 mm longer than the stone.';
  if(p.width-w<1-1e-8)return 'Make the bar at least 1 mm wider than the stone.'
 }
 return ''
}

// Supply the familiar head builder with its reference seat. The circular
// shank is discarded and never enters the dimensions or metal estimate.
export function toRing(p){
 const width=stoneWidth(p),stone=stones[p.stone];
 const base=Math.max(.62,Math.min(1,width/4)),factor=(p.mount??100)/100;
 const scale=factor<1?base+(factor-1)*Math.min(base,4*(base-.6)):base*factor;
 return {v:p.setting==='claw'?1:0,cfg:{
  diameter:17.3,width:2.4,thickness:1.5,style:'classic',profile:'round',bare:!!p.bare,turn:0,
  finish:p.finish,metal:p.metal,karat:p.karat,
  gems:p.bare?[]:[{name:stone.name,color:stone.color,shape:p.cut,width,length:p.size,
   ...(p.turn?{angle:(p.turn+360)%360}:{}),mountScale:scale,
   ...(factor!==1&&p.setting==='bezel'?{wall:factor*Math.min(.47*base,.17*width)}:{})}]
 }}
}

// The body and setting volumes already include both earrings for a pair.
// Use the studio's sterling density and Gold Mix conversion, with no rounding
// until display. For white gold the density is the studio's proxy.
export function weight(p,bodyVolume,settingVolume){
 if(!p||!metalOK(p)||![bodyVolume,settingVolume].every(v=>Number.isFinite(v)&&v>=0))return null;
 const silver=10.36;
 const plan=alloyPlan({metal:p.metal,karat:p.karat},{
  ok:true,density:silver,allowance:10,band:bodyVolume*silver/1000,stock:bodyVolume*silver/1000,hasStones:!p.bare
 });
 if(!plan.ok)return null;
 const {band,density}=plan,setting=settingVolume*density/1000;
 const finished=band+setting,total=finished*(1+plan.allowance/100);
 return Number.isFinite(total)?{band,setting,finished,total,density}:null
}

// Versioned, canonical ASCII. No arbitrary strings, labels, prices or
// unvalidated JSON objects are deserialised. Dimensions are hundredths of mm.
const keys=['type','style','cut','stone','setting','metal','karat','finish'];
export function pieceToken(p){
 if(validatePiece(p))return null;
 const extra=has(accents,p.style)?[p.accent]:[];
 const base=[...keys.map(k=>p[k]),...extra,...fields(p).map(f=>Math.round(p[f.key]*100))];
 // Keep all stock links, including old QR codes and thumbnail cache
 // keys, byte-identical. A zero width represents automatic proportions.
 const defaults=(p.mount??100)===100&&!p.turn&&p.gemWidth===undefined&&
  !p.bare&&(p.count??1)===1&&(p.profile??'round')==='round'&&
  (p.tail??3.7)===3.7&&(p.coil??1.8)===1.8;
 if(defaults)return ['j1',...base].join('.');
 const edits=[p.mount??100,(p.turn??0)+180,Math.round((p.gemWidth??0)*100)];
 if(p.type==='bangle')edits.push(p.count??1,p.profile??'round',p.bare?1:0);
 if(p.style==='bend')edits.push(Math.round((p.tail??3.7)*100));
 if(p.style==='screw')edits.push(Math.round((p.coil??1.8)*100));
 return ['j2',...base,...edits].join('.')
}
export function readPiece(token){
 if(typeof token!=='string'||token.length>128||!/^j[12]\.[a-z0-9.]+$/.test(token))return null;
 const [version,type,style,cut,stone,setting,metal,karat,finish,...values]=token.split('.');
 if(!has(pieces,type)||!has(pieces[type].styles,style))return null;
 const p={...defaultPiece(type,style),cut,stone,setting,metal,karat:Number(karat),finish};
 if(has(accents,style))p.accent=values.shift();
 const dims=fields(p);
 if(version==='j2'){
  const edits=values.splice(dims.length);
  p.mount=Number(edits.shift());p.turn=Number(edits.shift())-180;
  const width=edits.shift();
  if(width!=='0')p.gemWidth=Number(width)/100;
  if(type==='bangle'){
   p.count=Number(edits.shift());p.profile=edits.shift();p.bare=edits.shift()==='1'
  }
  if(style==='bend')p.tail=Number(edits.shift())/100;
  if(style==='screw')p.coil=Number(edits.shift())/100;
  if(edits.length)return null
 }
 if(values.length!==dims.length||values.some(v=>!/^\d{1,4}$/.test(v)))return null;
 dims.forEach(({key},i)=>p[key]=Number(values[i])/100);
 return pieceToken(p)===token?p:null
}
