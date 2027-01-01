// Lightweight pattern samples. No textures, sculpt data or gemstones are
// stored here. Feed no more than one thumbnail into the shared worker at once.
const sixSwatches=new Map(),sixGems=new Map();
let trayRevision=0;
const sixWords={
 en:['Design together','Creation replay','Surprise me','Sculpt band','View from above','Angle view','Gem preview','Use this gem'],
 si:['එක්ව සැලසුම් කරන්න','සාදන අයුරු','අහඹු නිර්මාණයක්','හැඩය වෙනස් කරන්න','ඉහළින්','ඇලවූ දසුන','මැණික බලන්න','මේ මැණික යොදන්න'],
 ta:['இணைந்து வடிவமை','உருவாக்கம்','புதிய தேர்வு','வளையம் வடிக்க','மேலிருந்து','கோணத்தில்','ரத்தினம் பார்க்க','கல்லைப் பயன்படுத்து'],
 de:['Zusammen gestalten','Entstehung','Überrasch mich','Band formen','Draufsicht','Schrägansicht','Edelstein ansehen','Diesen Stein einsetzen'],
 it:['Create insieme','Creazione','Sorprendimi','Modella la fascia','Dall’alto','In prospettiva','Anteprima gemma','Usa la gemma'],
 fr:['Créer à deux','Création','Surprenez-moi','Sculpter','Vue du dessus','Perspective','Voir la pierre','Utiliser la pierre'],
 es:['Diseñar juntos','Creación','Sorpréndeme','Esculpir','Vista superior','Perspectiva','Ver la gema','Usar esta gema'],
 pt:['Criar juntos','Criação','Surpreenda-me','Esculpir','Vista superior','Perspetiva','Ver a gema','Usar esta gema']
};
const sixLabel=n=>(sixWords[studioLocale]||sixWords.en)[n];
function sixArt(name){
 return '<div class="sixArt"><canvas data-band="'+name+'" width="186" height="106" aria-hidden="true"></canvas>'+styleIcon(name)+'</div>'
}
function sixTray(){
 return '<div class="sixGems">'+[0,1,2,3,4,5,8,9].map(i=>{
  const [name,colour]=stones[i];
  return '<button type="button" data-jewel="'+i+'" aria-label="'+esc(name)+'" title="'+esc(name)+'" aria-pressed="'+(!c.bare&&c.gems[0].color===colour)+'"><canvas width="84" height="84"></canvas></button>'
 }).join('')+'</div>'
}
async function sixSamples(){
 const token=++trayRevision,metal=c.metal;
 const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 for(const t of $('edContent').querySelectorAll('canvas[data-band], [data-jewel] canvas')){
  const shape=t.dataset.band,index=t.parentElement.dataset.jewel;
  const custom=shape===c.style&&c.nestCurve&&!c.nestGap;
  const cache=shape?sixSwatches:sixGems,key=custom?JSON.stringify([shape,metal,c.width,c.thickness,c.profile,c.nestCurve,c.widthCurve,c.outline]):shape?shape+metal:index;
  try{
   if(!cache.has(key)){
    await frame();
    if(!t.isConnected||trayRevision!==token)return;
    const img=canvas(186,106);
    if(shape){
     const cfg=custom?{...c,bare:true,gems:[]}:{...newRing(),metal,style:shape,width:3.5,thickness:1.75,bare:true,gems:[]};
     await StudioDisplay.exportView(img,{cfg,v:0},{az:.2,elev:.43,roll:-.12,zoom:1.05,quick:true},{current:()=>trayRevision===token})
    }else stoneTile(img,edStone(stones[index][0],'round',4));
    if(!t.isConnected||trayRevision!==token)return;
    if(cache.size>=24)cache.delete(cache.keys().next().value);
    cache.set(key,img)
   }
   t.getContext('2d').drawImage(cache.get(key),0,0,t.width,t.height);t.classList.add('ready')
  }catch{}
 }
}
// A precise width can still be typed while the slider provides fast exploration.
function sixSlide(){
 const field=$('ed-width'),slider=$('sixWidth');
 if(!field||!slider)return;
 slider.disabled=!!edInvalid();
 slider.value=c.width;
 slider.style.setProperty('--pct',100*(c.width-1.2)/28.8+'%');
 slider.onpointerdown=()=>slider.focus({preventScroll:true});
 slider.onchange=()=>{liveField=null};
 slider.oninput=()=>{
  field.value=slider.value;
  field.dispatchEvent(new Event('input',{bubbles:true}))
 }
}
function sixView(){
 const front=$('sixFace');
 if(!front||!stage)return;
 view=view===1?0:1;updateStage();
 front.setAttribute('aria-label',sixLabel(view===1?5:4));
 front.setAttribute('aria-pressed',String(view===1));
 front.innerHTML=I(view===1?'cube':'top')
}
function sixSurprise(){
 if(invalidPlan())return;
 const styles=['classic','flow','wave','tide','twist','dome','taper','rope','chevron','pebble','melt','ridge','double','signet'].filter(k=>k!==c.style);
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const next=shapedCopy(c,pick(styles));
 next.finish=pick(Object.keys(finishes));
 c=next;collectionMode=organicStyles.includes(c.style)?'natural':'settings';rack=null;redraw()
}
