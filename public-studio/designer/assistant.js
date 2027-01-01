// A local brief interpreter. The inverse silver calculation is the same one
// used for the edited model. No personal text or measurements leave the tab.
function parseBrief(text,model){
 const words=text.normalize('NFKC').toLowerCase().replace(/(\d),(\d)/g,'$1.$2');
 const symbol=(re,def)=>{const m=words.match(re);return m?Number(m[1]):def};
 const target=symbol(/(\d+(?:\.\d+)?)\s*(?:grams?|grammi|grammes|g|ග්‍රෑම්|கிராம்)(?![a-z])/,null);
 const us=symbol(/\bus\s*(?:ring\s*)?(?:size\s*)?(\d+(?:\.\d+)?)/,null);
 const around=symbol(/(?:circumference|around|circonferenza)\s*[:=]?\s*(\d+(?:\.\d+)?)/,null);
 const diameter=us!==null?(usSizes.find(([s])=>+s===us)?.[1]??-1):around!==null?num(around/Math.PI,3):
  symbol(/(?:ø|diameter|size|inside)\s*[:=]?\s*(\d+(?:\.\d+)?)/,symbol(/(\d+(?:\.\d+)?)\s*mm\s*(?:inside|diameter)/,model.diameter));
 const width=symbol(/(?:width|wide|larghezza|breite)\s*[:=]?\s*(\d+(?:\.\d+)?)/,symbol(/(\d+(?:\.\d+)?)\s*mm\s*(?:wide|width|band|shank)/,null));
 const thickness=symbol(/(?:thickness|gauge|spessore)\s*[:=]?\s*(\d+(?:\.\d+)?)/,symbol(/(\d+(?:\.\d+)?)\s*mm\s*thick/,null));
 const stoneSize=words.match(/(\d+(?:\.\d+)?)\s*(?:mm\s*)?[x×]\s*(\d+(?:\.\d+)?)\s*mm/);
 const length=stoneSize?Math.max(+stoneSize[1],+stoneSize[2]):symbol(/(\d+(?:\.\d+)?)\s*mm\s*(?:round|oval|pear|ruby|sapphire|gem|stone|diamond)/,null);
 const across=stoneSize?Math.min(+stoneSize[1],+stoneSize[2]):null;
 const karat=symbol(/(\d+)\s*(?:k|kt|karat|carat)\b/,model.karat);
 const metal=/silver|argent|silber|plata|prata|රිදී|வெள்ளி/.test(words)?'silver':/\bred[ -]gold\b|rotgold|oro rosso|or rouge|oro rojo|ouro vermelho|රතු රන්|சிவப்புத் தங்கம்/.test(words)?'red':/rose gold|pink gold|oro rosa|or rose/.test(words)?'rose':/white gold|oro bianco|or blanc/.test(words)?'white':/gold|oro\b|\b\d+\s*(?:k|kt|karat)\b|රන්|தங்கம்/.test(words)?'yellow':target?'silver':model.metal;
 const theme=/organic|liquid|tide|flow|natural|melt|fluid|onda|welle|ocean|wave/.test(words)?'fluid':
 /twist|braid|rope|interlock|wov|loop/.test(words)?'twist':
 /bold|wide|signet|statement|chunky|thick/.test(words)?'bold':'fine';
 const plain=/no (?:gem|stone)|without (?:a |any )?(?:gem|stone)|plain|band only|no diamond|sin piedra|senza pietr/.test(words);
 const species=words.replace(/emerald[ -]cut/g,'');
 const found=stones.find(([name])=>species.includes(name.toLowerCase().replace('’',"'"))||species.includes(name.toLowerCase()))||
  (/sapphire|zaffiro|saphir|zafiro|நீலக்கல்/.test(words)?stones[0]:null);
 const cut=/crystal[ -]prism/.test(words)?'crystal':/half[ -]moon/.test(words)?'halfmoon':/triangular(?![ -]prism)/.test(words)?'triangle':shapes.find(x=>x==='emerald'?/emerald[ -]cut/.test(words):new RegExp('\\b'+x+'\\b').test(words))||
  (length!==null&&!across?'round':undefined);
 const finish=Object.keys(finishes).find(x=>words.includes(x))||(/matte|matt\b/.test(words)?'satin':undefined);
 const setting=[['flush',/\b(?:flush|gypsy|burnish(?:ed)?)\b/],['channel',/\bchannel\b/],['solitaire',/\bsolitaire\b/],['driftClaw',/organic (?:claw|prong)/],['reef',/\b(?:cluster|reef)\b/],['raw',/freeform|raw stone/],['molten',/molten|organic (?:rim|setting|bezel)/],['eastWest',/(?:side|east[ -]west)[ -]bezel/],['ropeRim',/rope[ -](?:rim|bezel)/],['scallop',/scallop/],['splitSix',/split(?:[ -]shank)?(?: with)?[ -](?:six|6)/],['eight',/(?:eight|8)[ -]?(?:claw|prong)/],['vintage',/leaf[ -](?:claw|prong)/],['tulip',/tulip/],['sunburst',/sunburst/],['half',/half[ -]bezel/],['step',/step(?:ped)?[ -]bezel/],['splitClaw',/split(?:[ -]shank)?(?: with)?[ -](?:claw|prong)/],['six',/(?:six|6)[ -]?(?:claw|prong)/],['twin',/(?:double|twin|paired)[ -](?:claw|prong)/],['compass',/compass/],['petal',/petal|floral basket/],['milgrain',/mil[l]?[ -]?grain/]].find(([,pattern])=>pattern.test(words))?.[0];
 const head=setting?RS.find(setting).v:/bezel/.test(words)?0:/claw|prong/.test(words)?1:/split[ -]shank/.test(words)?2:/halo/.test(words)?3:null;
 const style=Object.keys(R.styles).find(k=>new RegExp('\\b'+k+'s?\\b').test(words.replace(/double[ -](claw|prong)|rope[ -](rim|bezel)/g,'')));
 const sides=/(?:7|seven)[ -]stone|(?:6|six) (?:accent|side)|three (?:on )?each side/.test(words)?3:/(?:5|five)[ -]stone|(?:4|four) (?:accent|side)|two (?:on )?each side/.test(words)?2:1;
 const accents=sides>1||/trilogy|three[ -]stone|3[ -]stone|two (?:accent|side)|side stones/.test(words);
 return {target,setting,strict:/\b(?:under|below|less than)\s*\d/.test(words),diameter,metal,karat,theme,plain,stone:found?.[0],cut,finish,head,style,width,thickness,accents,sides,length,across}
}
function edStone(name,shape='oval',length=5,width=3.5){
 const color=stones.find(x=>x[0]===name)?.[1]||stones[0][1];
 return {name,shape,color,length,width:shape==='round'?length:width,dome:['Opal','Pearl','Moonstone','Cat’s eye'].includes(name)}
}
const edStyles={fine:['classic','taper','wave'],fluid:['flow','tide','pebble'],twist:['twist','rope','double'],bold:['signet','dome','ridge']};
async function suggestedDesigns(brief,base,isCurrent){
 // A strict ceiling also stays below the request at displayed precision.
 const maxStock=brief.target&&brief.strict?num(brief.target-.01,3):brief.target;
 const out=[],sets=[...new Set([brief.style,...edStyles[brief.theme]].filter(Boolean))];
 for(const [i,style] of [...sets,'classic','wave','taper'].entries()){
  if(out.length===3||!isCurrent())break;
  if(out.some(d=>d.model.c.style===style))continue;
  const variant=brief.plain?0:brief.head??[0,1,0][i%3];
  const length=brief.length??5;
  const gem=brief.stone?edStone(brief.stone,brief.cut||'oval',length,brief.across??Math.min(length,Math.max(1,num(length*.7)))):null;
  const cfg={...newRing(),style,diameter:brief.diameter,metal:brief.metal,karat:brief.karat,
   bare:brief.plain||!gem,profile:i%3===1?'flat':'round',finish:brief.finish||['polished','satin','brushed'][i%3],
   width:brief.theme==='bold'?6:brief.theme==='fine'?2.3:3.1,thickness:[1.5,1.35,1.65][i%3],allowance:base.allowance??10};
  if(!cfg.bare&&brief.setting)cfg.setting=brief.setting;
  if(gem)cfg.gems=brief.accents?[gem,...Array.from({length:2*(brief.sides||1)},(_,i)=>({...edStone('Diamond','round',brief.sides>1?1.7:2.2),side:i%2?'right':'left'}))]:[gem];
  if(brief.width!=null)cfg.width=brief.width;
  if(brief.thickness!=null)cfg.thickness=brief.thickness;
  if(base.goldStandard)cfg.goldStandard=base.goldStandard;
  if(base.engraving)cfg.engraving=base.engraving;
  if(cfg.metal==='silver'&&brief.target&&!brief.width){
   let match=await stockRequest({model:cfg,variant,goal:maxStock,axis:'width'});
   if(!match&&!brief.thickness){cfg.thickness=1.15;match=await stockRequest({model:cfg,variant,goal:maxStock,axis:'width'})}
   if(!match||match.value<1.45)continue;
   cfg.width=Math.min(match.value,brief.theme==='fine'?3.3:brief.theme==='bold'?14:8.5);
  }
  const plan=cfg.metal==='silver'?await stockRequest({model:cfg,variant}):null;
  if(plan&&(!plan.ok||brief.target&&plan.total>maxStock))continue;
  if(window.collectionModel({c:cfg,variant}))out.push({model:{c:cfg,variant},plan})
 }
 return out
}
function designBrief(){
 if(invalidPlan())return;
 show(title(tr('ideas'))+'<p>'+tr('describe')+'</p><textarea id="edBrief" rows="2" maxlength="230" placeholder="3 g silver, blue sapphire, elegant organic band"></textarea>'+
 '<div class="vChips edExamples"><button>5 g silver, ocean waves, oval blue sapphire</button><button>3 g silver, plain twist</button><button>18K rose gold, 5 × 3 mm ruby, two accents</button></div>'+
 '<div class="vRow"><label>'+tr('style')+'<select id="edMood">'+['fine','fluid','twist','bold'].map(x=>'<option value="'+x+'">'+tr(x)+'</option>').join('')+'</select></label><label>'+tr('metal')+'<select id="edBase">'+Object.keys(metals).map(x=>'<option value="'+x+'">'+tr(x)+'</option>').join('')+'</select></label></div>'+
 '<div class="vRow"><label>'+tr('stone')+'<select id="edGem"><option value="">'+tr('plain')+'</option>'+stones.map(x=>'<option>'+esc(x[0])+'</option>').join('')+'</select></label><label id="edLimitLabel">'+tr('silver')+' (g)<input type="text" inputmode="decimal" min=".1" max="500" step=".001" placeholder="Optional" id="edLimit"></label></div><button class="primary edWide" id="edGenerate">'+tr('create')+I('arrow')+'</button><div id="edResults" aria-live="polite"></div>','vDialog edIdeas');
 const text=$('edBrief'),mood=$('edMood'),base=$('edBase'),gem=$('edGem'),limit=$('edLimit'),results=$('edResults'),generate=$('edGenerate');
 let ticket=0;
 base.value=c.metal;gem.value=c.bare?'':c.gems[0].name;limit.value=currentSlot().goal||'';
 function adjust(){
  ticket++;results.innerHTML='';generate.disabled=false;
  $('edLimitLabel').hidden=base.value!=='silver'
 }
 function interpret(){
  const q=parseBrief(text.value,c);
  limit.value=q.target??currentSlot().goal??'';
  base.value=q.metal;mood.value=q.theme;
  gem.value=q.plain?'':q.stone||(c.bare?'':c.gems[0].name);adjust()
 }
 text.oninput=interpret;
 for(const b of modal.querySelectorAll('.edExamples button'))b.onclick=()=>{text.value=b.textContent;interpret()};
 base.onchange=gem.onchange=mood.onchange=limit.oninput=adjust;adjust();
 generate.onclick=async()=>{
  const target=base.value==='silver'?RingDecimal.read(limit):null;
  if(base.value==='silver'&&!limit.validity.valid){limit.reportValidity();return}
  if(base.value!=='silver'&&parseBrief(text.value,c).target!==null){
   results.textContent='Silver limits apply to sterling silver. For gold, remove the weight and check the final grams with your jeweller.';return
  }
  const q={...parseBrief(text.value,c),theme:mood.value,metal:base.value,target,plain:!gem.value,stone:gem.value};
  if(q.diameter<10||q.diameter>35||![9,10,14,18,22].includes(q.karat)){results.textContent='Use an inside diameter of 10–35 mm and 9, 10, 14, 18 or 22K gold.';return}
  for(const [name,measurement,min,max,digits] of [['Band width',q.width,1.2,30,2],['Thickness',q.thickness,.9,8,2],['Gem length',q.length,1,18,2],['Gem width',q.across,1,18,2],['Diameter',q.diameter,10,35,3]]){
   if(measurement!=null&&(measurement<min||measurement>max||num(measurement,digits)!==measurement)){
    results.textContent=name+' must be '+min+'–'+max+' mm with up to '+digits+' decimal places.';return
   }
  }
  if(q.cut==='round'&&q.across&&q.across!==q.length){results.textContent='Use equal dimensions for a round stone or choose an oval.';return}
  const id=++ticket,current=()=>results.isConnected&&id===ticket;
  generate.disabled=true;results.textContent='…';
  try{
   const items=await suggestedDesigns(q,c,current);
   if(!current())return;
   if(!items.length){results.textContent=target?'These dimensions need more silver. Try a narrower band or increase your allowance.':'Check the stone and band dimensions.';return}
   results.innerHTML='<p>'+esc([(q.metal==='silver'?'':q.karat+'K ')+tr(q.metal),q.stone?(q.cut?cap(q.cut)+' ':'')+q.stone+(q.accents?' + '+2*q.sides+' diamonds':''):tr('plain'),'Ø '+q.diameter+' mm'].join(' · '))+'</p><div class="edPicks">'+items.map(({model,plan},i)=>'<button data-proposal="'+i+'"><canvas width="330" height="255"></canvas><strong>'+esc(styleName(model.c))+'</strong>'+(model.c.bare?'':'<span>'+RS.label(model.c,model.variant)+'</span>')+'<span>'+model.c.width+' × '+model.c.thickness+' mm</span><b>'+(plan?grams(plan.total):model.c.karat+'K')+'</b></button>').join('')+'</div><p>'+tr('choose')+(target?' '+tr('reserve'):'')+'</p>';
   previews(items);results.scrollIntoView({block:'nearest'});
   for(const b of results.querySelectorAll('button'))b.onclick=()=>{
    placeRing(items[+b.dataset.proposal].model);currentSlot().goal=target;
    const pkg=rates?.packages.find(x=>x.silver===target);
    if(pkg)currentSlot().pkg=pkg.id;
    close();redraw();if(guided)edShowStep(1);else showChosen()
   }
  }catch{if(current())results.textContent='Try another size or metal.'}
  finally{if(current())generate.disabled=false}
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
