// Only the public, geometry-only model can cross the studio boundary.
(()=>{
'use strict';
window.openClientRing=async(newRing,stones)=>{
 const query=new URLSearchParams(location.search);
 const id=query.get('id')??query.get('sample');
 let model;
 if(id!==null){
  if(!/^[a-zA-Z0-9_-]{1,80}$/.test(id))throw Error('Choose a design from the collection.');
  const record=window.starterDesign?.(id);
  if(record)model=window.collectionModel(record.model);
  else if(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id)){
   try{
    const response=await fetch('/studio/published?id='+id,{credentials:'omit',redirect:'error',cache:'no-store'});
    if(response.ok){
     const {items}=await response.json();
     if(items?.[0]?.id===id)model=window.collectionModel(items[0].model);
    }
   }catch{/* A previously shared ring can be offline or unpublished. */}
   if(!model)throw Error('This published design is unavailable. Try the collection or check your connection.');
  }
 }else if(['metal','diameter','width','thickness','profile','karat','goldStandard'].some(key=>query.has(key))){
  const c={...newRing(),bare:true};
  for(const k of ['metal','profile','diameter','width','thickness','karat','goldStandard']){
   if(query.has(k))c[k]=typeof c[k]==='number'?Number(query.get(k)):query.get(k)
  }
  model=window.collectionModel({c,variant:0});
 }else return null;
 if(model&&id!==null&&['silver','yellow','rose','white','red'].includes(query.get('alloy')))model.c.metal=query.get('alloy');
 if(!model)throw Error('These ring details could not be opened. Check the measurements.');
 // The editor keeps one starter stone behind a plain band for the Gemstones switch.
 if(model.c.bare)model.c.gems=newRing().gems;
 for(const g of model.c.gems)g.name=stones.find(([,hex])=>hex===g.color.toLowerCase())?.[0]||'Custom stone';
 return model;
};

})();
