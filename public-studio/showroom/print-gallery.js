import {printRings,printStyle} from './print-rings.js';

const packages={all:'All',essential:'Essential',signature:'Signature',ceremony:'Ceremony'};
const byId=new Map(printRings.map(item=>[item.id,item]));
const pageSize=24;
const listHash=tier=>tier==='all'?'#prints':'#prints-'+tier;
const designHash=item=>'#print-'+item.id;
const simplify=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const terms=new Map(printRings.map(item=>[item,simplify([item.id,item.name,item.series,packages[item.package]].join(' '))]));
// Keep filters while comparing designs, without putting search text in a shared link.
let query='',tier='all',start=0,returnTo='';
export function printRoute(hash){
 if(hash.startsWith('print-'))return {item:byId.get(hash.slice(6).toUpperCase()),detail:true};
 if(hash==='prints')return {tier:'all'};
 const key=hash.slice(7);
 return hash.startsWith('prints-')&&Object.hasOwn(packages,key)?{tier:key}:null
}
function matching(value,category){
 const search=simplify(value).replace(/^([a-z]+)[\s-]+(\d+)$/,'$1$2');
 const words=search.split(/\s+/);
 const shown=printRings.filter(item=>(category==='all'||item.package===category)&&words.every(word=>terms.get(item).includes(word)));
 const id=search.toUpperCase();
 if(byId.has(id))shown.sort((a,b)=>Number(b.id===id)-Number(a.id===id));
 return shown
}
export function collectionTabs(printed){
 const bar=document.createElement('div');
 bar.className='collectionTabs';bar.setAttribute('role','group');bar.setAttribute('aria-label','Design collection');
 bar.innerHTML='<a href="#collection">3D designs</a><a href="#prints">Design illustrations <small>'+printRings.length+'</small></a>';
 bar.children[Number(printed)].setAttribute('aria-current','page');
 if(!printed)bar.lastElementChild.onclick=()=>{query='';start=0};
 return bar
}
export function suggestPrints(link,text){
 const count=text.trim()?matching(text,'all').length:0;
 link.hidden=!count;
 if(count){
  link.textContent='See '+count+' matching printed design'+(count===1?'':'s')+' →';
  link.onclick=()=>{query=text;start=0}
 }
}
function photo(item){
 const image=document.createElement('span');
 image.className='printPhoto';image.setAttribute('aria-hidden','true');
 Object.assign(image.style,printStyle(item));return image
}
function preview(root,item,reference,book){
 let results=matching(query,tier);
 if(!results.includes(item)){
  query='';tier=item.package;results=matching(query,tier)
 }
 const index=results.indexOf(item);
 start=index-index%pageSize;returnTo=item.id;
 const stage=document.createElement('section');
 stage.className='printDetail';
 stage.innerHTML='<div class="printControls"><a class="printReturn">← Design illustrations</a><div><a aria-label="Previous printed design">‹</a><span></span><a aria-label="Next printed design">›</a></div></div>'+
  '<div class="printLayout"><div class="printFrame"></div><div class="printInfo"><strong></strong><h1></h1><div class="printSeries"></div><p></p><div class="printActions"><a>Use as reference</a></div></div></div>';
 const controls=stage.querySelector('.printControls'),step=controls.lastElementChild;
 controls.firstElementChild.href=listHash(tier);
 step.hidden=results.length<2;
 step.querySelector('span').textContent=(index+1)+' / '+results.length;
 step.firstElementChild.href=designHash(results[(index+results.length-1)%results.length]);
 step.lastElementChild.href=designHash(results[(index+1)%results.length]);
 stage.querySelector('.printFrame').append(photo(item));
 stage.querySelector('strong').textContent='Design illustration · '+packages[item.package]+' · '+item.id;
 stage.querySelector('h1').textContent=item.name;
 const stones=item.stones===0?'No stones':item.stones===1?'One stone':item.stones>=4?'4+ stones':item.stones+' stones';
 stage.querySelector('.printSeries').textContent=item.series+' · '+stones;
 stage.querySelector('p').textContent=(item.stones>1?'Ask for a quote for multiple stones. ':'')+'Gold, extra silver and special settings are quoted separately by your jeweller.';
 const actions=stage.querySelector('.printActions');
 actions.firstElementChild.href=reference(item);
 if(book){
  const reserve=document.createElement('a');
  reserve.href=book(item);reserve.textContent='Book '+packages[item.package];actions.prepend(reserve)
 }
 root.replaceChildren(stage);
}
export function mountPrints(root,route,reference,book){
 if(route.item)return preview(root,route.item,reference,book);
 const selected=returnTo;returnTo='';
 if(route.detail||tier!==route.tier)start=0;
 if(route.detail)query='';
 tier=route.tier||'all';
 const view=document.createElement('section');
 view.className='gallery printGallery';
 view.innerHTML='<h1>Design collection</h1><div class="printFilters"><input type="search" maxlength="60" autocomplete="off" placeholder="Search name or code, e.g. S01" aria-label="Find a printed design"><div role="group" aria-label="Workshop packages"></div></div>'+
  '<div class="printPager"><span role="status"></span><div><button aria-label="Previous page">‹</button><button aria-label="Next page">›</button></div></div>'+
  '<div class="printGrid"></div><button class="printClear">Clear filters</button>';
 view.firstElementChild.after(collectionTabs(true));
 const search=view.querySelector('input'),filters=view.querySelector('.printFilters div'),grid=view.querySelector('.printGrid'),pager=view.querySelector('.printPager'),clear=view.querySelector('.printClear');
 for(const [key,label] of Object.entries(packages)){
  const a=document.createElement('a');a.href=listHash(key);a.textContent=label;
  if(key===tier)a.setAttribute('aria-current','page');
  filters.append(a)
 }
 search.value=query;
 const [prev,next]=pager.querySelectorAll('button');
 function refresh(){
  const results=matching(query,tier);
  if(start>=results.length)start=0;
  pager.firstElementChild.textContent=results.length?(start+1)+'–'+Math.min(start+pageSize,results.length)+' of '+results.length+' designs':'No matching designs';
  pager.lastElementChild.hidden=results.length<=pageSize;
  prev.disabled=!start;next.disabled=start+pageSize>=results.length;
  clear.hidden=!!results.length;
  grid.replaceChildren();
  for(const item of results.slice(start,start+pageSize)){
   const a=document.createElement('a'),name=document.createElement('strong'),meta=document.createElement('small');
   a.href=designHash(item);name.textContent=item.name;meta.textContent=item.id+' · '+packages[item.package];
   a.append(photo(item),name,meta);grid.append(a)
  }
 }
 const bottom=pager.cloneNode(true);
 bottom.firstElementChild.removeAttribute('role');
 bottom.classList.add('printBottom');
 view.append(bottom);
 function render(){
  refresh();
  bottom.hidden=pager.lastElementChild.hidden;
  bottom.firstElementChild.textContent=pager.firstElementChild.textContent;
  const buttons=bottom.querySelectorAll('button');
  buttons[0].disabled=prev.disabled;buttons[1].disabled=next.disabled
 }
 for(const bar of [pager,bottom])bar.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
  start+=i?pageSize:-pageSize;render();root.scrollTop=0;
  grid.firstElementChild?.focus({preventScroll:true})
 });
 search.oninput=()=>{query=search.value;start=0;render()};
 clear.onclick=()=>{
  query=search.value='';start=0;
  if(tier!=='all')location.hash='prints';else{render();search.focus()}
 };
 root.replaceChildren(view);render();
 if(route.detail)pager.firstElementChild.textContent='Design unavailable. Browse the collection below.';
 if(selected)requestAnimationFrame(()=>{
  const link=grid.querySelector('a[href="#print-'+selected+'"]');
  if(link?.isConnected){link.focus({preventScroll:true});link.scrollIntoView({block:'nearest'})}
 })
}
