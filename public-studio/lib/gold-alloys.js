export const markedFineness = {9:375, 10:417, 14:585, 18:750, 22:916};
// Relative parts of the non-gold portion. Scale the colour mix to the selected fineness.
export const additions = {
  yellow: {
    9: {Silver:42.5, Copper:20}, 10: {Silver:52, Copper:6.3},
    14: {Silver:30, Copper:11.7}, 18: {Silver:15, Copper:10},
    22: {Silver:5, Copper:2, Zinc:1.3}
  },
  rose: {
    9: {Silver:20, Copper:42.5}, 10: {Silver:20, Copper:38.3},
    14: {Silver:9, Copper:32.5}, 18: {Silver:4.5, Copper:20.5},
    22: {Copper:1}
  }
};

// Use the same weight fractions as Gold Mix. Approximate specific volume
// as the sum of the components' specific volumes weighted by mass.
// Element densities in g/cm³ from lib/metal.js and
// https://periodic-table.rsc.org/element/30/zinc
const densities={Silver:10.5,Copper:8.96,Zinc:7.134};
export function alloyPlan(c,reference,override){
  if(!reference?.ok || c.metal==='silver')return reference;
  const k=c.karat;
  if(!Object.hasOwn(markedFineness,k))return {ok:false,reason:'karat'};
  const fine=c.goldStandard==='marked'?markedFineness[k]/1000:k/24;
  // Without a supplier density, white gold uses the calculator's neutral
  // 50:50 density proxy. This is not a recipe for making white gold.
  const parts=c.metal==='red'?{Copper:1}:c.metal==='white'?{Silver:1,Copper:1}:additions[c.metal]?.[k];
  if(!parts)return {ok:false,reason:'metal'};
  let volume=0,sum=0;
  for(const [metal,m] of Object.entries(parts)){volume+=m/densities[metal];sum+=m}
  const density=override??1/(fine/19.32+(1-fine)*volume/sum);
  if(!Number.isFinite(density)||density<1||density>25)return {ok:false,reason:'density'};
  // Apply the conversion to the two shank volumes only. A previously
  // weighed sterling mounting has no bearing on the selected gold alloy.
  const ratio=density/reference.density;
  const {allowance,length,shaped,hasStones}=reference;
  const band=reference.band*ratio,stock=reference.stock*ratio;
  const extra=stock*allowance/100,total=stock+extra;
  return {ok:true,band,stock,extra,total,density,allowance,length,shaped,hasStones,
    fine:total*fine,mounting:0,needsMounting:hasStones,proxy:c.metal==='white'&&override==null}
}
