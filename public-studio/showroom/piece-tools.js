// Shared by the numeric controls and the drag surface. Each change creates
// a new object so the camera, undo stack and matching piece stay independent.
import {fields,advancedFields,gemWidthField} from './piece-model.js';
import {hashFor,resolvePiece,checkDesign} from './sets.js';

const details=new Set(['size','gemWidth','count']);
const mount=new Set(['turn','mount']);
const bodyLabel={bangle:'Band',earrings:'Pair',nose:'Post',pendant:'Body'};
export function toolsFor(p){
 const basic=fields(p),advanced=advancedFields(p);
 const groups=[];
 const body=[...basic,...advanced].filter(f=>!details.has(f.key)&&!mount.has(f.key));
 if(body.length)groups.push({id:'body',title:bodyLabel[p.type],fields:body});
 groups.push({id:'stone',title:'Stone',fields:p.bare?[]:[...basic,...advanced].filter(f=>details.has(f.key))});
 if(!p.bare)groups.push({id:'mount',title:'Setting',fields:advanced.filter(f=>mount.has(f.key))});
 return groups
}
export const getNumber=(p,field)=>p[field.key]??field.default;
export const unitFor=field=>field.unit??'mm';
export function changeNumber(p,target,key,value){
 const item={...(target?p.mate:p),[key]:value};
 if(key==='size'&&item.gemWidth!==undefined){
  const bounds=gemWidthField(item);
  if(bounds)item.gemWidth=Math.max(bounds.min,Math.min(bounds.max,item.gemWidth))
 }
 return target?{...p,mate:item}:item
}
export function parseNumber(raw,field){
 const input=raw.trim().replace(',','.');
 const integer=field.step===1;
 if(!(integer?/^-?\d+$/:/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/).test(input))
  return {error:integer?'Enter a whole number.':'Enter a number with up to two decimal places.'};
 const n=Number(input);
 if(n<field.min||n>field.max)return {error:field.min+' to '+field.max+' '+unitFor(field)};
 return {n}
}
// One comfortable swipe covers the useful range, with a dead zone so
// that selecting the canvas or starting a pinch does not nudge the design.
export function dragValue(field,initial,dx,width){
 if(Math.abs(dx)<4)return initial;
 const travel=Math.max(180,Math.min(width*.82,420));
 const steps=Math.round((dx-4*Math.sign(dx))/travel*(field.max-field.min)/field.step);
 return Math.max(field.min,Math.min(field.max,Math.round((initial+steps*field.step)*100)/100))
}
export function pieceFile(p){
 const design=hashFor(p);
 if(!design)throw Error('Invalid design');
 return JSON.stringify({format:'ring-studio-jewellery',version:1,design},null,2)
}
export function openPieceFile(text){
 if(typeof text!=='string'||text.length>2048)return null;
 try{
  const data=JSON.parse(text);
  if(data?.format!=='ring-studio-jewellery'||data.version!==1)return null;
  const item=resolvePiece(data.design)?.item;
  if(item&&!checkDesign(item))return item
 }catch{}
 return null
}
