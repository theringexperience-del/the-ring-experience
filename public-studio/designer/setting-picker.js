const RS=window.RingSettings;
function settingOptions(){
 return selectOptions(Object.fromEntries(RS.items.map(x=>[x.id,x.name])),RS.option(c,currentHead()).id)
}
function changeSetting(id){
 if(c.bare||id===RS.option(c,currentHead()).id||!RS.find(id))return;
 const d=RS.design(c,id);
 c=d.cfg;v=activeHead=d.v;
 liveField=null;redraw()
}
// Store the centre setting and side layout only. A preset can never replace
// the client's centre stone, size, engraving, metal, images or band design.
function rsStorage(save){
 let store=sessionStorage,key=(typeof sessionPrefix==='string'?sessionPrefix:'')+'studio.mounts';
 
 if(save){store.setItem(key,JSON.stringify(save));return}
 const data=JSON.parse(store.getItem(key)||'[]');
 return Array.isArray(data)?data:[]
}
function rsPreset(model,title){
 const checked=window.collectionModel(model);
 if(!checked||checked.c.bare||typeof title!=='string'||!title.trim())return null;
 const {c:m,variant}=checked;
 const id=RS.option(m,variant).id;
 const sides=m.gems.slice(1).map((g,i)=>{
  const name=stones.find(([n])=>n===model.c.gems[i+1].name)?.[0]||stones.find(([,col])=>col===g.color.toLowerCase())?.[0]||'Custom stone';
  return {...g,name}
 });
 return {id,title:title.trim().slice(0,48),sides,scale:m.gems[0].mountScale||1}
}
function settingPicker(){
 if(c.bare||invalidPlan())return;
 const original=RS.option(c,currentHead());
 const category=x=>['molten','reef','driftClaw','raw'].includes(x.id)?4:['flush','channel','solitaire'].includes(x.id)?5:x.v;
 const filters=['Bezels','Claws','Split bands','Halos','Organic','Flush, channel & solitaire'].map((s,i)=>'<option value="'+i+'">'+s+' · '+RS.items.filter(x=>category(x)===i).length+'</option>').join('');
 show(title('Stone settings').replace(closeBtn,'<button id="rsSheet" class="link" title="Download all '+RS.items.length+' settings">'+I('download')+' Sheet</button>'+closeBtn)+
 '<div class="rsBody"><section class="rsPreview"><div class="rsStage"><canvas id="rsLive" tabindex="0" aria-label="Rotate preview by dragging or using arrow keys"></canvas><div><button id="rsTop">Top</button><button id="rsSide">Side</button><button id="rsTurn">'+I('rotate')+' 3D</button></div></div>'+
 '<div class="rsInfo" aria-live="polite"><strong id="rsTitle"></strong><p id="rsNote"></p><label id="rsFitLabel" hidden><input id="rsFit" type="checkbox" checked><span></span></label></div></section>'+
 '<div class="rsChoose"><div class="rsFilters"><select id="rsFilter" aria-label="Setting group"><option value="all">All '+RS.items.length+' settings</option>'+filters+'<option value="saved">My settings</option><option value="studio">Studio collection</option></select>'+
 '<button class="link" id="rsNew">'+I('plus')+' Save preset</button></div>'+
 '<div id="rsNameForm" hidden><label>Preset name<input id="rsName" maxlength="48" autocomplete="off"></label><p>Keep this centre setting and side stones '+(client?'in this tab until the session ends.':'on this device.')+'</p><div><button class="link" id="rsCancel">Cancel</button><button class="primary" id="rsSave">Save</button></div></div>'+
 '<section id="rsCards" aria-label="Choose a setting"></section></div></div>'+
 '<div class="rsFoot"><button class="secondary" id="rsOriginal" aria-pressed="false">Compare original</button><button id="rsApply" class="primary">Use setting '+I('check')+'</button></div>','rsPicker');
 const live=$('rsLive'),grid=$('rsCards'),compare=$('rsOriginal'),filter=$('rsFilter'),form=$('rsNameForm');
 let chosen=original,before=false,revision=0,options=[],preset=null,saved=[];
 const angle={az:.31,elev:.38,roll:.06,zoom:1};
 const current=()=>grid.isConnected&&modal.open;
 // Never change measured stones on reopening or when applying a saved setting.
 // Show the suggested workshop proportions as a reversible, labelled option.
 function fitOption(x){
  if(x===original)return '';
  if(x.id==='solitaire'&&c.gems.length>1)return 'Centre only · remove side stones';
  if(x.id==='channel')return 'Fit '+Math.max(5,c.gems.length)+' round stones · 2.1 mm';
  if(x.id==='flush'&&window.seatConcerns?.(RS.design(c,x.id).cfg,x.v).length)return 'Fit round stones · 2.2 mm';
  return ''
 }
 function model(x,p,fit=false){
  const d=RS.design(c,x.id);
  if(p)d.cfg.gems=[{...c.gems[0],mountScale:p.scale??1},...p.sides.map(g=>({...g}))];
  if(!p&&fit&&fitOption(x)){
   const cfg=d.cfg;
   if(x.id==='solitaire')cfg.gems=cfg.gems.slice(0,1);
   else{
    const channel=x.id==='channel',size=channel?2.1:2.2;
    const count=channel?Math.max(5,c.gems.length):c.gems.length;
    cfg.gems=Array.from({length:count},(_,i)=>{
     const gem=c.gems[i];
     return {shape:'round',width:size,length:size,name:gem?.name||'Diamond',color:gem?.color||'#e8eef4',dome:false,turn:0}
    });
    cfg.shoulderSpan=window.bandFootprint(c,currentHead());
    cfg.turn=0
   }
   delete cfg.trace;delete cfg.ref;delete cfg.match
  }
  return d
 }
 const suggested=()=>(!preset&&!before&&$('rsFit').checked&&fitOption(chosen));
 const design=()=>before?model(original):model(chosen,preset,!!suggested());
 const rot=StudioDisplay.rotate(live,design(),angle);
 function mark(){
  for(const b of grid.querySelectorAll('[data-rs]')){
   const row=options[b.dataset.row];
   b.setAttribute('aria-pressed',String(chosen===row.x&&preset===row.p))
  }
 }
 function display(){
  const x=before?original:chosen,p=before?null:preset;
  const d=design();
  const note=before||p?'':fitOption(x);
  $('rsFitLabel').hidden=!note;
  $('rsFitLabel').lastElementChild.textContent=note;
  $('rsTitle').textContent=(before?'Original · ':'')+x.name;
  $('rsNote').textContent=(p?'Keeps your centre, replaces side stones ('+p.sides.length+'). ':x.note);
  if(note)$('rsNote').textContent=suggested()?(x.id==='solitaire'?'One stone in a raised basket.':'Band unchanged · '+d.cfg.width+' × '+d.cfg.thickness+' mm.'):'Keep your original stones and band.';
  if((p||['channel','flush'].includes(x.id))&&window.seatConcerns?.(d.cfg,d.v).length)$('rsNote').textContent+=' Check fit.';
  compare.disabled=chosen===original&&!preset;
  compare.textContent=before?'Show new setting':'Compare original';
  compare.setAttribute('aria-pressed',String(before));
  $('rsApply').disabled=before||!form.hidden;
  $('rsNew').disabled=before||!form.hidden;
  mark();rot.change(d)
 }
 grid.onclick=e=>{
  const del=e.target.closest('[data-drop]');
  if(del){
   if(!del.hasAttribute('data-confirm')){del.dataset.confirm='';del.textContent='Remove?';return}
   const next=saved.filter((_,i)=>i!==+del.dataset.drop);
   try{rsStorage(next)}catch{toast('Could not remove this preset.');return}
   if(preset===saved[+del.dataset.drop]){chosen=original;preset=null;before=false;display()}
   load();return
  }
  const b=e.target.closest('[data-rs]');if(!b)return;
  const row=options[b.dataset.row];
  chosen=row.x;preset=row.p;before=false;display()
 };
 $('rsFit').onchange=display;
 compare.onclick=()=>{before=!before;display()};
 $('rsApply').onclick=()=>{
  if(!preset&&!suggested()){close();changeSetting(chosen.id);return}
  const d=design();
  if(!window.collectionModel({c:d.cfg,variant:d.v})){toast('This setting does not fit that design.');return}
  c=d.cfg;v=activeHead=d.v;
  if(c.trace)c.trace={...c.trace,slots:c.trace.slots.slice(0,1)};
  liveField=null;close();redraw()
 };
 $('rsTop').onclick=()=>rot.change(design(),{...viewData[1],zoom:1.04});
 $('rsSide').onclick=()=>rot.change(design(),viewData[2]);
 $('rsTurn').onclick=()=>rot.change(design(),angle);
 function presets(){
  try{return rsStorage().map(p=>{
   if(!RS.find(p?.id)||!Array.isArray(p.sides))return null;
   const d=model(RS.find(p.id),p);
   return rsPreset({c:d.cfg,variant:d.v},p.title)
  }).filter(Boolean)}catch{return []}
 }
 function naming(on){
  grid.hidden=on;
  form.hidden=!on;filter.disabled=on;compare.disabled=on||chosen===original&&!preset;
  $('rsApply').disabled=on||before;$('rsNew').disabled=on||before;
  if(on){$('rsName').value=chosen.name+' · '+design().cfg.gems.length+' stone'+(design().cfg.gems.length===1?'':'s');$('rsName').focus();$('rsName').select()}
 }
 $('rsNew').onclick=()=>naming(true);
 $('rsCancel').onclick=()=>naming(false);
 $('rsSave').onclick=()=>{
  const d=design(),name=$('rsName').value.trim();
  const row=rsPreset({c:d.cfg,variant:d.v},name);
  if(!row){toast('Enter a name for your setting.');return}
  const entries=presets();
  if(entries.some(p=>p.title.toLowerCase()===name.toLowerCase())){toast('That name is already saved. Try another name.');return}
  try{rsStorage([row,...entries])}catch{toast('No storage available. Use Share to keep this design.');return}
  naming(false);filter.value='saved';load();toast('Saved to My settings.')
 };
 $('rsName').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('rsSave').click()}};
 function detail(d){
  const m=window.gemMounts(d.cfg,d.v)[0],p=1/(1-(m.z+m.crown)/90);
  const scale=.66/(p*(2*Math.max(m.across,m.span)+4.3));
  return {az:m.angle,elev:0,roll:0,camera:{x:.5,y:.5+m.centre*p*scale/.66,scale}}
 }

 const sheet=$('rsSheet');
 sheet.onclick=async()=>{
  const chosenAtExport=chosen,ref=sheet.innerHTML,base=design().cfg;
  sheet.disabled=true;
  try{
   const out=canvas(2165,440+408*Math.ceil(RS.items.length/4)),p=out.getContext('2d'),sample=canvas(480,317);
   const ink='#36271f',accent='#905b31';
   function type(s,x,y,f,color=ink,align='left',limit=2010){
    p.fillStyle=color;p.font=f;p.textAlign=align;p.fillText(s,x,y,limit)
   }
   p.fillStyle='#fbf7ef';p.fillRect(0,0,out.width,out.height);
   const logo=document.documentElement.dataset.studioName||'The Ring Experience';
   type(logo.toUpperCase(),72,87,'600 24px Arial',accent);
   type('R I N G    S T U D I O     /     0 1   —   '+RS.items.length,2088,87,'22px Arial',accent,'right');
   type('Stone settings',70,194,'90px Georgia');
   const g=c.gems[0];
   type([metalName(c),g.name,cap(g.shape)+' '+dims(g),styleName(c)+' band'].join('    /    '),76,251,'30px Arial','#73583f');
   for(const [i,x] of RS.items.entries()){
    if(!current())return;
    sheet.textContent=(i+1)+' / '+RS.items.length;
    const d=RS.design(base,x.id);
    await StudioDisplay.exportView(sample,d,detail(d),{current});
    if(!current())return;
    const left=72+508*(i%4),top=304+408*Math.floor(i/4),pick=x===chosenAtExport;
    p.beginPath();p.roundRect(left,top,490,388,24);
    p.fillStyle=pick?'#f1e1c9':'#fffefa';p.fill();
    if(pick){p.strokeStyle=accent;p.lineWidth=3;p.stroke()}
    p.drawImage(sample,left+5,top+4);
    type(String(i+1).padStart(2,'0'),left+23,top+38,'600 21px Arial',accent);
    if(pick)type('SELECTED',left+466,top+38,'600 19px Arial',accent,'right');
    type(x.name,left+245,top+351,'36px Georgia',ink,'center',445);
   }
   type('Centre setting study   /   Your jeweller will confirm fit, metal weight and price.',73,out.height-62,'27px Arial',accent);
   const blob=await new Promise(r=>out.toBlob(r,'image/png'));
   if(!blob)throw Error();
   if(current())download(blob,'Ring-Studio-'+RS.items.length+'-Settings.png')
  }catch{if(current())toast('Could not save the sheet. Please try again.')}
  finally{sheet.disabled=false;sheet.innerHTML=ref}
 };
 async function load(){
  const ticket=++revision,valid=()=>ticket===revision&&current(),group=filter.value;
  let list=[],next=null;
  grid.scrollTop=0;
  if(group==='studio'){
   grid.innerHTML='<p>Opening the studio collection…</p>';
   try{
    do{
     const r=await fetch('/studio/collection.json'+(next?'?before='+encodeURIComponent(next):''),{credentials:'omit',cache:'no-store',redirect:'error'});
     if(!valid())return;
     if(!r.ok)throw Error();
     const data=await r.json();
     list.push(...data.items.map(item=>rsPreset(item.model,item.title)).filter(Boolean));
     if(next&&next===data.next)break;
     next=data.next
    }while(next&&valid()&&list.length<96)
   }catch{if(valid())grid.innerHTML='<p>Reconnect to view studio settings.</p>';return}
  }
  if(!valid())return;
  if(group==='saved')list=saved=presets();
  options=group==='saved'||group==='studio'?list.map(p=>({x:RS.find(p.id),p})):
    RS.items.filter(x=>group==='all'||category(x)===+group).map(x=>({x,p:null}));
  if(!options.length){
   grid.innerHTML='<p>'+(group==='saved'?'Choose a style and tap Save preset. You can use it on another ring.':'No studio rings with stone settings have been published yet.')+'</p>';
   return
  }
  if(group==='saved'&&preset)preset=list.find(p=>p.title===preset.title&&p.id===preset.id)||preset;
  grid.innerHTML=options.map(({x,p},i)=>'<article><button data-rs="'+x.id+'" data-row="'+i+'"><canvas width="224" height="148"></canvas><span>'+esc(p?p.title:x.name)+'</span></button>'+
   (group==='saved'?'<button class="link" data-drop="'+i+'" aria-label="Remove '+esc(p.title)+'">Remove</button>':'')+'</article>').join('');
  mark();
  const selected=grid.querySelector('[aria-pressed=true]');
  if(group!=='all'&&selected&&selected.offsetTop+selected.offsetHeight>grid.clientHeight)grid.scrollTop=selected.offsetTop-grid.clientHeight/2;
  const buttons=[...grid.querySelectorAll('[data-rs]')];
  while(buttons.length&&valid()){
   const first=buttons.findIndex(t=>t.offsetTop+t.offsetHeight>grid.scrollTop&&t.offsetTop<grid.scrollTop+grid.clientHeight);
   if(first<0&&buttons.length>0){await new Promise(resolve=>setTimeout(resolve,36));if(!valid())return}
   const b=buttons.splice(Math.max(0,first),1)[0],{x,p}=options[b.dataset.row];
   try{
    const d=model(x,p,true);
    const pose=p?{...viewData[1],zoom:.96}:detail(d);
    await StudioDisplay.exportView(b.firstElementChild,d,{...pose,quick:true},{current:valid});
    b.dataset.ready='true'
   }catch{b.firstElementChild.hidden=true}
  }
 }
 filter.value='all';
 filter.onchange=load;display();load()
}
