// A local brief interpreter. The inverse silver calculation is the same one
// used for the edited model. No personal text or measurements leave the tab.
function parseBrief(text,model){
 const words=text.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/(\d),(\d)/g,'$1.$2');
 const symbol=(re,def)=>{const m=words.match(re);return m?Number(m[1]):def};
 const target=symbol(/\b(?:under|below|less than|max(?:imum)?|up to)\s*(\d+(?:\.\d+)?)\s*(?:grams?|g)\b/,symbol(/(\d+(?:\.\d+)?)\s*(?:grams?|grammi|grammes|g|ග්‍රෑම්|கிராம்)(?![a-z])/,null));
 const us=symbol(/\bus\s*(?:ring\s*)?(?:size\s*)?(\d+(?:\.\d+)?)/,null);
 const around=symbol(/(?:circumference|around(?=\s*\d{2}(?:\.\d+)?\s*mm)|circonferenza)\s*[:=]?\s*(\d+(?:\.\d+)?)/,null);
 const sized=words.replace(/(?:stone|gem|diamond|sapphire|ruby) size/g,'');
 const diameter=us!==null?(usSizes.find(([s])=>+s===us)?.[1]??-1):around!==null?num(around/Math.PI,3):
  Number(sized.match(/(?:ø|diameter|size|inside)\s*[:=]?\s*(\d+(?:\.\d+)?)/)?.[1]??symbol(/(\d+(?:\.\d+)?)\s*mm\s*(?:inside|diameter)/,model.diameter));
 const width=symbol(/(?:width|wide|larghezza|breite)\s*[:=]?\s*(\d+(?:\.\d+)?)/,symbol(/(\d+(?:\.\d+)?)\s*mm\s*(?:wide|width|band|shank|(?:silver |gold )?wedding band)/,null));
 const thickness=symbol(/(?:thickness|gauge|spessore)\s*[:=]?\s*(\d+(?:\.\d+)?)/,symbol(/(\d+(?:\.\d+)?)\s*mm\s*thick/,null));
 const stoneSize=words.match(/(\d+(?:\.\d+)?)\s*(?:mm\s*)?[x×]\s*(\d+(?:\.\d+)?)\s*mm/);
 const length=stoneSize?Math.max(+stoneSize[1],+stoneSize[2]):symbol(/(\d+(?:\.\d+)?)\s*mm\s*(?:round|oval|pear|(?:blue |yellow )?sapphire|ruby|gem|stone|diamond|emerald|opal|moonstone|amethyst|cushion|princess|marquise)\b/,null);
 const across=stoneSize?Math.min(+stoneSize[1],+stoneSize[2]):null;
 const karat=symbol(/(\d+)\s*(?:k|kt|karats?|carats?(?=\s+(?:(?:rose|yellow|white|red)\s+)?gold))\b/,model.karat);
 const palette=[...words.matchAll(/\b(?:rose|pink|white|red|yellow)[ -]*(?:gold|(?=(?:and|&|\+)\s*(?:yellow|rose|white|red) gold))|gold|silver|argent|silber|plata|prata|රිදී|வெள்ளி|rotgold|oro rosso|or rouge|oro rojo|ouro vermelho|රතු රන්|சிவப்புத் தங்கம்|oro rosa|or rose|oro bianco|or blanc|oro\b|රන්|தங்கம்/g)]
  .map(([m])=>/silver|argent|silber|plata|prata|රිදී|வெள்ளி/.test(m)?'silver':/rose|pink|rosa/.test(m)?'rose':/white|bianco|blanc/.test(m)?'white':/red|rotgold|rosso|rouge|rojo|vermelho|රතු|சிவப்பு/.test(m)?'red':'yellow');
 const metal=palette[0]||(/\b\d+\s*(?:k|kt|karat)\b/.test(words)?'yellow':target?'silver':model.metal);
 const secondary=palette.find(m=>m!==metal)||(/\b(?:two|2)[ -]?tone|mixed metals/.test(words)?(metal==='yellow'?'white':'yellow'):null);

 // Identify stones in reading order. A cut name and a gemstone can share a word.
 const noStones=/(?:no|without|avoid)\s+(?:(?:a|any|centre|center|precious)\s+)*(?:gem|stone)|(?:gem|stone)(?:stone)?[ -]?(?:free|less)|band only|sin piedra|senza pietr/.test(words);
 const noDiamonds=/(?:no|without|avoid)\s+(?:any )?diamonds?|diamond[ -]free/.test(words);
 const species=words.replace(/emerald[ -]cut|emerald[ -]shape[d]?/g,'').replace(/\brubies\b/g,'ruby').replace(/\bpearls\b/g,'pearl');
 const mentions=stones.flatMap(([name])=>{
  const token=name.toLowerCase().replace('’',"'");
  const re=name==='Blue sapphire'?/\b(?:sapphire|zaffiro|saphir|zafiro)|நீலக்கல்/:name==='Cat’s eye'?/\bcat'?s[ -]eye/:new RegExp('\\b'+token.replace(' ','[ -]')+'s?\\b');
  const index=(name==='Blue sapphire'?species.replace(/yellow[ -]sapphires?/g,x=>' '.repeat(x.length)):species).search(re);
  return index<0||name==='Diamond'&&noDiamonds?[]:[{name,index}]
 }).sort((a,b)=>a.index-b.index);
 const cut=/crystal[ -]prism/.test(words)?'crystal':/half[ -]moon/.test(words)?'halfmoon':/triangular(?![ -]prism)/.test(words)?'triangle':
  /tear[ -]?drop|pear[ -]?shape/.test(words)?'pear':/brilliant|circular/.test(words)&&!/oval|pear\b|cushion|marquise|princess/.test(words)?'round':
  shapes.find(x=>x==='emerald'?/emerald[ -](?:cut|shape)/.test(words):new RegExp('\\b'+x+'\\b').test(words.replace(/round(?:ed)? (?:profile|band|shank)/g,'')))||(length!==null&&across===null?'round':undefined);
 const finish=Object.keys(finishes).find(x=>words.includes(x))||(/matte|matt\b|frosted/.test(words)?'satin':/hammer|dimple/.test(words)?'hammered':/gloss|shin[ey]|mirror|polish/.test(words)?'polished':undefined);
 const profile=/knife[ -]?edge/.test(words)?'knife':/\bflat\b/.test(words)?'flat':/round(?:ed)? (?:profile|band|shank)|comfort fit/.test(words)?'round':undefined;
 const setting=[['flush',/\b(?:flush|gypsy|burnish(?:ed)?)\b/],['channel',/\bchannel\b/],['solitaire',/\bsolitaire\b/],['driftClaw',/organic (?:claw|prong)/],['reef',/\b(?:cluster|reef)\b/],['raw',/freeform|raw stone/],['molten',/molten (?:rim|setting|bezel)|organic (?:rim|setting|bezel)/],['eastWest',/(?:side|east[ -]west)[ -]bezel/],['ropeRim',/rope[ -](?:rim|bezel)/],['scallop',/scallop/],['splitSix',/split(?:[ -]shank)?(?: with)?[ -](?:six|6)/],['eight',/(?:eight|8)[ -]?(?:claw|prong)/],['vintage',/leaf[ -](?:claw|prong)/],['tulip',/tulip/],['sunburst',/sunburst/],['half',/half[ -]bezel/],['step',/step(?:ped)?[ -]bezel/],['splitClaw',/split(?:[ -]shank)?(?: with)?[ -](?:claw|prong)/],['six',/(?:six|6)[ -]?(?:claw|prong)/],['twin',/(?:double|twin|paired)[ -](?:claw|prong)/],['compass',/compass/],['petal',/petal|floral basket/],['milgrain',/mil[l]?[ -]?grain/]].find(([,pattern])=>pattern.test(words))?.[0];
 const head=setting?RS.find(setting).v:/bezel/.test(words)?0:/claw|prong/.test(words)?1:/split[ -]shank/.test(words)?2:/halo/.test(words)?3:null;
 const band=words.replace(/double[ -](?:claw|prong)|rope[ -](?:rim|bezel)|classic solitaire|organic (?:claw|prong|setting|rim|bezel)/g,'');
 const style=[['signet',/signet/],['chevron',/chevron|wishbone|v[ -]shap/],['taper',/taper/],['ridge',/ridg/],['dome',/domed?\b/],['rope',/rope/],['twist',/twist/],['double',/double (?:band|shank)|parallel bands/],['pebble',/pebble/],['tide',/\btide/],['melt',/melt|molten band/],['wave',/\bwaves?\b|wavy/],['flow',/\bflow\b/],['classic',/\bclassic\b|plain (?:silver |gold )?band/]].find(([,re])=>re.test(band))?.[0];
 const weightStyle=/thin|slim|fine\b|dainty|petite|delicate|skinny|narrow|slender/.test(words)?'slim':/bold|signet|statement|chunky|heavy|broad|oversize/.test(words)||width===null&&/\bwide\b/.test(words)||thickness===null&&/\bthick\b/.test(words)?'bold':null;
 const theme=/organic|liquid|tide|flow(?!er)|natural|melt|fluid|onda|welle|ocean|wav|molten|pebble/.test(words)?'fluid':
  /twist|braid|rope|interlock|wov|weav|loop/.test(band)?'twist':weightStyle==='bold'?'bold':'fine';
 const family=/vintage|antique|heirloom|victorian|romantic/.test(words)?'vintage':/floral|flower|leaf|petal|botanical|garden/.test(words)?'floral':
  /geometric|deco|angular|architectural/.test(words)?'geometric':/minimal|simple|subtle|understated|plain|clean/.test(words)?'simple':null;
 const countWords=['zero','one','two','three','four','five','six','seven'];
 const count=m=>m?Number(m[1])||countWords.indexOf(m[1]):0;
 const total=count(words.match(/\b([2-7]|two|three|four|five|six|seven)[ -](?:gem|stone)/));
 const perSide=count(words.match(/\b([1-3]|one|two|three)\s+(?:\w+\s+){0,3}(?:on )?each side/));
 const specified=count(words.match(/\b([1-6]|one|two|three|four|five|six)[ -](?:(?:small|tiny|round|diamond|ruby|sapphire|blue|yellow|emerald|white) )*(?:accent|side)/));
 // "Three diamonds" includes the centre. "A ruby and two diamonds" does not.
 const named=words.match(/\b([1-7]|one|two|three|four|five|six|seven)[ -](?:(?:tiny|small|matching|oval|round|pear|blue|yellow|green|red|white) )*(diamonds?|rub(?:y|ies)|sapphires?|emeralds?|opals?|moonstones?|pearls?|garnets?|amethysts?)\b/);
 const namedCount=count(named),sameSpecies=namedCount&&mentions.length===1&&!specified&&!perSide&&!/\b(?:blue|green|red|purple|violet|yellow|aqua) (?:centre|center|stone|gem)/.test(words);
 if((namedCount>1||specified||perSide)&&mentions.length>1&&named&&named.index<mentions[0].index)mentions.reverse();
 const wantsSides=total||perSide||specified||namedCount>1||mentions.length>1||/\b(?:trilogy|accents?|side[ -]?stones?|flanked|cluster|channel|pav[eé])\b/.test(words);
 const single=/(?:no|without) (?:any )?(?:side|accent)|\bsolitaire\b|(?:single|one|1)[ -](?:gem|stone)\b/.test(words);
 const colors=words.replace(/(?:rose|white|red|yellow)[ -]*(?:gold|(?=(?:and|&|\+)\s*(?:yellow|rose|white|red) gold))/g,'');
 const colorStone=[['Blue sapphire',/\bblue\b/],['Emerald',/\bgreen\b/],['Ruby',/\bred\b(?![ -]gold)/],['Amethyst',/\b(?:purple|violet)\b/],['Yellow sapphire',/\byellow\b(?![ -]gold)/],['Aquamarine',/\baqua\b/]].find(([,re])=>re.test(colors))?.[0];
 const wantsGem=mentions.length||colorStone||wantsSides||setting||head!==null||length!==null||/\b(?:gem(?:stone)?s?|stones?|brilliant|[a-z]+[ -]cut)\b/.test(words)||cut&&cut!=='round';
 const plain=noStones||!wantsGem||noDiamonds&&!mentions.length&&!colorStone&&!/\b(?:gem(?:stone)?s?|stones?)\b/.test(words);
 const colorCenter=colorStone&&/\b(?:blue|green|red|purple|violet|yellow|aqua) (?:centre|center|stone|gem)/.test(colors);
 const stone=plain?undefined:(colorCenter?colorStone:mentions[0]?.name||colorStone)||(noDiamonds?'Blue sapphire':'Diamond');
 const accentCount=plain||single||!wantsSides?0:perSide*2||specified||(total?total-1:sameSpecies?namedCount-1:namedCount>1?Math.min(6,namedCount):setting==='channel'?4:2);
 const accentStone=(colorCenter?mentions.find(m=>m.name!==stone):mentions[1])?.name||(noDiamonds||sameSpecies||setting==='channel'?stone:'Diamond');
 const occasion=/engagement|proposal|propos(?:e|ing)/.test(words)?'engagement':/wedding|marriage|bridal/.test(words)?'wedding':
  /anniversary/.test(words)?'anniversary':/gift|birthday|present/.test(words)?'gift':/everyday|every day|daily/.test(words)?'daily':'';
 return {target,setting,strict:/\b(?:under|below|less than)\s*\d+(?:\.\d+)?\s*(?:g|grams?)\b/.test(words),diameter,metal,secondary,karat,theme,plain,stone,cut,finish,profile,head,style,family,weightStyle,width,thickness,accents:accentCount>0,accentCount,accentStone,sides:Math.ceil(accentCount/2),length,across,occasion,
  stoneChosen:!!(noStones||wantsGem||noDiamonds||/\bplain\b/.test(words)),metalChosen:!!(palette.length||target||/\b\d+\s*(?:k|kt|karat)\b/.test(words))}
}

// Only an amount in the dedicated budget control is a spending preference.
// A karat, ring size, engraving date or weight in the brief is never a price.
function ideaBudget(text){
 const raw=text.trim().normalize('NFKC');
 if(!raw)return null;
 if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw))return NaN;
 const amount=Number(raw.replaceAll(',',''));
 return amount>0&&amount<=1e10?amount:NaN
}
function personalBrief(parsed,prefs,menu){
 const q={...parsed},occasion=prefs.occasion||parsed.occasion,budget=prefs.budget;
 q.occasion=occasion;
 if(prefs.mood){
  if(prefs.mood!==parsed.theme){q.style=undefined;q.weightStyle=undefined}
  q.family=undefined;
  q.theme=prefs.mood
 }
 if(prefs.metal)q.metal=prefs.metal;
 else if(budget&&!parsed.metalChosen)q.metal='silver';
 const workshop=menu?.packages||[];
 const stoneTier=workshop.find(x=>x.id==='signature');
 if(prefs.gem!=null&&prefs.gem!=='auto'){
  q.stone=prefs.gem||undefined;q.plain=!q.stone
 }else if(!q.stoneChosen&&occasion){
  const favourite={engagement:'Blue sapphire',anniversary:'Ruby',gift:'Moonstone'}[occasion];
  q.stone=budget&&stoneTier?.price>budget?undefined:favourite;
  q.plain=!q.stone
 }
 if(occasion==='wedding'||occasion==='daily'){
  q.profile??='round';
  if(occasion==='daily'&&!q.plain&&q.head==null&&!q.setting)q.head=0
 }
 if(occasion==='wedding'&&q.theme==='fine'&&!q.style&&!q.family)q.family='simple';
 if(occasion==='engagement'&&!q.plain)q.cut??='oval';
 if(occasion==='gift'&&q.theme==='fine'&&!q.style&&!q.family&&!prefs.mood)q.family='floral';
 if(occasion==='anniversary'&&q.theme==='fine'&&!q.style&&!q.family&&!prefs.mood)q.family='vintage';
 const selected=prefs.pkg&&(q.plain||prefs.pkg!=='essential')?prefs.pkg:null;
 const pkg=workshop.find(x=>x.id===(selected||(q.plain?'essential':'signature')));
 // A money target may guide proportions. Explicit dimensions and the user's
 // own gram limit always win, even if that requires a separate quotation.
 if(budget&&q.metal==='silver'&&pkg?.silver>0&&!q.target&&(q.width==null||q.thickness==null)){
  q.autoStock=true;
  q.target=pkg.silver;
  if(q.plain&&menu.extraSilverRate>0&&pkg.price>0&&budget>pkg.price)
   q.target+=Math.min(500-pkg.silver,(budget-pkg.price)/menu.extraSilverRate)
 }
 return q
}
function ideaRank(quote,budget){
 if(!quote||!Number.isFinite(quote.cost))return 1;
 if(budget&&quote.cost>budget)return 2;
 return quote.unknown?1:0
}
function edStone(name,shape='oval',length=5,width=3.5){
 const color=stones.find(x=>x[0]===name)?.[1]||stones[0][1];
 return {name,shape,color,length,width:shape==='round'?length:width,dome:['Opal','Pearl','Moonstone','Cat’s eye'].includes(name)}
}
const edStyles={
 fine:['classic','taper','chevron','dome','wave'],fluid:['flow','tide','melt','pebble','wave'],twist:['twist','rope','double','twist','rope'],bold:['signet','dome','ridge','taper','classic'],
 vintage:['taper','ridge','classic','rope','dome'],floral:['taper','wave','flow','twist','classic'],geometric:['chevron','ridge','double','taper','signet'],simple:['classic','taper','dome','classic','taper']
};
const edMounts={
 fine:[1,0,2,'half','six'],fluid:['molten','driftClaw',0,'raw','half'],twist:[0,'six','ropeRim',1,'half'],bold:[0,1,'step',2,'compass'],
 vintage:['milgrain','vintage','scallop','sunburst','ropeRim'],floral:['petal','tulip','vintage','scallop','driftClaw'],geometric:['compass','step',2,'half',0],simple:[0,1,'half',0,1]
};
async function suggestedDesigns(brief,base,isCurrent){
 const maxStock=brief.target&&brief.strict?num(brief.target-.01,3):brief.target;
 const out=[],seen=new Set(),family=brief.theme==='fine'&&brief.family||brief.theme;
 const size=brief.weightStyle==='slim'?[1.65,2,1.8,1.45,2.15]:brief.weightStyle==='bold'||brief.theme==='bold'?[7,6,5.5,8,5]:
  brief.occasion==='wedding'?[3.25,3.7,4.1,2.6,2.95]:brief.occasion==='engagement'?[2,1.85,2.4,2.25,2.1]:
  brief.theme==='fine'?[2.3,1.9,2.6,3.2,2.1]:[3.1,4.2,2.6,3.6,2.3];
 const bare=brief.plain||!brief.stone;
 for(let i=0;i<5&&isCurrent();i++){
  const style=brief.style||edStyles[family][i];
  const mount=bare?0:brief.setting??brief.head??edMounts[family][i];
  const variant=typeof mount==='string'?RS.find(mount).v:mount;
  const flush=mount==='channel'||mount==='flush';
  const cfg={...newRing(),bare,style,diameter:brief.diameter,metal:brief.metal,karat:brief.karat,
   profile:brief.profile||['round','flat','knife','round','flat'][i],
   finish:brief.finish||['polished','satin','polished','brushed','polished'][i],
   width:brief.width??(flush?Math.max(size[i],(brief.across??brief.length??2)+.8):size[i]),
   thickness:brief.thickness??(flush?1.9:[1.5,1.35,1.65,1.4,1.8][i]),allowance:base.allowance??10};
  if(style==='twist')cfg.twist=[1,2,3,-2,-1][i];
  if(['flow','melt','tide','pebble'].includes(style))cfg.liquid=[1,.75,1.2,.55,1.4][i];
  if(brief.secondary&&brief.secondary!==cfg.metal)cfg.inlay={metal:brief.secondary,pattern:['stripe','edge','twin','wave','stripe'][i],width:i===4?.4:.22};
  if(!bare){
   if(typeof mount==='string')cfg.setting=mount;
   const length=brief.length??(flush?2:brief.weightStyle==='slim'?[4,5,3.5,4.5,5][i]:[5,6,4,7,5.5][i]);
   const shape=brief.cut||(brief.across?'oval':flush?'round':['oval','round','cushion','pear','emerald'][i]);
   const gem=edStone(brief.stone,shape,length,brief.across??Math.max(1,num(length*.72)));
   const accentSize=mount==='channel'?Math.min(8,length):Math.max(1,Math.min(brief.sides>1?1.65:2.2,num(length*.45)));
   cfg.gems=[gem];
   if(brief.accents)for(let j=0;j<(brief.accentCount??brief.sides*2);j++){
    cfg.gems.push({...edStone(brief.accentStone||'Diamond','round',accentSize),side:j%2?'right':'left'})
   }
  }
  if(base.goldStandard)cfg.goldStandard=base.goldStandard;
  if(base.engraving)cfg.engraving=base.engraving;
  if(cfg.metal==='silver'&&brief.target){
   const axis=brief.width==null?'width':brief.thickness==null?'thickness':null;
   if(axis){
    let match=await stockRequest({model:cfg,variant,goal:maxStock,axis});
    if(!isCurrent())break;
    if(!match&&brief.thickness==null&&axis==='width'){
     cfg.thickness=1.15;match=await stockRequest({model:cfg,variant,goal:maxStock,axis});
     if(!isCurrent())break
    }
    if(!match)continue;
    cfg[axis]=Math.min(match.value,cfg[axis])
   }
  }
  const model={c:cfg,variant},key=JSON.stringify(window.collectionModel(model));
  if(key==='null'||seen.has(key))continue;
  const plan=cfg.metal==='silver'?await stockRequest({model:cfg,variant}):null;
  if(!isCurrent())break;
  if(plan&&(!plan.ok||brief.target&&plan.total>maxStock))continue;
  seen.add(key);out.push({model,plan})
 }
 return out
}

// Apply a bounded set of English edits to a copy of the selected proposal.
// Unlike a new brief, omitted attributes never fall back to default values.
function reviseRing(text,input){
 const original=input.c,cfg={...original,gems:original.gems.map(g=>({...g}))};
 let variant=input.variant;
 const changes=[],unmatched=[];
 const checked=(n,lo,hi,label,digits=2)=>{
  if(!Number.isFinite(n)||n<lo||n>hi||num(n,digits)!==n)throw Error(label+' must be '+lo+'–'+hi+' mm, with up to '+digits+' decimal places.');
  return n
 };
 const words=text.normalize('NFKC').toLowerCase().replace(/(\d),(\d)/g,'$1.$2').replace(/\s+/g,' ').trim();
 if(!words||words.length>320)throw Error('Describe one or two changes in English.');
 const parts=words.split(/[,;\n]|\.(?=\s|$)|\b(?:and|then|also)\b/).map(s=>s.trim()).filter(Boolean);
 for(const phrase of parts){
  if(/\b(?:keep|preserve|unchanged|without changing|do not|don.t|not|except)\b/.test(phrase)){unmatched.push(phrase);continue}
  if(/[-−]\s*\d/.test(phrase))throw Error('Measurements must be positive.');
  const step=changes.length;
  const parsed=parseBrief(phrase.replace(/\b(width|thickness|diameter|size)\s+(?:to|of|is)\s+/g,'$1 '),cfg);
  const namedStone=stones.find(([name])=>phrase.includes(name.toLowerCase()))?.[0]||(/\bsapphire\b/.test(phrase)?'Blue sapphire':null);
  const stoneWords=!!namedStone||/\b(?:gem|stone|gemstone)\b/.test(phrase);
  const shift=stoneWords&&/\b(?:move|place|shift|slide|nudge|position)\b/.test(phrase);
  const local=!shift&&phrase.match(/\b(left|right|palm|bottom|top)\b/);
  const millimetres=phrase.match(/(\d+(?:\.\d+)?)\s*mm\b/);
  const relative=millimetres&&/\b(?:by|thicker|thinner|wider|narrower|slimmer)\b/.test(phrase)?Number(millimetres[1]):null;
  for(const [key,up,down,lo,hi] of [['width',/\b(?:wider|broader)\b/,/\b(?:narrower|slimmer)\b/,1.2,30],['thickness',/\bthicker\b/,/\bthinner\b/,.9,8]]){
   const sign=up.test(phrase)?1:down.test(phrase)?-1:0;
   if(!sign&&parsed[key]==null)continue;
   if(stoneWords&&!/band|shank|shoulder/.test(phrase))continue;
   const indices=local?({left:/shoulder/.test(phrase)?[7]:[6,7],right:/shoulder/.test(phrase)?[1]:[1,2],top:[0],palm:[4],bottom:[4]})[local[1]]:[];
   const amount=relative??(key==='width'?.45:.2)*(/slightly|little|bit/.test(phrase)?.5:1);
   function adjust(from){
    const to=sign?num(from+sign*amount):parsed[key];
    return checked(to,lo,hi,key==='width'?'Width':'Thickness')
   }
   if(indices.length){
    const zones=cfg.zones?structuredClone(cfg.zones):{width:Array(8).fill(null),thickness:Array(8).fill(null)};
    for(const index of indices)zones[key][index]=adjust(zones[key][index]??cfg[key]);
    cfg.zones=zones;
    changes.push(local[1]+' '+key+' '+[...new Set(indices.map(i=>zones[key][i]))].join(' / ')+' mm')
   }else{
    cfg[key]=adjust(cfg[key]);changes.push('base '+key+' '+cfg[key]+' mm')
   }
  }
  if(!stoneWords&&/\b(?:size|diameter|circumference|us)\b|ø/.test(phrase)&&parsed.diameter!==cfg.diameter){
   cfg.diameter=checked(parsed.diameter,10,35,'Inside diameter',3);
   changes.push('inside diameter '+cfg.diameter+' mm')
  }
  if(/\b(?:silver|gold|\d+\s*(?:k|kt|karats?))\b/.test(phrase)){
   if(![9,10,14,18,22].includes(parsed.karat))throw Error('Choose 9, 10, 14, 18 or 22K gold.');
   if(parsed.secondary)throw Error('Choose one metal for the band. Use Inlay for two-tone rings.');
   if(/silver|gold/.test(phrase)||cfg.metal==='silver')cfg.metal=parsed.metal;
   cfg.karat=parsed.karat;
   changes.push(cfg.metal==='silver'?'sterling silver':cfg.karat+'K '+cfg.metal+' gold')
  }
  if(parsed.finish){cfg.finish=parsed.finish;changes.push(finishes[cfg.finish]+' finish')}
  if(parsed.profile&&!stoneWords){cfg.profile=parsed.profile;changes.push(parsed.profile+' profile')}
  const soft=/softer|gentler|smooth(?:er)?|less (?:curved|wavy|dramatic)/.test(phrase);
  if((soft||/deeper|stronger|more (?:curved|wavy|dramatic)/.test(phrase))&&/wave|flow|curve|bend|wavy/.test(phrase)){
   const factor=soft?.68:1.25;
   let changed=false;
   if(['flow','tide','melt','pebble'].includes(cfg.style)){
    cfg.liquid=num(Math.min(1.4,(cfg.liquid??1)*factor));changed=true
   }
   if(cfg.nestCurve){
    cfg.nestCurve=cfg.nestCurve.map(n=>num(n*factor,3));changed=true
   }
   if(cfg.sweep||cfg.style==='wave'){
    cfg.sweep=num(Math.max(-4,Math.min(4,(cfg.sweep??Math.min(3.4,Math.max(1.9,cfg.width*1.2)))*factor)),3);changed=true
   }
   if(changed)changes.push(soft?'softer curves':'stronger curves')
  }
  if(shift){
   if(cfg.bare)throw Error('Add a stone before moving it.');
   const index=namedStone?cfg.gems.findIndex(g=>g.name===namedStone):0;
   if(index<0)throw Error('That stone is not on this ring. Name one of the existing stones.');
   const g=cfg.gems[index],m=window.gemMounts(cfg,variant)[index];
   if(!m||g.nest)throw Error('Use Place stones to move this setting.');
   const along=/\b(?:left|right)\b/.test(phrase);
   if(!along&&!/edge|centre|center|up|down|upper|lower/.test(phrase))throw Error('Say left, right, towards the edge or back to the centre.');
   const distance=millimetres?checked(+millimetres[1],.01,4,'Movement'):along?.45:Math.min(.4,m.width*.12);
   const sign=/\b(?:left|lower|down)\b/.test(phrase)?-1:1;
   const center=!along&&/centre|center/.test(phrase)&&!/edge/.test(phrase);
   const degrees=num(m.angle*180/Math.PI+(along?sign*distance/m.ro*180/Math.PI:0),3);
   const track=num(center?0:m.track+(along?0:distance*sign),3);
   if(Math.abs(degrees)>180||Math.abs(track)>Math.min(20,m.width*.47))throw Error('That move goes beyond the band. Try a smaller distance.');
   g.seatAngle=degrees;g.seatWidth=track;
   delete g.offset;delete g.shift;delete g.photoSeat;
   changes.push((g.name||'stone')+(center?' centred':' moved '+num(distance)+' mm '+(along?sign>0?'right':'left':sign>0?'towards the upper edge':'towards the lower edge')))
  }else if(/\b(?:remove|without|no)\s+(?:the |all |any )?(?:gemstones?|gems?|stones?)\b/.test(phrase)){
   cfg.bare=true;variant=0;delete cfg.setting;delete cfg.mounting;changes.push('plain band')
  }else if(!cfg.bare&&stoneWords&&(/\b(?:bigger|larger|smaller|resize|shrink|enlarge)\b/.test(phrase)||millimetres)&&!/\b(?:band|shank|width|thick)\b/.test(phrase)){
   const index=namedStone?cfg.gems.findIndex(g=>g.name===namedStone):0;
   if(index<0)throw Error('Name an existing stone to resize it.');
   const g=cfg.gems[index],limit=index?8:18;
   const direction=/\b(?:smaller|shrink)\b/.test(phrase)?-1:1;
   const length=millimetres?(/\b(?:by|smaller|larger|bigger)\b/.test(phrase)?num(g.length+direction*Number(millimetres[1])):parsed.length??Number(millimetres[1])):num(g.length*(1+direction*.12));
   const width=parsed.across??num(g.width*length/g.length);
   if(g.shape==='round'&&width!==length)throw Error('Use equal dimensions for a round stone.');
   g.length=checked(length,1,limit,'Stone length');
   g.width=checked(width,1,limit,'Stone width');
   delete cfg.mounting;
   changes.push((g.name||'stone')+' '+g.length+' × '+g.width+' mm')
  }else if(!cfg.bare&&/\b(?:set|change|use|switch|replace|make|choose|swap)\b/.test(phrase)&&namedStone){
   const replacement=phrase.split(/\b(?:with|to|for)\b/).at(-1);
   const name=stones.find(([name])=>replacement.includes(name.toLowerCase()))?.[0]||namedStone;
   const g=cfg.gems[0],updated=edStone(name,g.shape,g.length,g.width);
   if(name!==g.name){
    Object.assign(g,{name,color:updated.color,dome:updated.dome});
    delete g.texture;delete g.textureId;delete g.tile;
    changes.push('centre stone '+name)
   }
  }
  if(!cfg.bare&&parsed.setting){
   variant=parsed.head;cfg.setting=parsed.setting;delete cfg.mounting;
   changes.push(RS.label(cfg,variant))
  }
  if(step===changes.length)unmatched.push(phrase)
 }
 if(!changes.length)throw Error('No supported change found. Try “3 mm wide”, “make the left side thicker” or “use a satin finish”.');
 if(!window.collectionModel({c:cfg,variant}))throw Error('The revised measurements cannot be used together. Please try a smaller change.');
 return {model:{c:cfg,variant},changes,unmatched}
}

function editInWords(initial,back,apply,target){
 let draft=initial;
 const stack=[];
 show(title('Refine your ring')+
  '<p class="edPrompt">Describe a change in English. Try “make the left side thicker” or “move the stone towards the edge”.</p>'+
  '<div class="edCompose"><textarea id="edBrief" aria-label="Changes to preview" placeholder="Make the curves softer…" rows="2" maxlength="320"></textarea><button type="button" class="primary" id="edGenerate">Preview</button></div>'+
  '<div class="edFocus"><div class="edOrbit"><canvas id="edIdeaLook" tabindex="0" aria-label="Rotate ring preview"></canvas><span>Drag to rotate</span></div>'+
  '<div class="edCaption"><div id="edSpecs"></div><p id="edApplied" role="status"></p><small id="edChangesNote"></small>'+
  '<div class="edDecision"><button id="edRollBack" class="secondary">Undo</button><button id="edApplyWords" class="primary">Apply changes</button></div>'+
  '<button class="link" id="edReturn">Back to ideas</button></div></div>','vDialog edIdeas');
 const input=$('edBrief'),undo=$('edRollBack'),confirm=$('edApplyWords'),report=$('edApplied'),note=$('edChangesNote');
 const view=StudioDisplay.rotate($('edIdeaLook'),{cfg:draft.c,v:draft.variant},viewData[0]);
 disposeGuide=()=>view.dispose();
 function display(status=''){
  const cfg=draft.c,v=draft.variant,plan=metalFor(cfg,v);
  const fit=cfg.bare?[]:window.seatConcerns(cfg,v);
  if(target&&cfg.metal==='silver'&&plan?.ok&&plan.total>target)fit.push('Over your '+target+' g limit.');
  $('edSpecs').innerHTML='<span>'+esc(metalName(cfg))+'</span><h3>'+esc(styleName(cfg))+'</h3><div>'+esc([cfg.width+' × '+cfg.thickness+' mm','Ø '+cfg.diameter+' mm',finishes[cfg.finish],plan?.ok?'Prepare ≈ '+grams(plan.total):'Weight to check'].join(' · '))+'</div>';
  report.textContent=status;
  note.textContent=[...fit,'Check the preview and have your jeweller confirm the fit.'].join(' ');
  undo.disabled=!stack.length;
  confirm.disabled=!stack.length||!!input.value.trim();
  view.change({cfg,v})
 }
 function preview(){
  try{
   const result=reviseRing(input.value,draft);
   stack.push(draft);if(stack.length>20)stack.shift();
   draft=result.model;input.value='';
   display('Previewing '+result.changes.join(', ')+'.'+(result.unmatched.length?' Could not apply “'+result.unmatched.join('”, “')+'”.':''))
  }catch(e){report.textContent=e.message;confirm.disabled=true}
 }
 display();
 $('edGenerate').onclick=preview;
 input.oninput=()=>{confirm.disabled=!stack.length||!!input.value.trim()};
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();preview()}};
 undo.onclick=()=>{if(stack.length){draft=stack.pop();input.value='';display('Last edit undone.')}};
 $('edReturn').onclick=back;
 confirm.onclick=()=>{if(!confirm.disabled)apply(draft)}
}

function designBrief(resume){
 if(invalidPlan())return;
 const examples=[
  ['Ocean waves','An organic silver ring with an oval blue sapphire','flow','silver',edStone('Blue sapphire'),'molten'],
  ['Rose & ruby','Thin 18K rose gold with a pear ruby and two diamond accents','classic','rose',edStone('Ruby','pear'),'half'],
  ['Satin twist','Twisted silver band with a satin finish, no stones','twist','silver']
 ];
 const canAsk=typeof commissionIdea==='function'&&typeof workshopBooking==='function'&&!deskRole;
 const options=names=>names.map(x=>'<option value="'+x+'">'+esc(tr(x))+'</option>').join('');
 show(title(tr('ideas'))+'<div id="edPreferences"><p class="edPrompt">'+tr('describe')+'</p>'+
  '<div class="edPersonal">'+
   '<label>'+tr('occasion')+'<select id="edOccasion"><option value="">'+tr('any')+'</option>'+options(['daily','engagement','wedding','anniversary','gift'])+'</select></label>'+
   '<label>'+tr('style')+'<select id="edMood"><option value="">'+tr('any')+'</option>'+options(['fine','fluid','twist','bold','vintage','floral','geometric'])+'</select></label>'+
   '<label>'+tr('perMaker')+'<input type="text" id="edSpend" inputmode="numeric" maxlength="14" autocomplete="off" placeholder="'+tr('any')+'"></label>'+
  '</div>'+
  '<div class="edCompose"><textarea id="edBrief" aria-label="'+esc(tr('ideas'))+'" rows="2" maxlength="320" placeholder="A delicate gold ring with an oval sapphire…"></textarea>'+
  '<button class="primary" id="edGenerate">'+tr('create')+I('arrow')+'</button></div>'+
  '<details id="edRefine"><summary>'+tr('refine')+'</summary><div class="vRow"><label>'+tr('metal')+'<select id="edBase"><option value="">'+tr('autoIdea')+'</option>'+options(Object.keys(metals))+'</select></label>'+
  '<label>'+tr('stone')+'<select id="edGem"><option value="auto">'+tr('autoIdea')+'</option><option value="">'+tr('plain')+'</option>'+stones.map(x=>'<option>'+esc(x[0])+'</option>').join('')+'</select></label><label id="edLimitLabel">'+tr('silver')+' (g)<input type="text" inputmode="decimal" min=".1" max="500" step=".001" placeholder="Optional" id="edLimit"></label></div></details>'+
  '<div class="edExamples">'+examples.map(([name,prompt])=>'<button title="'+esc(prompt)+'"><canvas width="340" height="216"></canvas><strong>'+name+'</strong></button>').join('')+'</div>'+
  '<button type="button" id="edCurrentText" class="link">Refine my current ring in words</button></div>'+
  '<button type="button" id="edChangeBrief" class="link" hidden></button>'+
  '<div id="edResults" aria-live="polite"></div>','vDialog edIdeas');
 const text=$('edBrief'),mood=$('edMood'),base=$('edBase'),gem=$('edGem'),limit=$('edLimit'),results=$('edResults'),generate=$('edGenerate'),refine=$('edRefine'),samples=modal.querySelector('.edExamples');
 const occasion=$('edOccasion'),spend=$('edSpend'),preferences=$('edPreferences'),change=$('edChangeBrief');
 const fields=[text,occasion,mood,spend,gem,base,limit];
 const readFields=()=>fields.map(el=>el.value);
 let ticket=0,timer,spin,priceRefresh,activeQuote;
 limit.value=currentSlot().goal??'';
 function reset(){
  clearTimeout(timer);clearTimeout(priceRefresh);ticket++;
  spin?.dispose();spin=null;activeQuote=null;
  results.replaceChildren();generate.disabled=false;
  $('edLimitLabel').hidden=!!base.value&&base.value!=='silver';
  samples.hidden=!!text.value.trim();
  spend.removeAttribute('aria-invalid');
  results.removeAttribute('aria-busy')
 }
 function refreshPrice(){if(activeQuote)activeQuote()}
 window.addEventListener('studio-rates',refreshPrice);
 window.addEventListener('offline',refreshPrice);
 reset();disposeGuide=()=>{
  clearTimeout(timer);clearTimeout(priceRefresh);ticket++;spin?.dispose();
  window.removeEventListener('studio-rates',refreshPrice);
  window.removeEventListener('offline',refreshPrice)
 };
 function interpret(){
  const q=parseBrief(text.value,c);
  if(limit.dataset.manual!=='yes')limit.value=q.target??currentSlot().goal??'';
  reset()
 }
 function schedule(){
  reset();timer=setTimeout(()=>create(false),650)
 }
 text.oninput=e=>{
  interpret();
  if(!e.isComposing&&text.value.trim().length>1)timer=setTimeout(()=>create(false),650)
 };
 text.onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();generate.click()}
 };
 samples.querySelectorAll('button').forEach((b,i)=>{
  const [,prompt,style,metal,stone,setting]=examples[i];
  const cfg={...newRing(),style,metal,bare:!stone};
  if(stone){cfg.gems=[stone];cfg.setting=setting}
  if(i===1){cfg.karat=18;cfg.width=1.65;cfg.gems.push(...['left','right'].map(side=>({...edStone('Diamond','round',1.8),side})))}
  if(i===2){cfg.finish='satin';cfg.width=3.1}
  renderTile(b,cfg,stone?RS.find(setting).v:0,()=>b.isConnected);
  b.onclick=()=>{text.value=prompt;gem.value='auto';base.value=mood.value='';interpret();generate.click()}
 });
 base.onchange=gem.onchange=mood.onchange=occasion.onchange=spend.oninput=schedule;
 limit.oninput=()=>{limit.dataset.manual='yes';schedule()};
 generate.onclick=()=>{text.blur();refine.open=false;create(true)};
 change.onclick=()=>{
  reset();preferences.hidden=false;change.hidden=true;modal.scrollTop=0;
  occasion.focus({preventScroll:true})
 };
 function price(model,goal){
  if(!rates||expiredRates()||navigator.onLine===false)return null;
  const chosen=goal&&rates.packages.find(pkg=>pkg.silver===goal);
  const quote=retail({pkg:chosen?.id||currentSlot().pkg},model.c,model.variant);
  return quote&&quote.pkg.price>0&&Number.isFinite(quote.cost)?quote:null
 }
 async function create(collapse){
  reset();samples.hidden=true;
  const budget=ideaBudget(spend.value);
  if(Number.isNaN(budget)){
   spend.setAttribute('aria-invalid','true');results.textContent=tr('wholeLkr');return
  }
  const parsed=parseBrief(text.value,c);
  const metal=base.value||(budget&&!parsed.metalChosen?'silver':parsed.metal);
  const target=metal==='silver'?RingDecimal.read(limit):null;
  if(metal==='silver'&&!limit.validity.valid){refine.open=true;results.textContent=limit.validationMessage;return}
  if(metal!=='silver'&&parsed.target!==null){
   results.textContent='Silver limits apply to sterling silver. For gold, remove the weight and check the final grams with your jeweller.';return
  }
  const id=ticket,current=()=>modal.open&&results.isConnected&&id===ticket;
  if(budget&&(!rates||expiredRates())&&navigator.onLine!==false){
   results.textContent=tr('working');await getRates();if(!current())return
  }
  const menu=!expiredRates()&&navigator.onLine!==false?rates:null;
  const prefs={occasion:occasion.value,mood:mood.value,metal,gem:gem.value,budget,pkg:currentSlot().pkg};
  if(!text.value.trim()&&!prefs.occasion&&!prefs.mood&&!budget&&prefs.gem==='auto'&&!c.bare) prefs.gem=c.gems[0].name;
  const q=personalBrief({...parsed,target},prefs,menu);
  if(q.diameter<10||q.diameter>35||![9,10,14,18,22].includes(q.karat)){results.textContent='Use an inside diameter of 10–35 mm and 9, 10, 14, 18 or 22K gold.';return}
  for(const [name,measurement,min,max,digits] of [['Band width',q.width,1.2,30,2],['Thickness',q.thickness,.9,8,2],['Gem length',q.length,1,18,2],['Gem width',q.across,1,18,2],['Diameter',q.diameter,10,35,3]]){
   if(measurement!=null&&(measurement<min||measurement>max||num(measurement,digits)!==measurement)){
    results.textContent=name+' must be '+min+'–'+max+' mm with up to '+digits+' decimal places.';return
   }
  }
  if(q.cut==='round'&&q.across&&q.across!==q.length){results.textContent='Use equal dimensions for a round stone or choose an oval.';return}
  generate.disabled=true;results.setAttribute('aria-busy','true');results.textContent=tr('working');
  try{
   let items=await suggestedDesigns(q,c,current);
   if(!items.length&&q.autoStock&&current())items=await suggestedDesigns({...q,target},c,current);
   if(budget&&current()){
    for(const item of items)item.rank=ideaRank(price(item.model,target),budget);
    items.sort((a,b)=>a.rank-b.rank)
   }
   if(!current())return;
   if(!items.length){results.textContent=target?'These dimensions need more silver. Try a narrower band or increase your allowance.':'Check the stone and band dimensions.';return}
   gallery(items,target,current,0,{occasion:q.occasion,budget,collapse})
  }catch(err){if(current())results.textContent='Try another size or metal.'}
  finally{if(current()){generate.disabled=false;results.removeAttribute('aria-busy')}}
 }
 $('edCurrentText').onclick=()=>editInWords({c,variant:currentHead()},()=>designBrief(),model=>{
  c=model.c;activeHead=v=model.variant;rack=null;stageKey=null;
  close();redraw();toast('Changes applied. Undo restores the previous design.')
 },currentSlot().goal);
 if(resume?.items){
  fields.forEach((el,i)=>el.value=resume.values[i]);
  if(resume.manual)limit.dataset.manual=resume.manual;
  reset();samples.hidden=true;
  const id=ticket;
  gallery(resume.items,resume.target,()=>modal.open&&results.isConnected&&id===ticket,resume.selected,resume.prefs)
 }
 function renderTile(b,cfg,v,current){
  b.setAttribute('aria-busy','true');
  StudioDisplay.exportView(b.firstElementChild,{cfg,v},viewData[0],{current})
   .catch(()=>{if(current())b.firstElementChild.replaceWith(styleName(cfg))})
   .finally(()=>b.removeAttribute('aria-busy'))
 }
 function gallery(items,target,current,first,prefs){
  if(prefs.collapse){
   preferences.hidden=true;change.hidden=false;
   change.textContent=[tr('changeBrief'),prefs.occasion&&tr(prefs.occasion),mood.value&&tr(mood.value),prefs.budget&&cash(prefs.budget)].filter(Boolean).join(' · ');
   modal.scrollTop=0;change.focus({preventScroll:true})
  }
  results.innerHTML='<div class="edStrip">'+items.map(({model:{c:cfg,variant}},i)=>'<button data-proposal="'+i+'" aria-label="'+esc([i+1,styleName(cfg),cfg.bare?profileName(cfg):RS.label(cfg,variant),cfg.width+' mm',finishes[cfg.finish]].join(' · '))+'"><canvas width="312" height="210"></canvas><span>'+(i+1)+'</span></button>').join('')+'</div>'+
   '<div class="edFocus"><div class="edOrbit"><canvas id="edIdeaLook" tabindex="0" aria-label="'+esc(tr('rotateIdea'))+'"></canvas><span>'+tr('rotateIdea')+'</span></div>'+
   '<div class="edCaption"><div id="edSpecs"></div><div id="edGuidePrice"></div><div class="edDecision">'+
   '<button id="edIdeaEdit" class="primary">'+tr('editIdea')+'</button>'+
   (canAsk?'<a class="secondary" id="edCustom">'+tr('requestQuote')+'</a>':'')+'</div>'+
   '<div class="edAlternates"><button type="button" id="edProposalText" class="link">'+tr('wordEdit')+'</button>'+
   (canAsk?'<a class="link" id="edAsk" target="_blank" rel="noopener noreferrer" aria-label="'+esc(tr('reviewDraft'))+'">WhatsApp ↗</a>':'')+'</div></div></div>';
  const buttons=Array.from(results.querySelectorAll('[data-proposal]')),ask=$('edAsk');
  let selected=-1;
  function select(index){
   if(!current()||selected===index)return;
   selected=index;
   const {model,plan}=items[index],{c:cfg,variant:v}=model;
   const [stone,...accents]=cfg.gems;
   const material=metalName(cfg)+(cfg.inlay?' + '+tr(cfg.inlay.metal):'');
   const detail=cfg.bare?tr('plain'):[cutLabel(stone.shape)+' '+stone.name.toLowerCase(),accents.length?accents.length+' × '+accents[0].name.toLowerCase():''].filter(Boolean).join(' + ');
   const build=[profileName(cfg),finishes[cfg.finish],cfg.width+' × '+cfg.thickness+' mm','Ø '+cfg.diameter+' mm',plan?'≈ '+grams(plan.total)+(cfg.inlay?' before inlay':''):''].filter(Boolean).join(' · ');
   $('edSpecs').innerHTML='<span>'+esc(material)+'</span><h3>'+esc(styleName(cfg))+'</h3><div>'+esc(detail)+'</div>'+(cfg.bare?'':'<div>'+esc(RS.label(cfg,v))+'</div>')+'<small>'+esc(build)+'</small>';
   activeQuote=()=>{
    clearTimeout(priceRefresh);
    if(!current())return;
    const quote=price(model,target),rank=ideaRank(quote,prefs.budget);
    const label=quote&&cfg.metal==='silver'?
     quote.pkg.name+' · '+(quote.unknown?tr('from')+' ':'')+cash(quote.cost)+' '+tr('eachMaker'):tr('quoteOnly');
    const note=rank===2?tr('overBudget'):quote?.unknown||!quote?tr('extras'):tr('estimateOnly');
    $('edGuidePrice').innerHTML='<strong>'+esc(label)+'</strong><small>'+esc(note)+'</small>';
    if(quote)priceRefresh=setTimeout(refreshPrice,Math.max(15,priceLifetime-(Date.now()-rateTime)+5))
   };
   activeQuote();
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
   if(spin)spin.change({cfg,v},viewData[0]);
   else spin=StudioDisplay.rotate($('edIdeaLook'),{cfg,v},viewData[0]);
   if(ask){
    ask.hidden=false;ask.removeAttribute('href');
    const custom=$('edCustom'),proposal=structuredClone(model);
    delete proposal.c.engraving;
    const pkg=price(model,target)?.pkg||designPackage(workshopPackages,currentSlot().pkg,cfg);
    proposal.package=pkg?.id;
    const summary=[material,styleName(cfg),finishes[cfg.finish],cfg.width+' mm',detail].join(' · ');
    workshopBooking(custom,[{pkg}],summary,cleanPass({rings:[proposal]}),true);
    commissionIdea(model).then(url=>{
     if(!current()||selected!==index)return;
     ask.href=url
    }).catch(()=>{if(current()&&selected===index){ask.hidden=true}})
   }
  }
  select(first);
  buttons.forEach((b,i)=>{
   b.onclick=()=>select(i);
   const {c:cfg,variant:v}=items[i].model;
   renderTile(b,cfg,v,current)
  });
  $('edIdeaEdit').onclick=()=>{if(current())applyModel(items[selected].model)};
  $('edProposalText').onclick=()=>{
   if(!current())return;
   const resume={items,target,selected,prefs:{...prefs,collapse:true},values:readFields(),manual:limit.dataset.manual};
   editInWords(items[selected].model,()=>designBrief(resume),applyModel,target)
  };
  function applyModel(model){
   placeRing(model);
   const slot=currentSlot();slot.goal=model.c.metal==='silver'?target:null;delete slot.source;
   const pkg=slot.goal&&!expiredRates()&&rates?.packages.find(x=>x.silver===slot.goal);
   if(pkg&&(model.c.bare||pkg.id!=='essential'))slot.pkg=pkg.id;
   close();redraw();if(guided)edShowStep(1);else showChosen()
  }
 }
}
function compareMetals(){
 const items=['silver','yellow','rose','white','red'].map(metal=>({model:{c:{...c,metal},variant:currentHead()}}));
 show(title(tr('compare'))+'<div class="edPicks metals3">'+items.map(({model:{c:cfg}},i)=>'<button data-choice="'+i+'" aria-pressed="'+(cfg.metal===c.metal)+'"><canvas width="480" height="320"></canvas><strong>'+tr(cfg.metal)+'</strong><span>'+(cfg.metal==='silver'?'925':c.karat+'K')+'</span></button>').join('')+'</div><p>'+tr('choose')+'</p>','vDialog edCompare');
 previews(items);
 modal.querySelectorAll('[data-choice]').forEach((b,i)=>b.onclick=()=>{
  c=items[i].model.c;redraw();close()
 })
}
function makeMatch(){
 if(invalidPlan())return;
 if(slots.length===2)return pairRings();
 const band={...structuredClone(c),bare:true,gems:newRing().gems};
 delete band.engraving;
 show(title(tr('pair')) +edButton('contour','round','Fit a contour band','primary edWide')+'<p>'+tr('matchPrompt')+'</p><label>'+tr('diameter')+' (mm)<input type="text" inputmode="decimal" min="10" max="35" step=".001" id="edPairSize" value="'+c.diameter+'" required></label><div class="edPicks" id="edPairOptions"></div>'+edButton('duet','round',sixLabel(0),'secondary edWide')+'','vDialog');
 const input=$('edPairSize'),holder=$('edPairOptions');
 function update(){
  const d=RingDecimal.read(input);if(!d){holder.textContent=input.validationMessage;return}
  const designs=[{...structuredClone(c)},{...band},{...band,finish:c.finish==='satin'?'polished':'satin',width:num(clamp(c.width*1.4,1.2,30))}];
  const names=['same','plain','contrast'];
  const items=designs.map((cfg,i)=>({model:{c:{...cfg,diameter:d},variant:i?0:currentHead()}}));
  holder.innerHTML=items.map((item,i)=>'<button data-partner="'+i+'" '+(!i?'id="vMatch"':'')+'><canvas width="300" height="235"></canvas><strong>'+tr(names[i])+'</strong><span>'+item.model.c.width+' mm</span></button>').join('');
  previews(items);
  holder.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
   remember();const s=currentSlot();
   slots.push({model:items[i].model,goal:s.goal,pkg:s.pkg});switchRing(1);if(guided)edShowStep(1)
  })
 }
 input.oninput=update;update()
}
// Propose changes as one reversible edit. Keep actual stone dimensions.
// A new setting or local cut still requires a jeweller's inspection.
async function designCheck(){
 if(invalidPlan())return;
 const original=ownRing(),head=original.variant;
 const check=inspectRing(),model=structuredClone(original.c),goal=currentSlot().goal;
 const notes=[...check.notes],adjustments=[],boxName='edFixes';
 const now=model.metal==='silver'?metalFor(model,head):null;
 if(goal&&now?.total>goal)notes.push('The ring needs '+grams(now.total-goal)+' more silver than your limit.');
 if(model.inlay)notes.push('Inlay metal and labour are quoted separately.');
 if(model.metal==='silver'&&!model.bare)notes.push('Setting metal is estimated. Confirm it with the jeweller.');
 if(check.minGauge<1.1||check.range.low<1.5){
  if(model.thickness<1.45||check.minGauge<1.1){
   model.thickness=num(clamp(model.thickness+Math.max(.1,1.3-check.minGauge),1.4,8));
   adjustments.push('Increase base thickness to '+model.thickness+' mm.')
  }
  if(check.range.low<1.5){
   model.width=num(clamp(model.width*1.6/Math.max(.1,check.range.low),1.6,30));
   adjustments.push('Increase base width to '+model.width+' mm.')
  }
 }
 const mounts=window.gemMounts(model,head);
 const spaced=cfg=>!window.seatConcerns(cfg,head).some(text=>text.includes('may touch'));
 if(mounts.length&&!spaced(model)){
  // Preserve traced and manually placed stones. Offer an automatic layout
  // only if it actually clears the complete row without moving the centre.
  if(!model.gems.some(g=>g.photoSeat||g.seatAngle!=null||g.seatWidth!=null||g.nest)){
   const candidate=structuredClone(model);
   for(const step of [.3,.55,.8,1.1,1.3]){
    const count={left:0,right:0};
    candidate.gems.forEach((g,i)=>{
     if(!i)return;
     const side=window.gemSide(g,i);
     g.offset=num((side==='left'?-1:1)*step*++count[side])
    });
    if(spaced(candidate)&&!window.seatConcerns(candidate,head).some(t=>t.includes('under the finger'))){
     model.gems=candidate.gems;
     adjustments.push('Space the accents farther apart. Keep their measured sizes.');break
    }
   }
  }
 }
 if(!model.bare&&model.gems.some(g=>['triangle','trillion','prism','kite','heart','shield','crystal'].includes(g.shape)))
  notes.push('Ask your jeweller to check support at each point and corner.');
 if(mounts.some(m=>Math.abs(m.track)>m.width/2))notes.push('A setting sits beyond the band edge. Move it closer or ask about adding support.');
 if(mounts.some(m=>2*m.across>window.bandSweep(model,head).at(m.angle).width*2.5)&&!['signet','dome'].includes(model.style)){
  Object.assign(model,shapedCopy(model,'dome'));model.style='dome';
  adjustments.push('Try broader dome shoulders to support the setting.')
 }
 show(title(tr('check'))+'<div class="vPanel">'+stat(tr('diameter'),model.diameter+' mm')+stat(tr('width'),check.range.text)+stat('Minimum centre gauge',num(check.minGauge)+' mm')+'</div><ul>'+notes.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul><div id="'+boxName+'"></div>'+(model.bare?'':edGroup([['arrange','sliders','Place stones'],['resize','gem',tr('resize')]]))+'<p>'+tr('confirmFit')+'</p>','vDialog');
 const box=$(boxName);
 if(!notes.length)box.textContent='No issues flagged by the basic checks.';
 if(goal&&now?.ok&&metalFor(model,head).total>goal){
  const fit=await stockRequest({model,variant:head,goal,axis:'width'});
  if(!box.isConnected)return;
  if(fit&&fit.value>=1.6&&(!adjustments.length||fit.value>=model.width)){
   model.width=fit.value;adjustments.push('Reduce the width to '+fit.value+' mm to fit '+goal+' g.')
  }else box.textContent='The silver limit and this shape may conflict. Use a simpler band or increase the allowance.'
 }
 if(!adjustments.length)return;
 const p=now?metalFor(model,head):null;
 box.insertAdjacentHTML('beforeend','<div class="vPanel">'+adjustments.map(esc).join('<br>')+(p?.ok?'<br>Prepare '+grams(p.total):'')+'</div><button class="primary edWide" id="edFix">'+tr('tryFix')+'</button>');
 $('edFix').onclick=()=>{placeRing({c:model,variant:head});redraw();close();toast('Check the new fit. Undo restores your previous design.')}
}
