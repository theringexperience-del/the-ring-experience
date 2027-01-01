// Convert the same seat volumes used by the editor and sizing worker.
// Band stock already includes profiling waste. Settings are additional
// metal. Reserve applies only to metal being made, never a weighed part.
(()=>{
'use strict';
const cache=new WeakMap();
window.ringMetal=function(c,head,reference,density,measured,sample){
 const silver=c.metal==='silver';
 const volume=reference||window.silverPlan(silver?c:{...c,metal:'silver',mounting:0},head);
 const plan=window.alloyPlan(c,volume,density);
 if(!plan?.ok)return plan;
 const fixed=plan.hasStones?(measured??(plan.mounting||null)):null;
 if(fixed!=null&&(!Number.isFinite(fixed)||fixed<0||fixed>100))return {ok:false,reason:'mounting'};
 const weighed=fixed!=null;
 let settings=[],mounting=fixed||0;
 if(plan.hasStones&&!weighed){
  // The editor already keys this immutable volume object by full design
  // geometry. Keep repeated reads cheap while dragging. Never cache mass,
  // as changing the alloy can reuse exactly the same volume.
  let seats=cache.get(volume);
  if(!seats){
   seats=window.settingVolume(c,head);
   if(seats.items.length!==c.gems.length||seats.items.some(s=>!Number.isFinite(s.volume)||s.volume<0))
    return {ok:false,reason:'mounting'};
   cache.set(volume,seats)
  }
  settings=seats.items.map(({index,kind,volume})=>({index,kind,mass:volume*plan.density/1000}));
  mounting=seats.volume*plan.density/1000
 }
 // For an identical repeat, retain the design's stock-to-profile ratio.
 // A sample calibrates the band only. It is not metal supplied for this ring.
 if(sample!=null&&(!Number.isFinite(sample)||sample<.001||sample>5000))return {ok:false,reason:'sample'};
 const band=sample??plan.band,stock=plan.stock*(band/plan.band);
 const extra=(stock+(weighed?0:mounting))*plan.allowance/100;
 const total=stock+extra+mounting,finished=band+mounting;
 const fine=total*plan.fine/plan.total;
 return {...plan,band,stock,settings,mounting,weighed,extra,total,finished,fine,
  ...(silver?{copper:total-fine}:{}),needsMounting:false}
}
})();
