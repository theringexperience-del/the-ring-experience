import {tiles} from './piece-tiles.js';

const {width,height,columns,index}=tiles;
const sheets=new Map();
function getSheet(name){
 if(sheets.has(name))return sheets.get(name);
 const loading=new Promise(resolve=>{
  const img=new Image();
  const finish=value=>{
   clearTimeout(timer);
   img.onload=img.onerror=null;
   resolve(value)
  };
  const timer=setTimeout(()=>finish(null),2000);
  img.decoding='async';
  img.onload=()=>finish(img);
  img.onerror=()=>finish(null);
  img.src='/studio/icons/'+name
 }).catch(()=>null);
 sheets.set(name,loading);
 loading.then(img=>{if(!img)sheets.delete(name)});
 return loading
}

// Only a complete match qualifies, including the dimensions of both pieces.
// Keep the local renderer for edits, offline use and unsupported images.
export async function drawTile(canvas,key,fallback){
 const name=Object.keys(index).find(n=>Object.hasOwn(index[n],key));
 if(!name)return fallback();
 const img=await getSheet(name);
 if(!canvas.isConnected)return;
 const i=index[name][key],x=(i%columns)*width,y=Math.floor(i/columns)*height;
 if(!img||img.naturalWidth!==width*columns||img.naturalHeight<y+height)return fallback();
 try{
  canvas.width=width;canvas.height=height;
  canvas.getContext('2d').drawImage(img,x,y,width,height,0,0,width,height);
  canvas.dataset.ready='1'
 }catch{return fallback()}
}
