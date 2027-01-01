// A set uses one colourway and two independent sets of measurements.
// Its link is just two validated stock designs. No client data or camera state.
import {pieces,defaultPiece,pieceToken,readPiece,validatePiece,accentInfo,centreCount,toRing,weight} from './piece-model.js';
import {pieceMeshes,pieceBodyVolume,pieceSettingsVolume} from './piece-mesh.js';

const partnerType={pendant:'earrings',earrings:'pendant'};
const colourKeys=['metal','karat','finish','cut','stone','setting','accent'];
export const canPair=p=>Object.hasOwn(partnerType,p?.type)&&Object.hasOwn(pieces[partnerType[p.type]].styles,p.style);
export function pair(p,other){
 if(!canPair(p))return null;
 const type=partnerType[p.type];
 const mate={...(other?.style===p.style&&other?.type===type?other:defaultPiece(type,p.style))};
 if(mate.cut!==p.cut)delete mate.gemWidth;
 for(const key of colourKeys)if(p[key]!==undefined)mate[key]=p[key];
 delete mate.mate;
 return {...p,mate}
}
export function single(p){
 const {mate,...item}=p;
 return item
}
export function checkDesign(p){
 if(!p)return 'Choose a design.';
 const message=validatePiece(p);
 if(message||!p.mate)return message;
 const q=p.mate;
 if(!canPair(p)||q.mate||q.style!==p.style||q.type!==partnerType[p.type]||colourKeys.some(k=>p[k]!==q[k]))
  return 'Choose matching designs, metals and stones.';
 return validatePiece(q)
}
export function hashFor(p){
 if(checkDesign(p))return null;
 return p.mate?'set='+pieceToken(p)+'~'+pieceToken(p.mate):'piece='+pieceToken(p)
}
export function resolvePiece(hash){
 if(typeof hash!=="string")return null;
 if(Object.hasOwn(pieces,hash))return {type:hash};
 const set=hash.startsWith('set=');
 if(!set&&!hash.startsWith('piece='))return null;
 if(hash.length<=261){
  const parts=hash.slice(set?4:6).split('~');
  if(parts.length===(set?2:1)){
   const item=readPiece(parts[0]);
   if(item){
    if(set)item.mate=readPiece(parts[1]);
    if((!set||item.mate)&&!checkDesign(item))return {type:item.type,item}
   }
  }
 }
 return {invalid:true}
}

export const units=p=>p.type==='earrings'?2:1;
export const members=p=>p.mate?[single(p),p.mate]:[p];
export const gemCount=p=>members(p).reduce((n,item)=>n+centreCount(item)+accentInfo(item).count,0);
const estimates=new Map();
function estimate(p){
 const key=pieceToken(p);
 if(!key)throw Error('Invalid dimensions');
 if(estimates.has(key))return estimates.get(key);
 const {cfg,v}=toRing(p);
 const w=weight(p,pieceBodyVolume(p,cfg,v),pieceSettingsVolume(p,cfg,v));
 if(!w)throw Error('Invalid weight');
 if(estimates.size>=48)estimates.delete(estimates.keys().next().value);
 estimates.set(key,w);
 return w
}
export function metric(p){
 if(checkDesign(p))throw Error('Invalid design');
 const parts=members(p).map(estimate);
 const value={...parts[0],parts};
 if(p.mate)for(const key of ['band','setting','total','finished'])value[key]+=parts[1][key];
 return value
}

function geometry(p,quick){
 const {cfg,v}=toRing(p);
 return pieceMeshes(p,cfg,v,quick)
}
export function scene(p,quick=false){
 if(!p.mate)return geometry(p,quick);
 const pendant=geometry(p.type==='pendant'?p:p.mate,quick);
 const pair=geometry(p.type==='earrings'?p:p.mate,quick);
 // Keep true relative scale, separate the pair at the centreline and
 // preserve natural spacing even for the widest asymmetric shapes.
 let half=0,inner=Infinity,span=0;
 for(const mesh of pendant)for(const a of mesh.p){
  half=Math.max(half,Math.abs(a[0]));span=Math.max(span,Math.abs(a[1]))
 }
 for(const mesh of pair){
  const sign=mesh.pairSide===1?-1:1;
  for(const a of mesh.p)inner=Math.min(inner,sign*a[0])
 }
 const gap=Math.max(3,half*.35);
 for(const mesh of pair){
  const dx=(mesh.pairSide===1?-1:1)*(half+gap-inner);
  for(const a of mesh.p){a[0]+=dx;a[1]+=span*.18}
 }
 return [...pendant,...pair]
}

// Side elevation. Turning a camera around the whole set would place the
// pieces in front of one another. Turn each one about its own vertical axis
// and lay the resulting profiles out at their actual millimetre scale.
export function profileScene(p,quick=false){
 const meshes=members(p).flatMap(item=>geometry(item,quick));
 const groups=[];
 for(const mesh of meshes){
  const part=groups[mesh.pairSide||0]??={left:Infinity,right:-Infinity,near:-Infinity,far:Infinity};
  for(const [x,,z] of mesh.p){
   // At a quarter turn the old Z extent sets the new width.
   part.left=Math.min(part.left,-z);part.right=Math.max(part.right,-z);
   part.near=Math.max(part.near,x);part.far=Math.min(part.far,x)
  }
 }
 const row=[groups[1],groups[0],groups[2]].filter(Boolean);
 // Reserve extra space for the projected edges of particularly deep pieces.
 const gap=Math.max(3,...row.map(g=>Math.max((g.right-g.left)*.22,(g.near-g.far)*.16)));
 const width=row.reduce((sum,g)=>sum+g.right-g.left,0)+(row.length-1)*gap;
 let cursor=-width/2;
 for(const g of row){
  g.dx=cursor-g.left;g.dz=-(g.near+g.far)/2;
  cursor+=g.right-g.left+gap
 }
 for(const mesh of meshes){
  const {dx,dz}=groups[mesh.pairSide||0];
  for(const a of mesh.p){
   const x=a[0],nx=a[3];
   a[0]=dx-a[2];a[2]=x+dz;
   a[3]=-a[5];a[5]=nx
  }
  // Seat materials can be shared by cached heads. Rotate the reflected
  // light without changing the next front view.
  if(mesh.mat.gem)mesh.mat={...mesh.mat,angle:(mesh.mat.angle??0)+Math.PI/2}
 }
 return meshes
}
