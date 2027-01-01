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
 return {target,setting,strict:/\b(?:under|below|less than)\s*\d/.test(words),diameter,metal,secondary,karat,theme,plain,stone,cut,finish,profile,head,style,family,weightStyle,width,thickness,accents:accentCount>0,accentCount,accentStone,sides:Math.ceil(accentCount/2),length,across}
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
 const size=brief.weightStyle==='slim'?[1.65,2,1.8,1.45,2.15]:brief.weightStyle==='bold'||brief.theme==='bold'?[7,6,5.5,8,5]:brief.theme==='fine'?[2.3,1.9,2.6,3.2,2.1]:[3.1,4.2,2.6,3.6,2.3];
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

function designBrief(){
 if(invalidPlan())return;
 const examples=[
  ['Ocean waves','An organic silver ring with an oval blue sapphire','flow','silver',edStone('Blue sapphire'),'molten'],
  ['Rose & ruby','Thin 18K rose gold with a pear ruby and two diamond accents','classic','rose',edStone('Ruby','pear'),'half'],
  ['Satin twist','Twisted silver band with a satin finish, no stones','twist','silver']
 ];
 const canAsk=typeof commissionIdea==='function'&&!deskRole;
 show(title(tr('ideas'))+'<p class="edPrompt">'+tr('describe')+'</p>'+
  '<div class="edCompose"><textarea id="edBrief" aria-label="'+esc(tr('ideas'))+'" rows="2" maxlength="320" placeholder="A delicate gold ring with an oval sapphire…"></textarea>'+
  '<button class="primary" id="edGenerate">'+tr('create')+I('arrow')+'</button></div>'+
  '<details id="edRefine"><summary>'+tr('refine')+'</summary><div class="vRow"><label>'+tr('style')+'<select id="edMood">'+['fine','fluid','twist','bold'].map(x=>'<option value="'+x+'">'+tr(x)+'</option>').join('')+'</select></label><label>'+tr('metal')+'<select id="edBase">'+Object.keys(metals).map(x=>'<option value="'+x+'">'+tr(x)+'</option>').join('')+'</select></label>'+
  '<label>'+tr('stone')+'<select id="edGem"><option value="">'+tr('plain')+'</option>'+stones.map(x=>'<option>'+esc(x[0])+'</option>').join('')+'</select></label><label id="edLimitLabel">'+tr('silver')+' (g)<input type="text" inputmode="decimal" min=".1" max="500" step=".001" placeholder="Optional" id="edLimit"></label></div></details>'+
  '<div class="edExamples">'+examples.map(([name,prompt])=>'<button title="'+esc(prompt)+'"><canvas width="340" height="216"></canvas><strong>'+name+'</strong></button>').join('')+'</div>'+
  '<div id="edResults" aria-live="polite"></div>','vDialog edIdeas');
 const text=$('edBrief'),mood=$('edMood'),base=$('edBase'),gem=$('edGem'),limit=$('edLimit'),results=$('edResults'),generate=$('edGenerate'),refine=$('edRefine'),samples=modal.querySelector('.edExamples');
 let ticket=0,timer,spin;
 base.value=c.metal;gem.value=c.bare?'':c.gems[0].name;limit.value=currentSlot().goal??'';
 function reset(){
  if(!text.value.trim())results.style.removeProperty('--previous');
  else if(results.querySelector('.edStrip'))results.style.setProperty('--previous',results.offsetHeight+'px');
  clearTimeout(timer);ticket++;
  spin?.dispose();spin=null;
  results.replaceChildren();generate.disabled=false;
  $('edLimitLabel').hidden=base.value!=='silver';
  samples.hidden=!!text.value.trim()&&!!results.style.getPropertyValue('--previous');
  results.removeAttribute('aria-busy')
 }
 reset();disposeGuide=()=>{clearTimeout(timer);ticket++;spin?.dispose()};
 function interpret(){
  const q=parseBrief(text.value,c);
  limit.value=q.target??currentSlot().goal??'';
  base.value=q.metal;mood.value=q.theme;
  gem.value=q.plain?'':q.stone||'';
  reset()
 }
 function schedule(){
  reset();timer=setTimeout(create,650)
 }
 text.oninput=e=>{
  interpret();
  if(!e.isComposing&&text.value.trim().length>1)timer=setTimeout(create,650)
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
  b.onclick=()=>{text.value=prompt;interpret();generate.click()}
 });
 base.onchange=gem.onchange=mood.onchange=limit.oninput=schedule;
 generate.onclick=()=>{text.blur();refine.open=false;create()};
 async function create(){
  reset();
  if(!samples.hidden)results.style.setProperty('--previous',samples.offsetHeight+'px');
  samples.hidden=true;
  const target=base.value==='silver'?RingDecimal.read(limit):null;
  if(base.value==='silver'&&!limit.validity.valid){refine.open=true;results.textContent=limit.validationMessage;return}
  const parsed=parseBrief(text.value,c);
  if(base.value!=='silver'&&parsed.target!==null){
   results.textContent='Silver limits apply to sterling silver. For gold, remove the weight and check the final grams with your jeweller.';return
  }
  const q={...parsed,theme:mood.value,metal:base.value,target,plain:!gem.value,stone:gem.value};
  if(q.theme!==parsed.theme)q.style=q.family=q.weightStyle=undefined;
  if(q.diameter<10||q.diameter>35||![9,10,14,18,22].includes(q.karat)){results.textContent='Use an inside diameter of 10–35 mm and 9, 10, 14, 18 or 22K gold.';return}
  for(const [name,measurement,min,max,digits] of [['Band width',q.width,1.2,30,2],['Thickness',q.thickness,.9,8,2],['Gem length',q.length,1,18,2],['Gem width',q.across,1,18,2],['Diameter',q.diameter,10,35,3]]){
   if(measurement!=null&&(measurement<min||measurement>max||num(measurement,digits)!==measurement)){
    results.textContent=name+' must be '+min+'–'+max+' mm with up to '+digits+' decimal places.';return
   }
  }
  if(q.cut==='round'&&q.across&&q.across!==q.length){results.textContent='Use equal dimensions for a round stone or choose an oval.';return}
  const id=ticket,current=()=>modal.open&&results.isConnected&&id===ticket;
  generate.disabled=true;results.setAttribute('aria-busy','true');results.textContent=tr('working');
  try{
   const items=await suggestedDesigns(q,c,current);
   if(!current())return;
   if(!items.length){results.textContent=target?'These dimensions need more silver. Try a narrower band or increase your allowance.':'Check the stone and band dimensions.';return}
   gallery(items,target,current)
  }catch(err){if(current())results.textContent='Try another size or metal.'}
  finally{if(current()){generate.disabled=false;results.removeAttribute('aria-busy')}}
 }
 function renderTile(b,cfg,v,current){
  b.setAttribute('aria-busy','true');
  StudioDisplay.exportView(b.firstElementChild,{cfg,v},viewData[0],{current})
   .catch(()=>{if(current())b.firstElementChild.replaceWith(styleName(cfg))})
   .finally(()=>b.removeAttribute('aria-busy'))
 }
 function gallery(items,target,current){
  results.innerHTML='<div class="edStrip">'+items.map(({model:{c:cfg,variant}},i)=>'<button data-proposal="'+i+'" aria-label="'+esc([i+1,styleName(cfg),cfg.bare?profileName(cfg):RS.label(cfg,variant),cfg.width+' mm',finishes[cfg.finish]].join(' · '))+'"><canvas width="312" height="210"></canvas><span>'+(i+1)+'</span></button>').join('')+'</div>'+
   '<div class="edFocus"><div class="edOrbit"><canvas id="edIdeaLook" tabindex="0" aria-label="'+esc(tr('rotateIdea'))+'"></canvas><span>'+tr('rotateIdea')+'</span></div>'+
   '<div class="edCaption"><div id="edSpecs"></div><div class="edDecision">'+(canAsk?'<a class="primary" id="edAsk" target="_blank" rel="noopener noreferrer">'+tr('commission')+'</a>':'')+
   '<button id="edIdeaEdit" class="'+(canAsk?'secondary':'primary')+'">'+tr('editIdea')+'</button></div>'+
   (canAsk?'<small id="edAskNote">'+tr('reviewDraft')+'</small>':'')+'</div></div>';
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
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
   if(spin)spin.change({cfg,v},viewData[0]);
   else spin=StudioDisplay.rotate($('edIdeaLook'),{cfg,v},viewData[0]);
   if(ask){
    ask.hidden=false;ask.removeAttribute('href');$('edAskNote').textContent=tr('reviewDraft');
    commissionIdea(model).then(url=>{
     if(!current()||selected!==index)return;
     ask.href=url
    }).catch(()=>{if(current()&&selected===index){ask.hidden=true;$('edAskNote').textContent='Open this design to share it with the workshop.'}})
   }
  }
  select(0);
  buttons.forEach((b,i)=>{
   b.onclick=()=>select(i);
   const {c:cfg,variant:v}=items[i].model;
   renderTile(b,cfg,v,current)
  });
  $('edIdeaEdit').onclick=()=>{
   if(!current())return;
   placeRing(items[selected].model);
   const slot=currentSlot();slot.goal=target;delete slot.source;
   const pkg=rates?.packages.find(x=>x.silver===target);
   if(pkg)slot.pkg=pkg.id;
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
