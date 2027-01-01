export const RingSettings=(()=>{
 const items=[
  ['flush',0,'Flush setting','The stone sits level with the band. Try a small round stone on a wider band.'],
  ['channel',0,'Channel setting','Two rails hold a row of stones. Use matching sizes for a continuous line.'],
  ['solitaire',1,'Solitaire','One centre stone in a raised basket. Choose this alone for a classic solitaire.'],
  ['molten',0,'Molten rim','A rippled rim of polished metal wraps around the stone.'],
  ['driftClaw',1,'Organic claws','Rounded, uneven claws flow from the band.'],
  ['reef',0,'Reef cluster','Soft pools of metal join the stones. Add smaller stones on either side.'],
  ['raw',0,'Freeform setting','A broken, uneven rim follows the stone. Try an irregular outline.'],
  ['0',0,'Full bezel','A continuous metal rim frames the centre stone.'],
  ['half',0,'Half bezel','Two curved edges hold the stone, leaving the sides open.'],
  ['step',0,'Stepped bezel','A second level frames the inner rim.'],
  ['eastWest',0,'Side bezel','Two arcs frame the sides. Guards protect pointed ends.'],
  ['ropeRim',0,'Rope bezel','Twisted wire follows the outline of the rim.'],
  ['scallop',0,'Scalloped bezel','Small curves break up the outer edge of the rim.'],
  ['1',1,'Claw basket','An open basket lifts the stone above the band.'],
  ['six',1,'Six claws','Six evenly spaced tips trace the outline of the stone.'],
  ['compass',1,'Compass claws','Four points follow the long and short axes of the stone.'],
  ['twin',1,'Double claws','Paired claws frame the stone. Pointed ends have separate guards.'],
  ['petal',1,'Petal basket','Curved supports form a flower beneath the stone. Try the side view.'],
  ['eight',1,'Eight claws','Eight fine tips run around the stone.'],
  ['vintage',1,'Leaf claws','Four broader tips echo the shape of leaves.'],
  ['tulip',1,'Tulip basket','Woven arms cradle the centre. See them from the side.'],
  ['2',2,'Split shank','The band divides into two shoulders on each side of the centre.'],
  ['splitClaw',2,'Split with claws','Split shoulders meet an open claw setting.'],
  ['splitSix',2,'Split with six claws','A fork on each side leads up to a six-claw basket.'],
  ['sunburst',3,'Sunburst halo','Alternating rays frame the stone like a sunburst.'],
  ['3',3,'Beaded halo','A circle of polished metal beads surrounds the centre.'],
  ['milgrain',3,'Milgrain rim','A fine row of tiny beads adds texture to the rim.']
 ].map(([id,v,name,note])=>({id,v,name,note}));
 const find=id=>items.find(item=>item.id===String(id));
 const option=(c,v)=>items.find(x=>!c.bare&&x.id===c.setting&&x.v===v)||find(v)||items[0];
 const active=(c,v)=>{const x=option(c,v);return x.id===String(x.v)?'':x.id};
 function design(model,id){
  const x=find(id),cfg={...model};
  delete cfg.setting;delete cfg.mounting;
  if(x.id!==String(x.v))cfg.setting=x.id;
  return {cfg,v:x.v}
 }
 const mounts={bezel:'Bezel',claw:'Claws',six:'Six claws',milgrain:'Milgrain',flush:'Flush',channel:'Channel',molten:'Molten'};
 const mountId=(g,v,c)=>{
  if(Object.hasOwn(mounts,g.mount))return g.mount;
  const k=c?.setting;
  if(k==='flush'||k==='channel')return k;
  if(['molten','driftClaw','reef','raw'].includes(k))return 'molten';
  return v===1?'claw':'bezel'
 };
 const accent=(g,v,c)=>mounts[mountId(g,v,c)];
 function position(c,i){
  if(!i)return 'Centre';
  const side=j=>c.gems[j]?.side||(j%2?'left':'right'),s=side(i);
  const onSide=c.gems.map((_,j)=>j).filter(j=>j&&side(j)===s);
  return (s==='left'?'Left':'Right')+(onSide.length>1?' '+(onSide.indexOf(i)+1):'')
 }
 return {items,find,active,option,design,accent,mountId,position,mounts,label:(c,v)=>option(c,v).name,note:(c,v)=>option(c,v).note}
})();
