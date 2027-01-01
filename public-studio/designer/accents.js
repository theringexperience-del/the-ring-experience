// Build a reversible preview. Existing individual cuts and placements stay
// untouched until the client explicitly edits that property or removes a seat.
function accentEditor(){
 if(c.bare||invalidPlan())return;
 const head=currentHead(),sides=['left','right'];
 const draft={...c,gems:c.gems.map((g,i)=>i?{...g,side:window.gemSide(g,i)}:{...g})};
 const gems=draft.gems;
 const count=k=>gems.slice(1).filter(g=>g.side===k).length;
 let mirror=count('left')===count('right'),index=0;
 const add=k=>{
  if(count(k)>=3)return;
  const partner=gems.filter(g=>g.side!==k&&g.side)[count(k)];
  const g=partner?{...partner}:edStone('Diamond','round',draft.setting==='channel'?Math.min(gems[0].width,8):1.8);
  if(partner&&g.offset)g.offset=-g.offset;
  if(!partner||count(k)===0)delete g.nest;
  gems.push({...g,side:k})
 };
 if(gems.length===1)sides.forEach(add);
 const step=k=>'<div class="acStep" id="ac'+k+'"><span></span><button type="button" data-ac="'+k+'" data-delta="-1" aria-label="Remove '+k+' stone">'+I('minus')+'</button><b></b><button type="button" data-ac="'+k+'" data-delta="1" aria-label="Add '+k+' stone">'+I('plus')+'</button></div>';
 show(title(tr('sideStones'))+'<div class="acStage"><canvas id="acLook" tabindex="0" aria-label="Drag to rotate the ring"></canvas></div>'+
 '<div id="acCounts">'+sides.map(step).join('')+'</div><label class="acLink"><input type="checkbox" id="acMirror" '+(mirror?'checked':'')+'>'+tr('together')+'</label>'+
 '<div id="acEdit"></div><p id="acNote" role="status"></p><div class="acFoot"><button class="secondary" data-do="close">'+tr('back')+'</button><button class="primary" id="acUse"></button></div>','vDialog acEditor');
 const model=()=>({cfg:{...draft,gems:gems.map(g=>({...g}))},v:head});
 const spin=StudioDisplay.rotate($('acLook'),model(),{az:0,elev:.09,roll:0,zoom:1.01});
 const fields=$('acEdit');
 function menu(id,label,values,current){
  return '<label>'+label+'<select id="'+id+'">'+(current==null?'<option value="" disabled selected>'+tr('mixed')+'</option>':'')+
   Object.entries(values).map(([k,x])=>'<option value="'+esc(k)+'" '+(k===String(current)?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>'
 }
 function paint(){
  for(const k of sides){
   const box=$('ac'+k),n=count(k);
   box.hidden=mirror&&k==='right';
   box.querySelector('span').textContent=mirror?tr('eachSide'):tr(k);
   box.querySelector('b').textContent=n;
   box.querySelector('[data-delta="-1"]').disabled=n===0;
   box.querySelector('[data-delta="1"]').disabled=n>=3
  }
  $('acUse').textContent=gems.length===1?tr('justCentre'):tr('useLayout')+' ('+gems.length+')';
  $('acNote').textContent=window.seatConcerns?.(draft,head)[0]||'';
  fields.innerHTML='';
  if(gems.length>1){
   if(index>=gems.length)index=0;
   const list=index?[gems[index]]:gems.slice(1);
   const same=get=>list.every(g=>get(g)===get(list[0]))?get(list[0]):null;
   const name=same(g=>g.name),mount=same(g=>g.mount||'auto');
   const names=Object.fromEntries(stones.map(([s])=>[s,s]));
   if(name&&!names[name])names[name]=name;
   const seats=gems.map((g,i)=>i?RS.position(draft,i)+' · '+g.name:tr('allSides'));
   fields.innerHTML=(gems.length>2?menu('acSeat',tr('change'),seats,index):'')+
    '<div class="acPair">'+menu('acStone',tr('stone'),names,name)+menu('acMount',tr('settings'),{auto:tr('auto'),...RS.mounts},mount)+'</div>';
   if($('acSeat'))$('acSeat').onchange=e=>{index=+e.target.value;paint()};
   $('acStone').onchange=e=>{
    const option=e.target.value;
    for(const g of list){
     if(g.name===option)continue;
     const {color,dome}=edStone(option);
     Object.assign(g,{name:option,color,dome});
     for(const k of ['depth','texture','tile','textureId'])delete g[k]
    }
    paint()
   };
   $('acMount').onchange=e=>{
    const opt=e.target.value;
    for(const g of list)if(opt==='auto')delete g.mount;else g.mount=opt;
    paint()
   }
  }
  spin.change(model())
 }
 $('acCounts').onclick=e=>{
  const b=e.target.closest('[data-ac]');if(!b||b.disabled)return;
  for(const k of mirror?sides:[b.dataset.ac]){
   if(+b.dataset.delta>0)add(k);
   else{const i=gems.findLastIndex(g=>g.side===k);if(i>0)gems.splice(i,1)}
  }
  index=0;paint()
 };
 $('acMirror').onchange=e=>{
  mirror=e.target.checked;
  if(mirror){
   const target=Math.max(...sides.map(count));
   for(const k of sides)while(count(k)<target)add(k)
  }
  index=0;paint()
 };
 $('acUse').onclick=()=>{
  if(!window.collectionModel({c:draft,variant:head})){toast('Check the stones before applying.');return}
  if(JSON.stringify(gems)!==JSON.stringify(c.gems)){
   c=draft;delete c.mounting;liveField=null;redraw()
  }
  close()
 };
 paint()
}
