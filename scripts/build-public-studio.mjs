import {Script} from 'node:vm';
// Build a guest-only static application within the workshop website.
// The entry point uses no staff bundle, backend URL, database or credentials.
import {build, transform} from 'esbuild';
import {readFileSync as read,writeFileSync as save,cpSync,mkdirSync,existsSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {catalog} from '../public-studio/catalog.js';
import {collectionModel} from '../public-studio/designer/collection-model.js';
import {pricePerPerson,currentWorkshopPackages} from '../src/content/workshopPackages.js';
import {handAssets} from '../public-studio/tracking/hand-assets.mjs';
import assert from 'node:assert/strict';

const out='dist/studio/', dir='public-studio/';
mkdirSync(out,{recursive:true});
cpSync('public/studio',out,{recursive:true});
const raw=name=>read(dir+name,'utf8').replace(/\r\n?/g,'\n');
const D=name=>raw('designer/'+name);
const S=name=>raw('showroom/'+name);
const js=name=>D(name+'.js');
const join=names=>names.split(' ').map(js).join('\n;\n');
const css=names=>names.split(' ').map(n=>D(n+'.css')).join('\n');
const clean=source=>source.replace(/^export /gm,'');
const staticData=JSON.parse(read('src/content/studio-catalog.json','utf8'));
assert.equal(new Set(catalog.map(row=>row.id)).size,60);
assert.equal(catalog.length,staticData.length);
// Vite also copies public/ before this script runs. Never publish the archived boards.
rmSync(out+'inspiration',{recursive:true,force:true});
const packages=[
 {id:'essential',name:'Essential',price:14999,silver:3},
 {id:'signature',name:'Signature Gem Discovery',price:29999,silver:5,gemCredit:5000,includedSettings:1},
 {id:'ceremony',name:'Ceremony',price:46999,silver:8,gemCredit:8000,includedSettings:1,engraving:true}
];
if(existsSync('dist/cms-snapshot.json')){
 const cms=JSON.parse(read('dist/cms-snapshot.json','utf8'));
 for(const item of currentWorkshopPackages(cms.OFFERS_PAGE_QUERY?.packages)){
  const row=packages.find(p=>p.id===item.key);
  if(row)row.price=pricePerPerson(item)
 }
}
for(const pkg of packages){
 const entries=catalog.filter(item=>item.package===pkg.id);
 assert.equal(entries.length,20);
 for(const item of entries){
  const card=staticData.find(row=>row.id===item.id);
  assert.equal(item.title,card.name);
  assert.equal(item.package,card.package);
  assert(card.grams>0&&card.grams<=pkg.silver&&card.image==='/studio/designs/'+card.id+'.webp');
  assert(collectionModel(item.model),'Invalid design '+item.id);
  if(!process.argv.includes('--quick'))assert(existsSync('dist'+card.image),'Missing image '+card.image)
 }
}
save(out+'rates.json',JSON.stringify({currency:'LKR',source:'website',packages,extraSilverRate:2000,
 settingFee:null,goldRate:null,textureFee:null,gems:[]}));
save(out+'collection.json',JSON.stringify({items:catalog,next:null}));
const blob=body=>createHash('sha256').update(body).digest('base64');
const apply=(str,entries)=>str.replace(/\/\*__([A-Z]+)__\*\//g,(_,key)=>entries[key]);
const head='<link rel="manifest" href="/studio/manifest.webmanifest"><meta name="apple-mobile-web-app-title" content="Design Studio">';
function protect(html){
 // Parse the assembled editor too. The script modules share one scope.
 for(const [,src] of html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/gi))new Script(src);
 // The renderer builds local workers from script text. Pin each script instead
 // of permitting arbitrary inline JS or loading any external scripts.
 const hashes=[...html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/gi)].map(([,src])=>"'sha256-"+blob(src)+"'");
 assert(hashes.length>0);
 assert.doesNotMatch(html,/ring-studio-720|\/(?:staff\/|jewellers\b|api\/|designer\/home|studio\/(?:attach|booking-))|data-can-publish|STUDIO_WEBSITE_INTAKE|__Host-ring_staff/);
 const csp="default-src 'none'; script-src "+hashes.join(' ')+"; font-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; worker-src 'self' blob:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'self'";
 return html.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+csp+'">'+head)
}
const studioCSS=css('luxe style reference plan workspace zones sculpt client client-guide gem-layout consult pricing modeling edition try-on six duet creation setting-picker guided photo-match outline seven mobile drawing');
const style=async source=>(await transform(source,{loader:'css',minify:true,legalComments:'none'})).code;
save(out+'editor.css',await style(studioCSS));
const samples=clean(S('samples.js'))+'\n;samples.push(...'+JSON.stringify(catalog)+');';
const shared=js('collection-model').replace('export function collectionModel(','window.collectionModel=function(');
// Exclude stale visual matches if the public photography changes.
const previews=JSON.parse(D('preview-index.json')).filter(([id,metal,path,hash])=>{
 const file='public/studio/'+path;
 return existsSync(file)&&blob(read(file))===hash
}).map(([id,metal,path,hash,data])=>[id,metal,data]);
const previewMatch=js('preview-match').replace('/* preview-index */[]',()=>JSON.stringify(previews));
const scripts=[
 clean(js('preview-pose')),previewMatch,
 js('setting-picker'),join('reference-rim reference-pair outline-mesh outline-band outline-segment outline-accents outline-model outline-editor reference-focus band-contour catalogue-fit photo-match drawing resize accents'),
 clean(js('pass').replace(/^import .*;$/m,'const collectionModel=window.collectionModel;')),
 join('consult-plan consult-tools consult locales assistant certificate try-labels try-track try-on six duet creation'),
 js('offline').replace('/* sample-source */',()=>samples),join('seven edition')
].join('\n;\n');
const client=protect(apply(D('base.html').replace('<style>/*__CSS__*/</style>','<link rel="stylesheet" href="/studio/editor.css"><link rel="apple-touch-icon" href="/studio/icons/studio-apple-v5.png">'),{
 FACETS:js('facets'),PHOTO:js('photo'),RENDER:join('mark render'),
 GUIDE:[js('setting-catalog').replace('export const RingSettings=','window.RingSettings='),shared,
  join('decimal reference presentation zones sculpt client client-guide gem-layout gpu'),js('qr').replace('export default qrcode;',''),js('modeling')].join('\n;\n'),
 METAL:[js('silver-plan'),'(()=>{'+clean(raw('lib/gold-alloys.js'))+';window.alloyPlan=alloyPlan})();',join('setting-volume ring-metal')].join('\n;\n'),
 APP:js('app').replace('/* consult */',()=>scripts)
}));
for(const target of ['client','designer'])save(out+target+'.html',client);
const browser=await build({entryPoints:[dir+'showroom/main.js'],bundle:true,write:false,platform:'browser',target:'es2022',format:'iife',minify:true,legalComments:'none'});
const styles=await style([S('style.css'),S('metals.css'),S('pieces.css'),D('outline.css'),S('mobile.css'),S('atelier.css')].join('\n'));
const home=protect(S('index.html').replace('/*STYLES*/',()=>styles).replace('/*SCRIPT*/',()=>browser.outputFiles[0].text));
save(out+'index.html',home);
const release=createHash('sha256').update(home+client+studioCSS+raw('sw.js'));
const revision=release.digest('hex').slice(0,16);
save(out+'sw.js',raw('sw.js').replace('__REVISION__',revision));
// Hand detection downloads only on demand in the browser. Keep manual
// positioning and all other controls usable when the model is unavailable.
if(!process.argv.includes('--quick')){
 try{await handAssets(out)}
 catch(e){console.warn('Auto place unavailable. Manual try-on remains available.',e.message)}
}
console.log('Design Studio',revision,'•',catalog.length,'editable designs');
