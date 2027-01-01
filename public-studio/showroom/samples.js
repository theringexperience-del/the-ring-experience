// Original starting points. Only designs explicitly published by staff come from D1.
const stone=(shape,color,width,length=width)=>({shape,color,width,length});
const accent=stone('round','#e8eef4',2.6);
function ring(id,title,metal,style,width,thickness,gems=[],variant=0,profile='round',finish='polished',setting){
 return {id:'sample-'+id,title,model:{variant,c:{metal,style,width,thickness,diameter:17.35,
  profile,finish,...(setting?{setting}:{}),karat:18,turn:0,bare:!gems.length,gems}}};
}
// Small angular variations create editable uncalibrated gemstone outlines.
const rough=(color,w,l,angle,seed=0)=>({
 ...stone('oval',color,w,l),angle,
 edge:Array.from({length:64},(_,i)=>{
  const a=i*Math.PI/32;
  return +(.96+.108*Math.cos(3*a+seed)+.065*Math.sin(4*a-2*seed)+.035*Math.cos(7*a+seed)).toFixed(3)
 })
});
const green='#62783a',pale='#cbd9bd',rose='#c7829b',tea='#76511c',champagne='#e1be74';
export const samples=[
 ring(1,'Lagoon','yellow','taper',2.6,1.55,[stone('oval','#1648a1',5.6,7.5),accent,accent],0),
 ring(2,'Silver tide','silver','tide',4.7,1.9),
 ring(3,'Lotus','rose','flow',2.6,1.55,[stone('pear','#b33254',5,7)],1),
 ring(4,'Drift','yellow','melt',4.35,1.65),
 ring(5,'Rainfall','silver','double',3.5,1.55,[stone('emerald','#51bad5',5,7)],2),
 ring(6,'Palm','yellow','wave',2.5,1.35,[stone('marquise','#118965',4,8)],0),
 ring(7,'Silk','rose','twist',3.8,1.65),
 ring(8,'Moonlit','silver','pebble',4,1.8,[{...stone('round','#b7d7ef',5.5),dome:true}],1),
 ring(9,'Ember','yellow','classic',2.4,1.55,[stone('cushion','#b6173c',5.5,6)],3),
 ring(10,'Fold','silver','chevron',3.2,1.6,[],0,'knife'),
 ring(11,'Marigold','rose','taper',2.9,1.5,[stone('round','#dfa321',5),accent,accent],0),
 ring(12,'Dune','yellow','signet',4.6,1.85,[],0,'flat','satin'),
 ring(13,'Mist','white','ridge',4.1,1.6,[stone('round','#51bad5',4.5)],0,'round','brushed'),
 ring(14,'Aurora','rose','pebble',3.8,1.55,[stone('oval','#833ba7',4.5,6.4)],1),
 ring(15,'Shell','silver','chevron',2.9,1.45,[],0,'round','hammered'),
 ring(16,'Dusk','yellow','double',3.1,1.5,[stone('pear','#1648a1',4.8,6.5)],1),
 ring(17,'Still water','white','flow',3.7,1.6,[stone('marquise','#e8eef4',3.3,7)],0),
 ring(18,'Orchid','rose','taper',2.8,1.45,[stone('emerald','#942637',5,6.4),accent,accent],1),
 ring(19,'Ripple','silver','melt',5.8,1.7,[],0,'flat','brushed'),
 ring(20,'Dawn','yellow','dome',3.5,1.65,[{...stone('round','#b7d7ef',6),dome:true}],0),
 ring(21,'Thread','white','twist',2.8,1.35,[stone('oval','#118965',4,5.7)],2),
 ring(22,'Cinnamon','rose','rope',2.75,1.45),
 ring(23,'Rain','silver','wave',3.3,1.6,[stone('cushion','#1648a1',4.8),accent,accent],0),
 ring(24,'Solstice','yellow','signet',6.3,1.9,[stone('round','#942637',4.4)],0,'flat','hammered'),
 ring(25,'Cove · Half bezel','yellow','classic',2.4,1.6,[stone('oval','#1648a1',6,8)],0,'round','polished','half'),
 ring(26,'Orbit · Stepped bezel','silver','taper',3.25,1.7,[stone('cushion','#118965',5,6.5)],0,'flat','brushed','step'),
 ring(27,'Sunrise · Six claws','yellow','wave',2.8,1.55,[stone('round','#dfa321',6.5)],1,'round','polished','six'),
 ring(28,'North · Compass claws','white','classic',2.5,1.6,[stone('marquise','#1648a1',4.5,9)],1,'knife','polished','compass'),
 ring(29,'Merlot · Double claws','rose','taper',3.3,1.75,[stone('emerald','#942637',5.8,8)],1,'round','polished','twin'),
 ring(30,'Bloom · Petal basket','yellow','flow',2.65,1.5,[stone('oval','#b33254',5.5,7.5)],1,'round','polished','petal'),
 ring(31,'Estuary · Split with claws','silver','classic',3.5,1.7,[stone('pear','#51bad5',5,8)],2,'round','satin','splitClaw'),
 ring(32,'Lace · Milgrain','rose','classic',2.75,1.55,[stone('oval','#118965',5,7)],3,'round','polished','milgrain'),
 ring(33,'Arc · Side bezel','white','wave',2.6,1.55,[stone('oval','#399cc7',5,7)],0,'round','polished','eastWest'),
 ring(34,'Twine · Rope bezel','yellow','classic',2.9,1.7,[stone('cushion','#118965',5.5,6)],0,'round','polished','ropeRim'),
 ring(35,'Shell · Scalloped bezel','rose','dome',3.2,1.6,[{...stone('round','#b7d7ef',6),dome:true}],0,'round','satin','scallop'),
 ring(36,'Aurora · Eight claws','yellow','classic',2.6,1.55,[stone('oval','#1648a1',6,8),...Array.from({length:4},()=>({...stone('round','#e8eef4',1.8),mount:'claw'}))],1,'round','polished','eight'),
 ring(37,'Willow · Leaf claws','rose','taper',2.8,1.6,[stone('oval','#b6173c',5,7)],1,'round','polished','vintage'),
 ring(38,'Meadow · Tulip basket','silver','classic',2.7,1.6,[stone('oval','#833ba7',5,7),...Array.from({length:6},()=>({...stone('round','#e8eef4',1.6),mount:'bezel'}))],1,'round','polished','tulip'),
 ring(39,'Estelle · Split with six claws','white','classic',3.1,1.7,[stone('round','#51bad5',6.4)],2,'round','polished','splitSix'),
 ring(40,'Halo · Sunburst','yellow','classic',2.8,1.5,[stone('round','#1648a1',6.5)],3,'round','polished','sunburst'),
 ring(41,'Tidepool · Pearl & olive','yellow','melt',3.65,1.85,[
  {...stone('oval','#e8eef4',4.55,5.4),angle:17,shift:-.44},
  {...rough(green,3.85,4.65,331,1),shift:.8},
  {...stone('round',champagne,1.82),shift:.24},
  {...stone('round','#f6efda',1.42),side:'left',nest:true,dome:true},
  {...stone('round','#e8eef4',1.15),side:'left',shift:1}
 ],0,'round','polished','reef'),
 ring(42,'Undertow · Molten band','yellow','melt',2.95,1.85),
 ring(43,'Moss · Raw peridot','yellow','pebble',3.25,1.88,[rough(green,4.7,6.1,57,2)],0,'round','polished','raw'),
 ring(44,'Shore · Sea glass','silver','melt',3.9,1.8,[rough('#79918b',4.1,5.15,312,1),{...rough(pale,2.1,2.46,39),shift:.48}, {...rough('#b4e4d5',1.9,2.3,22),shift:-.35}],0,'round','polished','molten'),
 ring(45,'Petals · Pink tourmaline','yellow','melt',3.6,1.77,[rough(rose,3.3,4.07,27,5),rough('#cd8f9f',2.18,2.94,298,3),rough('#a45778',2.3,2.9,33,3)],1,'round','polished','driftClaw'),
 ring(46,'Ember · Smoky quartz','yellow','melt',3.22,1.92,[rough(tea,4.35,5.1,71,4)],0,'round','polished','molten'),
 ring(47,'Seaglass · Silver & olive','silver','flow',3.8,1.95,[rough('#536338',4.1,5.7,325),rough('#e8eef4',2.3,2.7,21,4)],0,'round','polished','raw'),
 ring(48,'Starlight · Flush','yellow','dome',4.2,2.12,[stone('round','#1648a1',2.25)],0,'round','polished','flush'),
 ring(49,'Stream · Channel','silver','classic',3.6,2.2,Array.from({length:7},(_,i)=>stone('round',i===0?'#1648a1':'#e8eef4',2.1)),0,'flat','polished','channel'),
 ring(50,'Dawn · Solitaire','yellow','taper',2.12,1.68,[stone('round','#e8eef4',5.8)],1,'round','polished','solitaire')
];
for(const [i,amount] of [.89,1.05,.87,.81,.72,.96,.84].entries())samples[i+40].model.c.liquid=amount;
