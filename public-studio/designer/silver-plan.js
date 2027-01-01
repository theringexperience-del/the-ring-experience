// Sterling ring planner. All dimensions are mm and all masses are g. No
// gemstone, solder, setting or casting system is inferred from a photograph.
(()=>{
'use strict';
// Gem & Jewellery Skill Council of India, Jewellery Designer CAD, §3.5.2
// https://gjsci.org/handbook-pdfs/PH_English_Jewellery%20Designer%20CAD_G%26JQ2303_V3.pdf#page=127
const density=10.36, grams=density/1000; // g/cm³, g/mm³
const {PI,abs,max,min}=Math;
const inRange=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const invalid=reason=>({ok:false,reason});
const profiles=['flat','round','knife'];
const styles=['classic','taper','dome','ridge','twist','wave','double','chevron','signet','rope','flow','melt','tide','pebble'];

// At an angular station, integrate radius × area in the plane of the
// section. The profile follows the same two contours as the 3D preview.
// The first moment accounts for a crest's extra distance from the bore.
const N=48;
const slice=()=>({y:new Float64Array(N+1),lo:new Float64Array(N+1),hi:new Float64Array(N+1)});
const moment=(lo,hi)=>hi>lo?(hi*hi-lo*lo)/2:0;
function section(out,model,points,a,f,side){
 const {y,lo,hi}=out;
 let net=0,inner=Infinity,outer=0;
 for(let i=0;i<=N;i++){
  const p=points[i];
  y[i]=model.lateral(f,p.y,side);
  lo[i]=model.radius(a,f,p.y,p.bottom,side);
  hi[i]=max(lo[i],model.radius(a,f,p.y,p.top,side));
  inner=min(inner,lo[i]);outer=max(outer,hi[i]);
  if(!i)continue;
  // Integrate each pair of straight edges exactly.
  const l=lo[i-1],h=hi[i-1],L=lo[i],H=hi[i];
  net+=(y[i]-y[i-1])*(h*h+h*H+H*H-l*l-l*L-L*L)/6;
 }
 out.net=net;out.inner=inner;out.outer=outer;
 out.stock=(y[N]-y[0])*moment(inner,outer);
}

// Rails can cross or become a single band at the palm. Subtract shared
// metal once. A gap between them contains no metal.
function overlap(a,b){
 let y=max(a.y[0],b.y[0]),end=min(a.y[N],b.y[N]);
 if(end<=y||min(a.outer,b.outer)<=max(a.inner,b.inner))return 0;
 let i=1,j=1,net=0;
 while(y<end){
  while(i<N&&a.y[i]<=y)i++;
  while(j<N&&b.y[j]<=y)j++;
  const next=min(a.y[i],b.y[j]),mid=(y+next)/2;
  const u=(mid-a.y[i-1])/(a.y[i]-a.y[i-1]),v=(mid-b.y[j-1])/(b.y[j]-b.y[j-1]);
  const lo=max(a.lo[i]*u+a.lo[i-1]*(1-u),b.lo[j]*v+b.lo[j-1]*(1-v));
  const hi=min(a.hi[i]*u+a.hi[i-1]*(1-u),b.hi[j]*v+b.hi[j-1]*(1-v));
  net+=(next-y)*moment(lo,hi);
  y=next;
 }
 return net;
}

function contribution(out,model,points,a,f,left,right){
 if(!model.paired||f.rails===1){
  section(out,model,points,a,f,0);
  return
 }
 section(left,model,points,a,f,-1);
 section(right,model,points,a,f,1);
 const width=max(0,min(left.y[N],right.y[N])-max(left.y[0],right.y[0]));
 const common=width*moment(max(left.inner,right.inner),min(left.outer,right.outer));
 out.net=left.net+right.net-(common?overlap(left,right):0);
 out.stock=left.stock+right.stock-common
}
function volumes(model,shaped,c,quick){
 const left=slice(),right=slice(),out=slice();
 const points=Array.from({length:N+1},(_,i)=>{
  const b=PI*(i/N-.5),[y,top]=model.point(b);
  return {y,top,bottom:model.point(PI-b)[1]};
 });
 // Baseline uses the original quadrature. Never charge the extra error
 // from changing a numerical sampling grid to the first brush stroke.
 const steps=shaped?80:1,delta=(PI-model.stop)/steps;
 let net=0,stock=0;
 for(let i=0;i<steps;i++)for(const direction of [-1,1]){
  const a=direction*(model.stop+(i+.5)*delta),f=model.at(a);
  if(f.cut)f.cut=null;
  contribution(out,model,points,a,f,left,right);
  net+=out.net;stock+=out.stock
 }
 net*=delta;stock*=delta;
 if(c){
  // Integrate only changed sections on the finer grid. The same local
  // section before and after displacement gives the volume difference.
  const detail=Array.from({length:N+1},(_,i)=>{
   const y=Math.sin(PI*(i/N-.5)),[top,bottom]=window.Sculpt.across(c,y);
   return {y,top,bottom}
  });
  const n=quick?128:256,d=(PI-model.stop)/n;
  for(let i=0;i<n;i++)for(const direction of [-1,1]){
   const a=direction*(model.stop+(i+.5)*d),f=model.at(a);
   if(!f.cut)continue;
   contribution(out,model,detail,a,f,left,right);
   const editedNet=out.net,editedStock=out.stock;
   f.cut=null;
   contribution(out,model,detail,a,f,left,right);
   net+=(editedNet-out.net)*d;
   stock+=(editedStock-out.stock)*d
  }
 }
 return {net,stock}
}

window.silverPlan=function(c,v=0,options={}){
 if(!c||c.metal!=='silver')return invalid('metal');
 const {width,thickness,diameter}=c;
 const limits=window.bandMeasurements;
 if(!limits)return invalid('geometry');
 if(!inRange(width,...limits.width)||!inRange(thickness,...limits.thickness)||!inRange(diameter,...limits.diameter))return invalid('dimensions');
 if(c.sculpt!=null&&!window.Sculpt?.valid(c.sculpt))return invalid('sculpt');
 if(c.zones!=null&&!window.validZones?.(c.zones))return invalid('zones');
 if(!Number.isInteger(v)||v<0||v>3||!profiles.includes(c.profile)||!styles.includes(c.style??'classic'))return invalid('design');
 if(c.widthCurve!=null&&(!Array.isArray(c.widthCurve)||c.widthCurve.length!==32||!c.widthCurve.every(n=>inRange(n,.5,1.9))))return invalid('outline');
 if(c.outline!=null&&(!Array.isArray(c.outline)||c.outline.length!==9||!c.outline.every(n=>inRange(n,.45,2.6))))return invalid('outline');
 if(c.flare!=null&&!inRange(c.flare,.55,2.2)||c.sweep!=null&&!inRange(c.sweep,-4,4))return invalid('outline');
 const hasStones=!c.bare&&!!c.gems?.length;
 if(hasStones&&(!Array.isArray(c.gems)||!c.gems.every(g=>inRange(g?.width,1,18)&&inRange(g?.length,1,18))))return invalid('stones');
 const allowance=options?.allowance??c.allowance??10;
 const mounting=hasStones?(options?.mounting??c.mounting??0):0;
 const assay=options?.assay??c.assay??999;
 if(!inRange(allowance,0,100))return invalid('allowance');
 if(!inRange(mounting,0,100))return invalid('mounting');
 if(![999,999.9,1000].includes(assay))return invalid('assay');
 if(typeof window.bandSweep!=='function')return invalid('geometry');
 const style=c.style??'classic',variant=hasStones?v:0;
 const patterned=!!(variant||style!=='classic'||c.outline||c.widthCurve||c.nestCurve||c.sweep||(c.flare!=null&&c.flare!==1)||window.hasZones(c));
 const painted=window.hasSculpt?.(c),shaped=patterned||!!painted;
 const volume=volumes(window.bandSweep(c,variant),patterned,painted?c:null,!!options?.quick);
 // Nominal neutral-line length only. Check wide bands on a matching sizer.
 // https://www.riogrande.com/globalassets/ringblanksizingguidepdf.pdf
 const length=shaped?null:PI*(diameter+thickness);
 const band=volume.net*grams;
 // Shaped stock assumes forming close to the pattern before profiling.
 // Sheet offcuts, supports, sprues and a particular shop's losses are
 // unknown. Check a trial before issuing stock for a shaped design.
 const stock=shaped?max(band,volume.stock*grams):width*thickness*length*grams;
 if(!Number.isFinite(stock)||!(band>0)||band>stock+1e-7)return invalid('geometry');
 const extra=stock*allowance/100;
 // A measured mounting is additional sterling, already weighed. The
 // editable reserve is on band stock alone. Alloy inputs describe making
 // an equivalent charge from the stated silver assay plus pure copper.
 const total=stock+extra+mounting,fine=total*925/assay,copper=total-fine;
 return {ok:true,reason:null,band,stock,allowance,extra,mounting,total,fine,copper,assay,length,shaped,hasStones,
  needsMounting:hasStones&&mounting===0,density};
};
})();
