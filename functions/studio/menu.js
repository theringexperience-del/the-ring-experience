// Only the explicitly published menu is projected into Design Studio.
// No redirects, shared caches, upstream errors, inventory keys or staff metadata.
import {studioDestination} from '../api/studio-booking.js';
const stones=new Set(['Blue sapphire','Ruby','Emerald','Diamond','Yellow sapphire','Amethyst','Garnet','Aquamarine','Moonstone','Opal','Blue topaz','Spinel','Spessartite','Cat’s eye','Pearl']);
const cuts=new Set('round oval emerald cushion pear marquise triangle trillion prism crystal hexagon octagon pentagon trapezoid kite heart halfmoon shield princess radiant baguette freeform rough cabochon'.split(' '));
const num=(n,lo=0,hi=1e10)=>Number.isFinite(n)&&n>=lo&&n<=hi?n:null;
const names={essential:'Essential',signature:'Signature Gem Discovery',ceremony:'Ceremony'};
export function publicMenu(data){
 if(data?.currency!=='LKR'||!['disabled','studio'].includes(data.source))return null;
 const result={currency:'LKR',source:data.source,packages:[],gems:[],extraSilverRate:null,settingFee:null,textureFee:null,goldRate:null};
 if(data.source==='disabled')return result;
 for(const key of ['extraSilverRate','settingFee','textureFee','goldRate'])result[key]=num(data[key]);
 for(const pkg of data.packages||[]){
  if(!Object.hasOwn(names,pkg?.id)||num(pkg.price)===null||num(pkg.silver,0,500)===null)continue;
  result.packages.push({id:pkg.id,name:names[pkg.id],price:pkg.price,silver:pkg.silver,
   ...(num(pkg.gemCredit)?{gemCredit:pkg.gemCredit}:{}),...(pkg.includedSettings===1?{includedSettings:1}:{}),...(pkg.engraving===true?{engraving:true}:{})});
 }
 for(const g of (data.gems||[]).slice(0,200)){
  if(!stones.has(g?.name)||!(num(g.price)>0))continue;
  const item={name:g.name,price:g.price};
  if(g.shape){
   if(!cuts.has(g.shape)||!num(g.length,1,18)||!num(g.width,1,g.length)||(g.depth!=null&&!num(g.depth,.1,16)))continue;
   Object.assign(item,{shape:g.shape,length:g.length,width:g.width,dome:g.dome===true});
   if(g.depth)item.depth=g.depth;
   if(typeof g.color==='string'&&/^#[a-f0-9]{6}$/i.test(g.color))item.color=g.color;
  }
  result.gems.push(item);
 }
 return result;
}
export async function onRequestGet({env,request}){
 const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'};
 const target=studioDestination(env);
 if(target.href)try{
  const res=await fetch(target.href+'?rates=1',{redirect:'manual',headers:{Authorization:target.authorization,Accept:'application/json'},signal:AbortSignal.timeout(3200)});
  if(res.ok){
   const data=await res.json();
   if(data?.source==='website' && env.ASSETS && request){
    const published=await env.ASSETS.fetch(new URL('/studio/rates.json',request.url).href);
    if(published.ok){
     const rates=await published.json();
     if(rates.source==='website'&&rates.currency==='LKR')return Response.json(rates,{headers});
    }
   }
   const menu=publicMenu(data);
   if(menu)return Response.json(menu,{headers});
  }
 }catch{/* No live prices if the studio is unavailable. */}
 return Response.json({status:'website'},{status:503,headers});
}
