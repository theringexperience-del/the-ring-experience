// Same transfer format as the guided editor. Only an explicit action moves
// validated models between the collection, this private tab and a form.
import {cleanPass,encodePass,boxSnapshot,jewelleryShelf} from '../designer/pass.js';

import qrcode from '../designer/qr.js';
import {hashFor} from './sets.js';
import {pieces} from './piece-model.js';
import {portableBox,pieceFromKey,boxCode,boxFromCode,readBox} from './box-transfer.js';
const website=true;
const metal=c=>c.metal==='silver'?'Sterling silver':c.karat+'K '+c.metal+' gold';
const dims=c=>c.width+' × '+c.thickness+' mm';
const tier=row=>row.model.package||(row.model.c.bare?'essential':'signature');
const sky={az:.30,elev:.55,roll:-.2,zoom:.91,light:{mode:'softbox',angle:-.062}};
const style=`
#jewelleryBox{--choc:#40291f;--trim:#dfd1c1;--copper:#8d552e;position:fixed;inset:0;margin:auto;width:min(680px,96vw);max-width:100vw;max-height:min(88dvh,920px);padding:0;border:none;color:var(--choc);background:#fcf9f3;border-radius:22px;overflow:auto;overscroll-behavior:contain;box-shadow:0 20px 80px #37221330;font:14px/1.4 "DM Sans",Arial,sans-serif;text-align:left}
#jewelleryBox::backdrop{background:#27170b70;backdrop-filter:blur(4px)}
#jewelleryBox button{border:1px solid var(--trim);padding:8px 11px;background:transparent;display:flex;align-items:center;justify-content:center;color:var(--choc);border-radius:11px;font:600 13px/1.35 "DM Sans",Arial,sans-serif;min-height:42px;box-shadow:none}
#jewelleryBox button:hover{background:#f3e9db}
#jewelleryBox button:focus-visible{outline:2px solid var(--copper);outline-offset:-2px}
#jewelleryBox button:disabled{opacity:.5;cursor:default}
#jewelleryBox .jbMain{background:var(--choc);color:#fffcf7;border-color:var(--choc)}
#jewelleryBox .jbHead,#jewelleryBox .jbFoot{background:#fcf9f3;position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;padding:14px 21px;border-bottom:1px solid var(--trim)}
#jewelleryBox .jbHead{justify-content:space-between}
#jewelleryBox .jbHead h2{font:400 34px/1.05 "Cormorant Garamond",Georgia,serif;letter-spacing:-.035em;margin:0;color:var(--choc)}
#jewelleryBox .jbClose{width:42px;flex:none;padding:0;border-radius:50%;font:400 24px/1 Arial}
#jewelleryBox .jbFoot{bottom:0;top:auto;flex-wrap:wrap;border-bottom:0;border-top:1px solid var(--trim);padding-bottom:max(14px,env(safe-area-inset-bottom))}
#jewelleryBox .jbFoot button{flex:1;min-width:125px}
#jewelleryBox .jbContents{padding:14px 20px 18px}
#jewelleryBox p{font:400 13px/1.5 "DM Sans",Arial,sans-serif;color:#6b5545;margin:0 0 13px}
#jewelleryBox .jbGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 16px}
#jewelleryBox article{display:flex;flex-direction:column;gap:7px;text-align:center;min-width:0;padding:0;box-shadow:none;border:0;background:none}
#jewelleryBox .jbImage{display:block;width:100%;background:radial-gradient(ellipse,#fffcf4,#f5ecde);border:0;border-radius:12px;padding:0;overflow:hidden}
#jewelleryBox canvas{display:block;width:100%;height:auto;aspect-ratio:1.38;background:transparent}
#jewelleryBox h3{font:400 24px/1.1 "Cormorant Garamond",Georgia,serif;letter-spacing:-.03em;margin:2px 0 0;overflow-wrap:anywhere}
#jewelleryBox .jbCaption{display:block;font-size:13px;color:#695445;margin-bottom:auto;overflow-wrap:anywhere}
#jewelleryBox .jbChoices{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center}
#jewelleryBox .jbChoices button{flex:1;min-width:45px;font-size:12px;padding-inline:7px}
#jewelleryBox .jbChoices [aria-pressed=true]{background:#f2e3cf;border-color:#a86933;color:#623a19}
#jewelleryBox .jbRemove{font-weight:400;background:none;color:#855032;border:none;min-height:36px}
#jewelleryBox .jbNotice{flex-basis:100%;margin:0;text-align:center;color:#6c3e1d}
#jewelleryBox .jbNotice:empty{display:none}
#jewelleryBox .jbTools,#jewelleryBox .jbPiece{display:flex;gap:8px;align-items:center;justify-content:space-between}
#jewelleryBox .jbTools{margin-bottom:12px}
#jewelleryBox .jbTools button{font-size:13px;flex:1;padding-inline:6px}
#jewelleryBox .jbPiece{border-top:1px solid var(--trim);padding:12px 0}
#jewelleryBox .jbPiece a{color:#623d23;font-size:14px}
#jewelleryBox .jbStack{display:grid;gap:9px;margin-top:12px}
#jewelleryBox .jbStack input[hidden]{display:none}
#jewelleryBox .jbLink{display:grid;gap:12px;grid-template-columns:1fr auto;align-items:center;margin-top:16px}
#jewelleryBox .jbLink input{min-width:0;width:100%;height:44px;border-radius:9px;padding:8px 10px;background:#fff;border:1px solid var(--trim);font-size:16px}
#jewelleryBox .jbLink canvas,#jewelleryBox .jbLink p{grid-column:1/-1;justify-self:center}
#jewelleryBox .jbLink canvas{width:min(100%,326px);aspect-ratio:1}
@media(max-width:620px){
 #jewelleryBox{width:100%;max-height:90dvh;border-radius:21px 21px 0 0;margin:auto auto 0}
 #jewelleryBox .jbHead,#jewelleryBox .jbFoot,#jewelleryBox .jbContents{padding-left:15px;padding-right:15px}
 #jewelleryBox .jbGrid{gap:11px}#jewelleryBox h3{font-size:21px}
 #jewelleryBox .jbChoices button{font-size:11px;padding-inline:4px}
 #jewelleryBox .jbCaption{font-size:12px}
 #jewelleryBox .jbFoot button{min-width:108px}
}
@media(max-height:480px){#jewelleryBox{max-height:98dvh}#jewelleryBox .jbHead,#jewelleryBox .jbFoot{position:static;padding-block:7px}}
`;

function el(parent,tag,label,cls){
 const node=document.createElement(tag);
 if(label)node.textContent=label;
 if(cls)node.className=cls;
 parent.append(node);
 return node
}
function button(parent,label,action,cls){
 const b=el(parent,'button',label,cls);
 b.type='button';b.onclick=action;return b
}
function preview(canvas,model){
 canvas.width=Math.min(640,Math.round(canvas.clientWidth*Math.max(2,window.devicePixelRatio||1)));
 canvas.height=Math.round(canvas.width/1.38);
 if(canvas.width)window.drawRing(canvas,model.c,model.variant,sky)
}

// A handoff is not a submission. The destination form asks separately before
// attaching geometry, and still requires a customer to submit the request.
async function destination(rows,design,action,scope,editor){
 if(!scope&&(action==='book'||action==='commission')){
  const packages=rows.map(tier);
  const selected=packages.includes('ceremony')?'ceremony':packages.includes('signature')?'signature':'essential';
  const marketCodes=rows.map(item=>item.market);
  const summary=rows.map(({model:{c},market},i)=>{
   const name=rows.length===2?(i?'Ring B':'Ring A'):'Ring';
   return [name+' · '+metal(c)+' · '+c.style+' · '+c.finish,
    'Inside Ø '+c.diameter+' mm · Width '+c.width+' mm · Thickness '+c.thickness+' mm',
    c.bare?'Plain band':c.gems.map((g,j)=>(j?'Accent':'Centre')+' · '+g.shape+' · '+g.length+' × '+g.width+' mm · '+g.color).join('\n'),
    market?'The Gem Lab · '+market+' · Confirm price and availability':''
   ].filter(Boolean).join('\n')
  }).join('\n\n');
  try{
   const key='tre.studio.quote.v1';
   sessionStorage.removeItem(key);
   sessionStorage.setItem(key,JSON.stringify({design,marketCodes,summary,createdAt:Date.now()}))
  }catch{throw Error('Your browser could not keep the design for review. Open it in the editor and use Share.')}
  if(action==='commission')return '/custom-jewellery-sri-lanka/?from=studio#enquire';
  const params=new URLSearchParams({from:'studio',tier:selected,makers:String(rows.length)});
  return '/bookexperience/?'+params
 }
 const fields={};
 if(!scope&&action==='plan')fields.plan=1;
 if(rows[0].market)fields.stone=rows[0].market;
 if(rows[1]?.market)fields.otherStone=rows[1].market;
 return editor(action==='designer'?'designer':'client',fields)+'#ring='+await encodePass(design)
}


export function createBox({scope,prefix='',editor,models=[],favourites=new Map(),picks=new Set(),onChange=()=>{}}){
 const shelf=jewelleryShelf(prefix);
 const stock=new Map(models.map(item=>[item.id,item]));
 const signature=shelf.signature;
 // Migrate earlier shortlists without reviving a discarded custom design.
 let rows=shelf.read(),dialog,pending=false,notice,timer,revision=0,observer,frame=0;
 readPieces(shelf.readAll().pieces);
 const ids=new Set(rows.map(item=>item.id));
 const legacy=shelf.kept()?[]:[...picks].filter(id=>!ids.has(id)&&stock.has(id)).map(id=>boxSnapshot(stock.get(id)));
 if(legacy.length){
  rows=rows.concat(legacy).slice(0,48);
  try{shelf.write(rows)}catch{}
 }
 function sync(){
  picks.clear();
  for(const row of rows)if(row.id)picks.add(row.id);
 }
 sync();
 function changed(){sync();onChange()}
 function inform(message){
  if(dialog?.open&&notice){notice.textContent=message;return}
  const status=el(document.body,'div',message);
  status.setAttribute('role','status');
  status.style.cssText='position:fixed;z-index:10000;inset:auto 50% 12% auto;transform:translateX(50%);width:max-content;max-width:92vw;font:14px/1.4 "DM Sans",Arial,sans-serif;border-radius:18px;padding:10px 16px;color:white;background:#40291f;pointer-events:none';
  setTimeout(()=>status.remove(),3400)
 }
 function readPieces(tokens){
  favourites.clear();
  for(const key of tokens){const p=pieceFromKey(key);if(p)favourites.set(key,p)}
 }
 const pieceName=p=>pieces[p.type].styles[p.style]+' · '+(p.mate?'Matching set':pieces[p.type].name)+' · '+metal(p);
 function write(next,tokens=[...favourites.keys()]){
  try{shelf.write(next,tokens);rows=next;readPieces(tokens);changed();expire();return true}
  catch(e){inform(e.message);return false}
 }
 function togglePiece(p){
  const token=hashFor(p);
  if(!token)return false;
  const keys=new Set(favourites.keys());
  if(keys.has(token))keys.delete(token);else keys.add(token);
  return write(rows,[...keys])
 }
 function clear(){
  revision++;clearTimeout(timer);shelf.clear();
  const saved=shelf.readAll();rows=saved.rows;readPieces(saved.pieces);changed();dialog?.close()
 }
 function expire(){
  clearTimeout(timer);
  if(!shelf.kept()&&(rows.length||favourites.size))timer=setTimeout(clear,45*60*1000)
 }
 expire();
 function recover(){
  const saved=shelf.readAll();
  if(JSON.stringify(rows)!==JSON.stringify(saved.rows)||JSON.stringify([...favourites.keys()])!==JSON.stringify(saved.pieces)){
   rows=saved.rows;readPieces(saved.pieces);changed();dialog?.close();expire()
  }
 }
 window.addEventListener('storage',e=>{if(e.key===shelf.device||e.key===null)recover()});
 window.addEventListener('pageshow',e=>{if(e.persisted)recover()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)recover()});
 function find(item){
  const value=signature(boxSnapshot(item));
  return rows.findIndex(r=>signature(r)===value)
 }
 function has(item){try{return find(item)>=0}catch{return false}}
 function toggle(item){
  try{
   const index=find(item);
   const next=index<0?[boxSnapshot(item),...rows]:rows.filter((_,i)=>i!==index);
   return write(next)
  }catch{inform('Check the design measurements before saving.');return false}
 }
 async function go(item,action='client'){
  if(pending)return false;
  pending=true;
  const current=revision;
  try{
   const list=(Array.isArray(item)?item:[item]).map(boxSnapshot);
   const design=cleanPass({rings:list.map(r=>r.model),active:0});
   if(new TextEncoder().encode(JSON.stringify(design)).length>350000)throw Error('Choose one design or simplify the sculpted detail before continuing.');
   const target=await destination(list,design,action,scope,editor);
   if(current!==revision)return false;
   location.assign(target);
   return true
  }catch(error){
   inform(error.message||'Unable to open this design. Please check your measurements.');
   return false
  }finally{pending=false}
 }
 function stop(){
  observer?.disconnect();cancelAnimationFrame(frame);frame=0
 }
 function drawVisible(thumbnails){
  stop();
  const queue=new Set();
  const paint=()=>{
   frame=0;
   if(!dialog.open)return;
   for(const c of queue){
    queue.delete(c);
    if(!c.isConnected)continue;
    preview(c,thumbnails.get(c));break
   }
   if(queue.size)frame=requestAnimationFrame(paint)
  };
  if('IntersectionObserver'in window){
   observer=new IntersectionObserver(entries=>{
    for(const e of entries){
     if(e.isIntersecting)queue.add(e.target);
     else queue.delete(e.target)
    }
    if(!frame&&queue.size)frame=requestAnimationFrame(paint)
   },{root:dialog,rootMargin:'60px'});
   for(const canvas of thumbnails.keys())observer.observe(canvas)
  }else{
   for(const canvas of thumbnails.keys())queue.add(canvas);
   frame=requestAnimationFrame(paint)
  }
 }
 function open(incoming=null){
  recover();
  if(!dialog){
   el(document.head,'style',style);
   dialog=el(document.body,'dialog');dialog.id='jewelleryBox';
   dialog.setAttribute('aria-labelledby','jbTitle');
   dialog.addEventListener('close',()=>{if(!dialog.open){stop();dialog.replaceChildren()}});
   dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const bounds=dialog.getBoundingClientRect();
    if(e.clientX<bounds.left||e.clientY<bounds.top||e.clientX>bounds.right||e.clientY>bounds.bottom)dialog.close()
   }
  }
  let selected=rows.slice(0,2);
  function frameFor(title){
   stop();dialog.replaceChildren();
   const head=el(dialog,'div','','jbHead');
   el(head,'h2',title).id='jbTitle';
   button(head,'×',()=>dialog.close(),'jbClose').setAttribute('aria-label','Close saved designs');
   const body=el(dialog,'div','','jbContents');
   const footer=el(dialog,'div','','jbFoot');
   notice=el(footer,'p','','jbNotice');notice.setAttribute('role','status');
   if(!dialog.open)dialog.showModal();
   else dialog.querySelector('.jbClose').focus({preventScroll:true});
   dialog.scrollTop=0;
   return {body,footer}
  }
  function importBox(data){
   const {body,footer}=frameFor('Open a Jewellery Box');
   const count=data.rings.length+data.pieces.length;
   el(body,'p',count+' saved '+(count===1?'design':'designs')+'. Add a copy to your '+(shelf.kept()?'saved box on this device':'temporary box in this tab')+'? Your current designs will stay here.');
   for(const item of data.rings.slice(0,5))el(body,'p',item.title+' · '+metal(item.model.c)+' · '+item.model.c.width+' mm');
   for(const token of data.pieces.slice(0,5))el(body,'p',pieceName(pieceFromKey(token)));
   button(footer,'Cancel',()=>dialog.close());
   button(footer,'Add to my box',()=>{
    const updated=Array.from(new Map([...data.rings,...rows].map(row=>[signature(row),row])).values());
    const all=[...new Set([...data.pieces,...favourites.keys()])];
    if(write(updated,all)){selected=rows.slice(0,2);display();inform('Your designs are ready.')}
   },'jbMain')
  }
  function transfer(){
   const {body,footer}=frameFor('Keep a copy');
   el(body,'p','Open a snapshot on another device. Changes made afterwards stay on each device.');
   const stack=el(body,'div','','jbStack');
   if(rows.length||favourites.size){
    el(stack,'p','Anyone with the link or file can see the designs, names and engraving. Reference photos and contact details are left out.');
    const snapshot=()=>portableBox(rows,[...favourites.keys()]);
    const generate=button(stack,'Create transfer link',async()=>{
     try{
      generate.disabled=true;
      const token=await boxCode(snapshot());
      if(!stack.isConnected)return;
      if(!token){generate.remove();inform('This box is too large for a link. Download it as a file instead.');return}
      const link=new URL('/studio/#box='+token,location.origin).href;
      const preview=el(body,'div','','jbLink');
      const input=el(preview,'input');input.value=link;input.readOnly=true;input.setAttribute('aria-label','Jewellery Box transfer link');
      input.onfocus=()=>input.select();
      const copy=button(preview,'Copy link',async()=>{
       try{await navigator.clipboard.writeText(link);copy.textContent='Copied'}
       catch{input.focus();input.select();inform('Select and copy the link above.')}
      },'jbMain');
      if(link.length<=1350){
       try{
        const qr=qrcode(0,'M');qr.addData(link);qr.make();
        const canvas=document.createElement('canvas'),n=qr.getModuleCount();
        canvas.width=canvas.height=(n+8)*5;
        const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.fillStyle='#25150b';
        for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))ctx.fillRect((x+4)*5,(y+4)*5,5,5);
        canvas.setAttribute('aria-label','Scan with another device to open this copy');preview.append(canvas);
        el(preview,'p','Scan with another device to open your designs.')
       }catch{/* Copy and file transfer remain available. */}
      }
      generate.remove();preview.scrollIntoView({block:'nearest'})
     }catch{generate.disabled=false;inform('Unable to create a link. Try downloading your box.')}
    });
    button(stack,'Download box',()=>{
     try{
      const blob=new Blob([JSON.stringify(snapshot())],{type:'application/json'});
      const href=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=href;a.download='My-Jewellery-Box.json';document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(href),30000)
     }catch(e){inform(e.message)}
    })
   }
   const file=el(stack,'input');file.type='file';file.accept='.json,application/json';file.hidden=true;
   button(stack,'Open a box file',()=>file.click());
   file.onchange=async()=>{
    const f=file.files[0];if(!f)return;
    try{
     if(f.size>2000000)throw Error();
     const data=readBox(await f.text());
     if(stack.isConnected)importBox(data)
    }catch{inform('Choose a valid Jewellery Box file up to 2 MB.')}
    file.value=''
   };
   button(footer,'Back to my box',()=>display())
  }
  function preference(){
   const saved=shelf.kept();
   const {body,footer}=frameFor(saved?'Forget this box?':'Keep on this device?');
   el(body,'p',saved?'This removes all saved rings and other jewellery from this browser and turns off saving. Copies on other devices are unaffected.':'Use only on your own device. Saved designs, names and engravings stay in this browser between visits. Anyone using it can see them.');
   el(body,'p',saved?'You can download a copy first.':'Clear the box any time in Saved. Private browsing and clearing site data can erase designs. Download a copy for safekeeping.');
   button(footer,'Cancel',()=>display());
   button(footer,saved?'Forget this box':'Keep my box',()=>{
    try{
     if(saved){shelf.forget();rows=[];favourites.clear();selected=[];revision++}
     else shelf.write(rows,[...favourites.keys()],true);
     changed();expire();display();inform(saved?'Saved designs removed from this browser.':'Your box will stay in this browser.')
    }catch(e){inform(e.message)}
   },'jbMain')
  }
  function display(compare=false){
   const list=compare?selected:rows;
   const thumbnails=new Map();
   const {body,footer}=frameFor(compare?'Compare designs':'My Jewellery Box');
   if(!compare){
    const rail=el(body,'div','','jbTools');
    button(rail,shelf.kept()?'Forget this box':'Keep on device',preference);
    button(rail,'Transfer or backup',transfer);
    const hint=!rows.length&&!favourites.size?'Tap a heart to save a design. ':rows.length>1?'Select two rings to compare. ':'';
    el(body,'p',hint+(shelf.kept()?'Saved on this device.':'Saved in this tab for 45 minutes.'))
   }else el(body,'p','Edit either ring or open both as a pair.');
   const grid=el(body,'div','','jbGrid');
   if(!compare&&favourites.size){
    for(const [key,p] of favourites){
     const group=el(body,'div','','jbPiece');
     const link=el(group,'a',pieceName(p)+' →');link.href='#'+key;link.onclick=()=>dialog.close();
     const remove=button(group,'Remove',()=>{if(togglePiece(p))display()},'jbRemove');
     remove.setAttribute('aria-label','Remove '+pieceName(p))
    }
   }
   let compareButton;
   const checks=[];
   const update=()=>{
    checks.forEach(([b,row])=>{
     b.textContent=selected.includes(row)?'✓ Selected':'Select';
     b.setAttribute('aria-pressed',String(selected.includes(row)))
    });
    if(compareButton){
     compareButton.disabled=selected.length!==2;
     compareButton.textContent='Compare designs · '+selected.length+'/2'
    }
   };
   list.forEach((row,i)=>{
    const card=el(grid,'article');
    const main=button(card,'',()=>go(row),'jbImage');
    main.setAttribute('aria-label','Edit '+row.title+' in '+metal(row.model.c));
    const canvas=el(main,'canvas');canvas.width=1;canvas.height=1;canvas.setAttribute('aria-hidden','true');thumbnails.set(canvas,row.model);
    const c=row.model.c;
    el(card,'h3',(compare?(i?'B · ':'A · '):'')+row.title);
    const spec=el(card,'span',metal(c)+' · '+c.width+' mm','jbCaption');
    if(compare){
     const stone=c.bare?'Plain band':c.gems.length+' stone'+(c.gems.length===1?'':'s')+' · '+c.gems[0].shape;
     el(spec,'div','Inside Ø '+c.diameter+' mm');
     el(spec,'div',dims(c)+' · '+c.finish);
     el(spec,'div',stone);
     if(c.engraving?.text)el(spec,'div','Engraving added');
     if(row.market)el(spec,'div',row.market)
    }
    const choices=el(card,'div','','jbChoices');
    button(choices,'Edit',()=>go(row)).setAttribute('aria-label','Edit '+row.title);
    if(!compare&&rows.length>1){
     const choose=button(choices,'',()=>{
      selected=selected.includes(row)?selected.filter(r=>r!==row):[...selected.slice(-1),row];
      update()
     });
     choose.setAttribute('aria-label','Compare '+row.title);
     checks.push([choose,row])
    }
    if(!compare){
     const remove=button(card,'Remove',()=>{
      if(write(rows.filter(r=>r!==row))){
       selected=selected.filter(r=>r!==row);
       display();
       dialog.querySelectorAll('.jbRemove')[Math.min(rows.length-1,i)]?.focus()
      }
     },'jbRemove');
     remove.setAttribute('aria-label','Remove '+row.title)
    }
   });
   if(compare){
    button(footer,'Back',()=>display());
    button(footer,'Edit as a pair',()=>go(selected),'jbMain');
    if(website&&!scope){
     button(footer,'Plan our visit',()=>go(selected,'plan'));
     button(footer,'Request a quote',()=>go(selected,'commission'))
    }
   }else{
    if(rows.length>1)compareButton=button(footer,'Compare designs',()=>display(true),'jbMain');
    if(rows.length===1&&website&&!scope)button(footer,'Plan a visit or request a quote',()=>go(rows[0],'plan'),'jbMain');
    button(footer,'Browse the collection',()=>{dialog.close();location.hash='collection'});
    update()
   }
   if(!dialog.open)dialog.showModal();
   else dialog.querySelector('.jbClose').focus({preventScroll:true});
   dialog.scrollTop=0;
   drawVisible(thumbnails)
  }
  if(incoming)importBox(incoming);else display()
 }
 async function receive(token){
  const version=revision;
  try{const data=await boxFromCode(token);if(version===revision)open(data)}
  catch{inform('This Jewellery Box link is invalid. Try a new link or box file.')}
 }
 return {go,has,toggle,togglePiece,open,receive,clear,kept:shelf.kept,size:()=>rows.length}
}
