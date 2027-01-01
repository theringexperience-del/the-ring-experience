// Run with Node 24 and @napi-rs/canvas. No photos or remote services.
// Generate each source silhouette independently of bandSweep and drawRing.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {collectionModel} from '../public-studio/designer/collection-model.js';
import {encodePass,decodePass} from '../public-studio/designer/pass.js';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.window=globalThis;
window.collectionModel=collectionModel;
globalThis.document={createElement:()=>createCanvas(10,10)};
for(const part of ['facets','render','reference','photo','modeling','reference-rim','reference-pair','band-contour','catalogue-fit','silver-plan','photo-match'])
 await import('../public-studio/designer/'+part+'.js');
window.ringShadow=()=>{};
const {sin,cos,exp,PI,round}=Math;
const base={width:2.8,diameter:17.3,thickness:1.6,style:'classic',metal:'silver',
 bare:true,gems:[],karat:18,finish:'polished',profile:'round'};
const shapes={
 straight:a=>[0,2.8],
 wave:a=>[1.8*sin(2*a)*(.55+.45*cos(a)),2.65],
 curve:a=>[2.5*sin(3*a)*(.5+.5*cos(a)),2.45+.65*cos(2*a+.5)],
 swell:a=>[1.6*cos(2*a-.45)*(.55+.45*cos(a)),2.3+2.4*exp(6*(cos(a-.45)-1))],
 ripple:a=>[1.15*sin(4*a+.32)+.6*sin(3*a),3.4+.66*sin(5*a+.7)],
 taper:a=>[0,2.9+1.3*sin(2*a+.32)]
};
const size=480;
const views=[[.53,0,false],[.72,1.54,true],[.45,-.43,true],[.28,.21,false],[.78,-2.92,false]];
function fixture(shape,tilt,roll,gold){
 const ctx=createCanvas(size,size).getContext('2d');
 ctx.fillStyle='#faf9f7';ctx.fillRect(0,0,size,size);
 function point(a,b){
  const [bend,width,wall=1.6]=shape(a),r=8.65+.5*wall*(1+cos(b)),x=r*sin(a),z=r*cos(a),y=bend+.5*width*sin(b);
  const s=17/(1-(z*cos(tilt)-y*sin(tilt))/90),up=z*sin(tilt)+y*cos(tilt);
  return [size*.51+s*(x*cos(roll)+up*sin(roll)),size*.49+s*(x*sin(roll)-up*cos(roll))]
 }
 for(let i=0;i<200;i++){
  const pts=[];
  for(const j of [i,i+1])for(let k=0;k<24;k++)pts.push(point(j*PI/100,k*PI/12));
  const v=135+42*sin(i*.4)+32*cos(i*.88);
  ctx.fillStyle='rgb('+(gold?[v+43,v+1,v-54]:[v-3,v,v+4]).map(round).join(',')+')';
  ctx.beginPath();
  for(let j=0;j<36;j++){
   const u=cos(j*PI/18),v=sin(j*PI/18);
   ctx.lineTo(...pts.reduce((a,b)=>a[0]*u+a[1]*v>b[0]*u+b[1]*v?a:b))
  }
  ctx.closePath();ctx.fill()
 }
 return ctx
}
const organic=[],plain=[];
for(const [name,shape] of Object.entries(shapes))for(const view of views){
 const src=fixture(shape,...view),dst=createCanvas(size,size);
 const a=RingPhoto.detect(src.canvas,undefined,base.diameter);
 assert.equal(a.stones.length,0,'invented stone on '+name);
 assert.ok(a.detected,'missed '+name+' '+view);
 const d=RingPhoto.plan(base,a,1,0);
 const saved=await decodePass(await encodePass({rings:[{c:d.cfg,variant:0}]}));
 assert.deepEqual(saved.rings[0].c.nestCurve,d.cfg.nestCurve);
 assert.deepEqual(saved.rings[0].c.outline,d.cfg.outline);
 assert.deepEqual(saved.rings[0].c.widthCurve,d.cfg.widthCurve);
 assert.ok(!/camera|bandMask|rimAlpha/.test(JSON.stringify(saved)));
 drawRing(dst,saved.rings[0].c,0,{...RingPhoto.photoPose(d,a,{x:0,y:0,w:1,h:1},1),quick:true});
 const A=src.getImageData(0,0,size,size).data,B=dst.getContext('2d').getImageData(0,0,size,size).data;
 let both=0,union=0;
 for(let i=0;i<A.length;i+=4){
  const x=A[i+1]<227,y=B[i+3]>127;
  both+=+(x&&y);union+=+(x||y)
 }
 (name==='straight'?plain:organic).push(both/union)
}
const mean=a=>a.reduce((x,y)=>x+y)/a.length;
console.log('Mean silhouette intersection over union',organic.length,mean(organic),plain.length,mean(plain));
assert.ok(mean(organic)>.94&&mean(plain)>.94);
for(const invalid of [Array(31).fill(1),Array(32).fill(2),Array(32).fill(NaN)])
 assert.equal(collectionModel({c:{...base,widthCurve:invalid},variant:0}),null);
const widthCurve=Array(32).fill(1);widthCurve[16]=1.5;
const mould=bandSweep({...base,widthCurve},0);
assert.equal(mould.at(0).breadth,base.width);
assert.equal(mould.at(Math.PI).breadth,base.width*1.5);
assert.equal(mould.at(-Math.PI).breadth,base.width*1.5);
const set={...base,bare:false,nestCurve:Array(128).fill(2),gems:[{shape:'round',color:'#336699',length:3,width:3}]};
assert.equal(gemMounts(set,0)[0].centre,2);

// A back-of-band correction must reach the metal planner as well as the
// preview, and leave finger diameter and the face of the ring unchanged.
const plainMass=silverPlan(base),wideMass=silverPlan({...base,widthCurve});
assert.ok(plainMass.ok&&wideMass.ok&&wideMass.band>plainMass.band);
assert.equal(silverPlan({...base,widthCurve:[1]}).ok,false);

// Do not treat a rectangular opening as a finger bore.
const frame=createCanvas(420,320),ctx=frame.getContext('2d');
ctx.fillStyle='#fbf9f6';ctx.fillRect(0,0,420,320);
ctx.lineWidth=18;ctx.strokeStyle='#85878c';ctx.strokeRect(95,82,230,156);
assert.ok(!RingPhoto.detect(frame,undefined,17.3).detected);

// Matching a saved design is an optional, independent path. The returned
// clone must never mutate the actual catalogue or apply over a marked gem.
const original={id:'sample-1',title:'Test wave',model:{variant:0,c:{...base,style:'wave',width:3.2}}};
window.starterDesign=id=>id===original.id?original:null;
const studio=createCanvas(512,324);
drawRing(studio,original.model.c,0,{az:.32,elev:.457,roll:-.19,quick:true});
const match=CatalogueFit.find(studio,undefined,{stones:[]});
assert.deepEqual(match?.model,original.model);
match.model.c.width=6;
assert.equal(original.model.c.width,3.2);
assert.equal(CatalogueFit.find(studio,undefined,{stones:[{}]}),null);
assert.equal(CatalogueFit.find(frame,undefined,{stones:[]}),null);


// A common band observed from two elevations and one lateral direction.
// Input profiles are independent of the editor and include a varying wall.
{
 const shape=t=>[1.15*sin(2*t+.28)+.48*sin(3*t),2.9+.72*sin(3*t+.4),1.5+.22*cos(t-.4)];
 const frame=(elev,roll,az=0)=>{
  const canvas=fixture(t=>shape(t+az),elev,roll,false).canvas;
  const src=PhotoRegions.pixelsFrom(canvas,{x:0,y:0,w:1,h:1},420);
  const a=RingPhoto.detect(canvas,undefined,base.diameter);
  return {src,a}
 };
 const one=frame(.42,-.16),two=frame(.82,.28),three=frame(.62,.18,PI/2);
 const prior=JSON.stringify([one.a,two.a,three.a]);
 const run=(views,flags)=>BandContour.combine(views,base.diameter,flags);
 assert.equal(run([one,one]).reason,'separation');
 const result=run([one,two]);
 assert.ok(result.ok,result.reason);
 assert.equal(JSON.stringify([one.a,two.a,three.a]),prior);
 assert.ok(result.after.every(v=>v>.90));
 const [first,second]=result.views;
 const triple=run([{...one,a:first},{...two,a:second},three],{thirdTurn:90});
 assert.ok(triple.ok,triple.reason);
 assert.ok(triple.after.length===3&&triple.after.every(v=>v>.9));
 const plans=triple.views.map(estimate=>RingPhoto.plan(base,estimate,1,0));
 for(const {cfg} of plans){
  assert.deepEqual(cfg.nestCurve,plans[0].cfg.nestCurve);
  assert.deepEqual(cfg.widthCurve,plans[0].cfg.widthCurve);
  assert.deepEqual(cfg.zones,plans[0].cfg.zones);
  assert.ok(silverPlan(cfg).ok);
  assert.ok(!/camera|mask|frame|texture|wall/.test(JSON.stringify(cfg)));
  const pass=await decodePass(await encodePass({rings:[{c:cfg,variant:0}]}));
  assert.deepEqual(pass.rings[0].c.zones,cfg.zones)
 }
 const locked=run([one,two],{lockWidth:true,lockThickness:true});
 assert.ok(locked.ok,locked.reason);
 assert.equal(locked.views[0].thickness,one.a.thickness);
 assert.equal(locked.views[0].width,one.a.width);
 assert.equal(locked.views[0].wall,undefined);
 assert.ok(!run([one,{...two,a:{...two.a,stones:[{}]}}]).ok);
 const cancelled=await BandContour.combineAsync([one,two],base.diameter,{},()=>false);
 assert.equal(cancelled.reason,'cancelled');
 console.log('Multi-angle band, three poses, manual dimensions, cancellation and transfer passed',triple.after);
}

// A swelling band from high above should remain editable from just
// one photograph. Both the centreline and the width travel with the
// design. A photo, camera or bitmap must never become part of it.
{
 const img=fixture(a=>[1.43*cos(4*a-.61)+.63*sin(2*a),2.91+.8*sin(3*a),1.54+.42*cos(2*a)],1.02,.41,true);
 const a=RingPhoto.detect(img.canvas,undefined,base.diameter);
 assert.ok(a.detected&&a.camera&&!a.stones.length);
 const d=RingPhoto.plan(base,a,1,0);
 const cfg=d.cfg;
 assert.equal(cfg.diameter,base.diameter);
 assert.equal(cfg.nestCurve?.length,128);
 assert.equal(cfg.widthCurve?.length,32);
 assert.ok(Math.max(...cfg.nestCurve)-Math.min(...cfg.nestCurve)>1);
 const saved=await decodePass(await encodePass({rings:[{c:cfg,variant:0}]}));
 assert.deepEqual(saved.rings[0].c.widthCurve,cfg.widthCurve);
 assert.deepEqual(saved.rings[0].c.zones,cfg.zones);
 assert.ok(!/camera|mask|image|pixels|base64/i.test(JSON.stringify(saved.rings[0].c)));
 const pose=RingPhoto.photoPose(d,a,{x:0,y:0,w:1,h:1},1);
 const points=BandContour.editEdges(cfg,pose,size,size);
 assert.ok(points.length>size&&points.every(p=>Number.isFinite(p.bx+p.by+p.half)&&p.turn>=0&&p.turn<1));
 const projected=createCanvas(size,size);
 drawRing(projected,saved.rings[0].c,0,{...pose,quick:true,noShadow:true});
 const target=img.getImageData(0,0,size,size).data,render=projected.getContext('2d').getImageData(0,0,size,size).data;
 let both=0,total=0;
 for(let i=0;i<target.length;i+=4){
  const x=target[i+1]<227,y=render[i+3]>127;
  both+=x&&y;total+=x||y
 }
 console.log('High-angle single photo, overlay and editable round trip',both/total);
 assert.ok(both/total>.92);
}
// A cream gradient and a soft shadow touch the lower shoulder. A lamp
// reflection clips a strip across both edges to the colour of the paper.
// Keep the unaltered pixels as ground truth for both photo and overlay.
{
 const ctx=fixture(shapes.curve,.56,.15,false),frame=ctx.getImageData(0,0,size,size);
 const truth=new Uint8Array(size*size);
 for(let i=0;i<truth.length;i++){
  const x=i%size,y=Math.floor(i/size);
  truth[i]=+(frame.data[4*i+1]<227);
  const paper=237+9*x/size-6*y/size-82*exp(-(((x-250)/127)**2+((y-337)/38)**2));
  if(!truth[i]||Math.abs(x-271)<4){
   frame.data[4*i]=paper+2;frame.data[4*i+1]=paper;frame.data[4*i+2]=paper-3
  }
 }
 ctx.putImageData(frame,0,0);
 const src=PhotoRegions.pixelsFrom(ctx.canvas,{x:0,y:0,w:1,h:1},size);
 const surface=BandContour.readSurface(src,'silver',true);
 assert.ok(surface?.bore);
 let both=0,union=0;
 for(let i=0;i<truth.length;i++){
  both+=truth[i]&surface.mask[i];union+=truth[i]|surface.mask[i]
 }
 assert.ok(both/union>.96,'shadow and clipped highlights changed the silhouette');
}
