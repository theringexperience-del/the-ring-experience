// The optional reference canvas stays separate from the editable design.
(()=>{
'use strict';
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
const size=img=>[img.naturalWidth||img.width,img.naturalHeight||img.height];
const full={x:0,y:0,w:1,h:1};
const {pixelsFrom,components,geometry,close,colorOf,principalAxis}=window.PhotoRegions;
const dist=(a,b,iw,ih)=>Math.hypot((a.cx-b.cx)*iw,(a.cy-b.cy)*ih);
function stone(src,group,box){
 const g=geometry(group,src.w),{w,h}=src;
 return {cx:box.x+g.x*box.w/w,cy:box.y+g.y*box.h/h,
  rx:g.width*box.w/(2*w),ry:g.length*box.h/(2*h),angle:g.angle,edge:g.edge,
  color:colorOf(src,group),shape:g.shape,faceRatio:g.length/g.width}
}
// Low-contrast shadows may extend into the bore. Raise the threshold only
// when there is a distinct, stronger foreground and a quiet background.
function silhouette({w,h,n,data,fg,diff,noise}){
 const raw=fg.slice();
 if(!diff||noise>8)return raw;
 const hist=new Uint32Array(256);
 let count=0;
 for(let i=0;i<n;i++)if(fg[i]){hist[Math.min(255,diff[i]|0)]++;count++}
 let peak=0;
 for(let left=count*.8;left>0;)left-=hist[peak++];
 const floor=Math.min(39,peak*.52);
 if(floor>16)for(let i=0;i<n;i++){
  if(diff[i]<floor&&data[4*i+3]===255)raw[i]=0
 }
 return raw
}
// Two separated shanks or two distinct finger openings require a crop.
// Ignore concentric rails, detached accents and small piercing holes.
function scene(src){
 const {w,h,n,fg}=src,mask=close(fg,w,h,3);
 const [main,...rest]=components(mask,w,h,n*.012);
 if(!main)return {};
 if(rest.some(g=>g.size>main.size*.24&&
  (Math.abs(g.x-main.x)>(g.width+main.width)*.45||
   Math.abs(g.y-main.y)>(g.height+main.height)*.45)))return {multiple:true};
 const holes=components(mask.map(v=>1-v),w,h,n*.017).filter(g=>!g.edge&&g.density>.38);
 const bore=holes.sort((a,b)=>b.size-a.size)[0];
 // Bright panels inside a broad, polished signet also appear as gaps.
 // Openwork bands can show a pair of smaller slits on opposite sides of
 // a larger central opening. Keep separated, similarly sized rings apart.
 const flanked=holes.length===3&&holes[1].size<bore.size*.72&&
  (holes[1].x-bore.x)*(holes[2].x-bore.x)+(holes[1].y-bore.y)*(holes[2].y-bore.y)<0;
 if(!flanked&&holes.some((g,i)=>i&&g.size>bore.size*.46&&Math.hypot(g.x-bore.x,g.y-bore.y)>Math.min(w,h)*.21))return {multiple:true};
 if(!bore||bore.width<main.width*.25||bore.height<main.height*.16)return {};
 const axis=principalAxis(bore,w),{width,length}=geometry(bore,w,axis-Math.PI/2);
 const c=Math.cos(axis),s=Math.sin(axis);
 let left=Infinity,right=-Infinity;
 for(const i of main.pixels){
  const x=(i%w)*c+Math.floor(i/w)*s;
  left=Math.min(left,x);right=Math.max(right,x)
 }
 return {axis,x:bore.x/w,y:bore.y/h,span:right-left+1,tilt:Math.asin(clamp(width/length,0,.999))}
}
// A single silhouette constrains the projection, not the actual scale.
// Use the current finger diameter as the known dimension. Compare the
// opening and outside edge against the same sweep used by the editor.
function refineBand(a,src,fit,diameter,head){
 const {w,h,fg}=src,{cx,cy,axis,span}=fit;
 if(![cx,cy,axis,span,fit.width,fit.thickness,fit.tilt].every(Number.isFinite)||span<25)return;
 const cs=Math.cos(axis),sn=Math.sin(axis),tau=2*Math.PI,N=48;
 const ring=(k)=>{const t=k*tau/N;return [Math.sin(t),-Math.cos(t)*Math.max(.32,Math.sin(fit.tilt))]};
 const inside=[],outside=[];
 let separate=0;
 for(let k=0;k<N;k++){
  const [dx,dy]=ring(k);
  let inner,outer,gap=false;
  for(let r=0;r<=span*.87;r+=.5){
   const x=Math.floor(cx*w+r*(cs*dx-sn*dy)),y=Math.floor(cy*h+r*(sn*dx+cs*dy));
   if(x<0||x>=w||y<0||y>=h)break;
   if(fg[x+w*y]){
    if(outer&&r-outer>span*.019)gap=true;
    inner??=r;outer=r
   }
  }
  if(inner>1&&outer>inner+1){
   inside[k]=inner;outside[k]=outer;if(gap)separate++
  }
 }
 // A white reflection on silver can look like a second rail. Preserve
 // twins only when a channel still separates the relaxed silhouette.
 if(inside.filter(Boolean).length<35){a.checkBand=true;return}
 const stretch=Math.max(.32,Math.sin(fit.tilt)),starts=new Float64Array(N),ends=new Float64Array(N);
 const steps=72,parts=12,prev=new Float64Array(parts*4);
 const centre=a.stones[0],len=clamp((a.relativeSize||.25)*(diameter+3),1,18);
 const gems=centre?[{shape:centre.shape,length:len,width:len/(centre.faceRatio||1)}]:[];
 const sweep=m=>window.bandSweep({...m,diameter,bare:!centre,gems},centre?a.variant:0);
 const angles=Array.from({length:steps+1},(_,i)=>{const u=i*tau/steps;return {u,su:Math.sin(u),cu:Math.cos(u)}});
 // A mobile scan probes many camera poses per profile. Keep just the
 // recent sampled rails in memory. No per-trial render or GPU readback.
 const profiles=new Map(),cache=new Map();
 function rails(m){
  const id=m.nestCurve||[m.style,m.profile,m.width,m.thickness,m.outline].join('/');
  if(cache.has(id))return cache.get(id);
  const b=sweep(m);
  const key=m.style==='rope'?'rope':m.profile;
  if(!profiles.has(key))profiles.set(key,Array.from({length:parts},(_,j)=>b.point(j*tau/parts)));
  const section=profiles.get(key),count=b.paired?parts*2:parts;
  const vertices=new Float32Array((steps+1)*count*3);
  let index=0;
  for(let i=0;i<=steps;i++){
   const {u,su,cu}=angles[i],f=b.at(u);
   for(let j=0;j<count;j++){
    const sign=j<parts?1:-1;
    const [y,r]=section[j%parts],d=b.radius(u,f,y,r,sign),v=b.lateral(f,y,sign),z=d*cu;
    vertices[index++]=d*su;vertices[index++]=v;vertices[index++]=z
   }
  }
  const entry={vertices,count};
  if(cache.size>=12)cache.delete(cache.keys().next().value);
  cache.set(id,entry);
  return entry
 }
 function error(m){
  const {vertices,count}=rails(m),ce=Math.cos(m.tilt),se=Math.sin(m.tilt);
  const ca=Math.cos(m.angle),sa=Math.sin(m.angle),cz=Math.cos(m.az||0),sz=Math.sin(m.az||0);
  starts.fill(Infinity);ends.fill(0);
  let index=0;
  for(let i=0;i<=steps;i++){
   for(let j=0;j<count;j++){
    const a=vertices[index++],v=vertices[index++],b=vertices[index++];
    const x=cz*a-sz*b,z=sz*a+cz*b;
    const scale=m.scale/(1-(z*ce-v*se)/90),y0=z*se+v*ce;
    const px=m.dx+scale*(ca*x+sa*y0),py=(m.dy+scale*(ca*y0-sa*x))/stretch;
    const k=Math.atan2(px,py)*N/tau,rad=Math.sqrt(px*px+py*py);
    if(i){
     let from=prev[2*j],last=prev[2*j+1];
     if(from-k>N/2)from-=N;
     if(k-from>N/2)from+=N;
     for(let q=Math.ceil(Math.min(from,k));q<=Math.max(from,k);q++){
      const n=(q+N)%N,dist=last+(rad-last)*((q-from)/(k-from||1));
      starts[n]=Math.min(starts[n],dist);ends[n]=Math.max(ends[n],dist)
     }
    }
    prev[2*j]=k;prev[2*j+1]=rad
   }
  }
  let sum=0;
  for(let j=0;j<N;j++)if(inside[j]){
   // The crown hides this arc of the shank.
   if(a.stones.length&&(j<4||j>N-4))continue;
   // Bounded residuals keep isolated reflections from widening the band.
   sum+=Math.min(span*.12,Math.abs(starts[j]-inside[j]))+
    Math.min(span*.12,Math.abs(ends[j]-outside[j]))
  }
  return sum/(2*N)
 }
 const gauge=head?Math.min(fit.thickness,diameter*.13):fit.thickness;
 let best={style:'classic',profile:a.profile==='knife'?'round':a.profile,
  width:clamp(fit.width,1.2,30),thickness:clamp(gauge,.9,8),tilt:fit.tilt,
  angle:0,dx:0,dy:0,scale:span/(diameter+2*gauge)};
 const candidates=new Map();
 let loss=error(best);
 function test(m,threshold=0){
  const score=error(m);
  if(!candidates.has(m.style)||score<candidates.get(m.style).score)candidates.set(m.style,{m,score});
  if(score+threshold<loss){loss=score;best=m}
 }
 function tune(factor){
  for(const [key,step,min,max] of [['dy',span*.023,-span*.12,span*.12],['dx',span*.01,-span*.09,span*.09],
    ['scale',best.scale*.037,.1,span/diameter*1.08],['tilt',.055,.08,Math.PI/2],
    ['angle',.066,-.5,.5],['width',Math.max(.43,best.width*.16),1.2,30],['thickness',.27,.9,8]]){
   const base=best;
   for(const sign of [1,-1])test({...base,[key]:clamp(base[key]+sign*factor*step,min,max)})
  }
 }
 tune(1);
 test({...best,profile:best.profile==='round'?'flat':'round'},.06);
 tune(.6);
 const base=best;
 if(loss>span*.006){
  // Irregular shoulders pull the bore away from the optical centre.
  // Re-centre each candidate on the outer silhouette before fine fitting.
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(let i=0;i<fg.length;i++)if(fg[i]){
   const x=i%w+.5-cx*w,y=cy*h-Math.floor(i/w)-.5;
   const u=x*cs-y*sn,v=x*sn+y*cs;
   x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)
  }
  const side=(x0+x1)/2,mid=(y0+y1)/2;
  const thickness=clamp(fit.thickness,Math.max(.9,diameter*.07),diameter*.097);
  const lips=[[1,0,1],[-1,0,1],[0,1,1]],both=lips.concat(lips.map(([y,r])=>[y,r,-1]));
  function seed(style,angle,width,initial,az=0){
   const m={...base,style,angle,width,thickness,tilt:initial,profile:'round',az};
   const b=sweep(m);
   const ca=Math.cos(angle),sa=Math.sin(angle);
   for(let pass=0;pass<2;pass++){
    let l=Infinity,r=-Infinity,t=-Infinity,d=Infinity;
    const ce=Math.cos(m.tilt),se=Math.sin(m.tilt);
    const count=az?72:40;
    const rim=az?Array.from({length:8},(_,j)=>[...b.point(j*tau/8),1]):b.paired?both:lips;
    for(let i=0;i<count;i++){
     const u=i*tau/count,f=b.at(u),su=Math.sin(u-az),cu=Math.cos(u-az);
     for(const [yv,rv,sign] of rim){
      const radius=b.radius(u,f,yv,rv,sign),v=b.lateral(f,yv,sign),z=radius*cu;
      const k=1/(1-(z*ce-v*se)/90),x=radius*su,y=z*se+v*ce;
      const a=k*(ca*x+sa*y),b0=k*(ca*y-sa*x);
      l=Math.min(l,a);r=Math.max(r,a);t=Math.max(t,b0);d=Math.min(d,b0)
     }
    }
    m.scale=(x1-x0+1)/(r-l);m.dx=side-m.scale*(r+l)/2;m.dy=mid-m.scale*(t+d)/2;
    // With a raised stone, register on the unobstructed back of the band.
    if(head){
     m.dy=y0-m.scale*d;
     const fx=head.x-cx*w,fy=cy*h-head.y;
     const depth=diameter/2+m.thickness+len*.40+1;
     const front=(depth+b.seat)*se*ca/(1-(depth+b.seat)*ce/90);
     if(!pass)m.tilt=clamp(m.tilt+((fx*sn+fy*cs-y0)/m.scale-(front-d))/((depth+diameter/2)*ce),.10,.96);
     continue
    }
    if(!pass)m.tilt=clamp(m.tilt+((y1-y0)/m.scale-(t-d))/(diameter*.95*ce),.15,1.32)
   }
   test(m,.1)
  }
  const shapes=['classic','taper','flow','wave','chevron','melt','tide','pebble','signet','dome','rope','twist','double'];
  for(const style of shapes){
   if(style==='double'&&separate<N*(head ? .29 : .39))continue;
   for(const angle of ['wave','flow','tide'].includes(style)?[0,.14,.25,-.14,-.25]:[0]){
    if(head){
     seed(style,angle,fit.width,.5);
     seed(style,angle,diameter*.19,.5);
     if(style==='dome'||style==='chevron'||style==='melt'||style==='pebble'||style==='signet'){
      for(const adj of [-.06,.06])seed(style,angle+adj,diameter*.19,.5)
     }
     continue
    }
    if(style==='melt'||style==='signet'||style==='chevron'||style==='dome'||style==='double'){
     for(const adj of [-.075,0,.075])seed(style,angle+adj,diameter*.235,fit.tilt)
    }
    if(['melt','chevron','pebble','taper'].includes(style)){
     for(const adj of [-.06,0,.06])seed(style,angle+adj,diameter*.20,fit.tilt)
    }
    seed(style,angle,fit.width,Math.min(.95,fit.tilt));
    if(['pebble','dome','chevron','rope','twist','wave','flow','tide'].includes(style))seed(style,angle,diameter*.19,.54);
    if(Math.abs(fit.width-diameter*.16)>.45)seed(style,angle,diameter*.16,fit.tilt)
   }
  }
  // A turned irregular band presents a different width and height at
  // each shoulder. Fit that rotation before falling back to a cylinder.
  if(loss>span*.007){
   for(const style of ['melt','pebble','flow','wave','tide','taper']){
    const angle=clamp(candidates.get(style)?.m.angle||0,-.26,.26);
    for(const turn of [-.18,.18]){
     seed(style,0,diameter*.19,.55,turn);
     if(Math.abs(angle)>.05)seed(style,angle,diameter*.19,.55,turn)
    }
   }
  }
  // Pooled metal and shadows can inflate the bounding box, especially
  // in oblique views. Reuse the optical centre from the measured bore.
  if(loss>span*.012){
   for(const style of ['melt','pebble']){
    for(const az of [-.18,0,.18])for(const angle of [0,-.035,.035]){
     const extra=style==='melt'?1.3:1.45;
     test({...base,angle,style,az,profile:'round',width:diameter*.19,thickness,
      scale:span/(diameter+2*extra*thickness),tilt:fit.tilt,dy:base.dy,dx:base.dx},.1)
    }
   }
  }
  for(const outline of [fit.outline,a.outline]){
   if(outline?.length===9)test({...base,outline},.12)
  }
 }
 if(best.width>6){
  // On a wide band, increasing camera elevation and widening the metal
  // together can preserve the inner aperture while fixing outer shoulders.
  const start=best;
  for(const dt of [-.12,-.07,-.035,.035,.07,.12]){
   const tilt=start.tilt+dt;
   if(tilt<.18||tilt>1.37)continue;
   const width=clamp((start.width*Math.cos(start.tilt)+diameter*(Math.sin(tilt)-Math.sin(start.tilt)))/Math.cos(tilt),1.2,30);
   test({...start,width,tilt,thickness:clamp(start.thickness-.2*(width-start.width),.9,8)})
  }
 }
 if(loss>span*.006){
  const ranked=[...candidates.values()].sort((a,b)=>a.score-b.score);
  let leader=best,minimum=loss;
  for(const {m,score} of ranked.slice(0,3)){
   if(score>minimum+span*.022)break;
   best=m;loss=score;tune(.85);tune(.4);
   if(loss<minimum){minimum=loss;leader=best}
  }
  best=leader;loss=minimum
 }
 if(loss>span*.006)tune(.75);
 tune(.32);tune(.15);
 if(best.az){
  for(const step of [.085,.04,.018]){
   const start=best;
   for(const sign of [-1,1])test({...start,az:start.az+sign*step});
   tune(step*4)
  }
 }
  // Compare similar shoulders in the same camera frame. A broad signet
  // can appear domed if its initial tilt was measured across the table.
  if(head&&(best.style==='signet'||best.style==='dome'||loss>span*.021)){
   let leader=best,minimum=loss;
   for(const style of ['signet','dome']){
    if(style===leader.style)continue;
    best={...leader,style,outline:null};
    loss=error(best);
    tune(.55);tune(.24);
    if(loss+.04<minimum){minimum=loss;leader=best}
   }
   best=leader;loss=minimum
  }
  // A bare signet has a flat table. Measure the drop to both shoulders
  // together so a small error in the roll cannot mimic a dome.
  if(!head&&(best.style==='signet'||best.style==='dome')){
   const roll=axis+best.angle,co=Math.cos(roll),si=Math.sin(roll);
   const px=cx*w+cs*best.dx+sn*best.dy,py=cy*h+sn*best.dx-cs*best.dy;
   const crown=new Float32Array(13);
   for(let i=0;i<fg.length;i++)if(src.fg[i]){
    const x=i%w+.5-px,y=py-Math.floor(i/w)-.5;
    const j=Math.round((co*x-si*y)*24/span)+6;
    if(j>=0&&j<13)crown[j]=Math.max(crown[j],si*x+co*y)
   }
   const top=(crown[5]+crown[6]+crown[7])/3;
   const left=(crown[0]+crown[1])/2,right=(crown[11]+crown[12])/2;
   const drop=(top-(left+right)/2)/span;

   if(drop>.013&&drop<.07&&Math.abs(left-right)<.035*span&&best.style==='signet'){
    const prior=best,limit=loss+span*.012;
    best={...best,style:'dome'};loss=error(best);tune(.45);
    if(loss>limit){best=prior;loss=error(best)}
   }
  }
 // At a steep angle the central setting can obscure part of the second
 // rail. Recheck wide, visibly divided shoulders at the same total span.
 if(head&&best.style==='classic'&&separate>N*.25&&best.width>diameter*.27){
  const prior=best,score=loss;
  best={...prior,style:'double',width:prior.width/1.52,thickness:Math.min(prior.thickness,diameter*.1)};
  loss=error(best);tune(.55);tune(.25);

  if(loss>score+.002*span){best=prior;loss=score}
  else a.checkBand=true
 }
 // A head conceals the distinction between a modest taper and
 // a cylinder. Prefer the simpler surface when registration ties.
 if(head&&a.stones.length===1&&best.style==='taper'&&candidates.get('classic')?.score<loss+span*.003){
  const {m,score}=candidates.get('classic');
  best=m;loss=score;a.checkBand=true
 }
 if(!Number.isFinite(loss)||loss>span*.052){a.checkBand=true;return}
 // Two rails project to twice the 0.49 offset plus a 0.54 width.
 // Preserve the observed outer span, and ask the client to check the gap.
 if(best.style==='classic'&&separate>N*.395&&loss<span*.022&&best.width>3.5){
  best.style='double';best.width/=1.52;best.thickness=clamp(best.thickness,.9,diameter*.1);a.checkBand=true
 }
 // Residual fitting for unusual shoulders. Use the two observed rails
 // together to disambiguate a sideways bend from a local width change.
 // Keep the hidden palm unmodified. A strong improvement over the fitted
 // template is required before retaining any additional control points.
 const clearBand=!head&&['classic','taper'].includes(best.style);
 // A single setting can hide the crown. Fit only the two exposed
 // shoulders and leave the stone and its seat out of the residual.
 const exposed=head&&a.stones.length===1&&len<diameter*.42&&
  ['classic','taper','flow','tide','wave','melt'].includes(best.style);
 if((clearBand||exposed)&&loss>span*(head?.012:.008)&&loss<span*.036&&best.tilt>.25&&best.tilt<1.03&&
    separate<N*.27&&inside.filter(Boolean).length>=45){
  const base=best;
  const measured=sweep(base);
  const controls=Array.from({length:9},(_,i)=>measured.at((i-4)*Math.PI/8).breadth/base.width);
  const fit=fitShoulders(base,controls,inside,outside,starts,ends,error,span,head?4:0);
  if(fit&&error(fit)<loss*.81){
   best=fit;a.curve=fit.nestCurve;
   a.checkBand=true
  }
 }
 const {width,thickness,dx,dy,scale,profile,style,outline,tilt}=best;
 if(head&&(loss>span*.027||tilt>.79)){a.checkBand=true;return}
 // Different shoulders can project to almost the same outline.
 if(loss>span*.016||[...candidates.values()].some(row=>row.m.style!==style&&row.score<loss+span*.0025))a.checkBand=true;
 Object.assign(a,{fitError:loss/span,profile,style,outline,tilt,az:best.az||0,bandAngle:axis+best.angle,width:+width.toFixed(2),thickness:+thickness.toFixed(2),
  camera:{x:cx+(cs*dx+sn*dy)/w,y:cy+(sn*dx-cs*dy)/h,scale:scale/w}})
}
// Fit changes in millimetres, using central differences of the actual
// renderer's band sweep. A small, regularised solve avoids fitting every
// glint. Only samples with observed inner and outer edges contribute.
function fitShoulders(base,controls,inside,outside,starts,ends,error,span,skip){
 const count=22,spacing=.205;
 const target=[];
 const N=starts.length;
 for(let j=-10;j<=10;j++){
  const i=(j+N)%N;
  if(Math.abs(j)>=skip&&inside[i])target.push(i)
 }
 if(target.length<(skip?12:19))return;
 function make(values){
  const outline=controls.map((x,i)=>+clamp(x+values[i+13]/base.width,.55,2.2).toFixed(3));
  const sample=i=>i<0||i>=13?0:values[i];
  const nestCurve=Array.from({length:128},(_,i)=>{
   const angle=(i<64?i:i-128)*Math.PI/64;
   const k=6+angle/spacing,j=Math.floor(k),t=k-j;
   if(k<=-1||k>=13)return 0;
   const p=sample(j-1),q=sample(j),r=sample(j+1),s=sample(j+2);
   const u=q+.5*t*((r-p)+t*(2*p-5*q+4*r-s+t*(3*(q-r)+s-p)));
   return +clamp(u,-3,3).toFixed(3)
  });
  return {...base,outline,nestCurve}
 }
 function residual(values){
  error(make(values));
  const d=[];
  for(const j of target)d.push((starts[j]-inside[j])/base.scale,(ends[j]-outside[j])/base.scale);
  return d
 }
 const vals=new Float64Array(count),difference=.11;
 for(let pass=0;pass<2;pass++){
  const d=residual(vals);
  if(!d.every(Number.isFinite))return;
  const jac=Array.from({length:count},(_,i)=>{
   const trial=vals.slice();
   trial[i]+=difference;
   const high=residual(trial);
   trial[i]-=2*difference;
   const low=residual(trial);
   return high.map((x,j)=>clamp((x-low[j])/(2*difference),-6,6))
  });
  const limit=span*.085/base.scale;
  for(let step=0;step<8;step++)for(let i=0;i<count;i++){
   const row=jac[i];
   let grad=.45*vals[i],weight=.45;
   for(let j=0;j<d.length;j++){
    if(!Number.isFinite(row[j])||Math.abs(d[j])>limit)continue;
    grad+=row[j]*d[j];weight+=row[j]*row[j]
   }
   const smooth=i<13?.65:.95;
   for(const k of [i-1,i+1]){
    const near=k<0||k>=count||(k<13)!==(i<13)?0:vals[k];
    grad+=smooth*(vals[i]-near);weight+=smooth
   }
   const bound=i<13?Math.min(2.5,base.width*.73):base.width*.57;
   const delta=clamp(vals[i]-grad/weight,-bound,bound)-vals[i];
   vals[i]+=delta;
   for(let j=0;j<d.length;j++)if(Number.isFinite(row[j]))d[j]+=delta*row[j]
  }
 }
 return make(vals)
}
// A bright metal highlight is not a separate object. Only analyse small
// details when the silhouette has a prominent raised head or a distinct
// patch of non-metal colour, or the user explicitly asks.
function detailCue(src,view){
 const {fg,hue,chroma,luma,n,w,h,data}=src;
 let colour=0,metal=0,other=0,above=0,below=0,magenta=0;
 const co=Math.cos(view.axis||0),si=Math.sin(view.axis||0);
 for(let i=0;i<n;i++){
  const c=chroma[i],t=hue[i],l=luma[i];
  // Pink and purple facets on a hand can fall inside the skin mask.
  if(t>=326&&c>=16&&data[4*i+2]>data[4*i+1]+3&&data[4*i+3]>128)magenta++;
  if(!fg[i])continue;
  if(c>23&&l>16&&l<244){
   if(t>58&&t<327||t<8&&c>76||t>347&&c>66)colour++;
   else metal++
  }else other++;
  if(view.tilt){
   const y=(Math.floor(i/w)-view.y*h)*co-(i%w-view.x*w)*si;
   above=Math.max(above,-y);below=Math.max(below,y)
  }
 }
 const count=colour+metal+other;
 return magenta>n*.009&&magenta<n*.34||colour>Math.max(26,count*.009)&&colour<count*.78||
  !!view.tilt&&Math.max(above,below)>Math.min(above,below)*1.34&&
  Math.abs(above-below)>Math.max(w,h)*.085
}

// A clear stone can disappear into a pale backdrop or silver highlights.
// Look for compact patches of facets at the band scale. A polished rail
// has one strong direction, while a faceted surface has at least two.
function clearFaces(src,view,box,accents){
 const {fg,luma,chroma,w,h,n}=src,{axis,span}=view;
 const marks=new Uint8Array(n),dense=new Uint8Array(n);
 const cs=Math.cos(axis),sn=Math.sin(axis);
 for(let i=3*w+3;i<n-3*w-3;i++){
  if(!fg[i]||chroma[i]>32||luma[i]<96||i%w<3||i%w>w-4)continue;
  let hi=0,lo=255,neutral=0,xx=0,xy=0,yy=0;
  for(let j=i-w;j<=i+w;j+=w)for(let k=j-1;k<=j+1;k++){
   const x=luma[k+1]-luma[k-1],y=luma[k+w]-luma[k-w];
   xx+=x*x;xy+=x*y;yy+=y*y;
   hi=Math.max(hi,luma[k]);lo=Math.min(lo,luma[k]);neutral+=+(chroma[k]<38)
  }
  if(neutral<7||hi<168||hi-lo<45)continue;
  const weak=(xx+yy-Math.hypot(xx-yy,2*xy))/2;
  marks[i]=+(weak>3300&&weak>.08*(xx+yy))
 }
 for(let i=0;i<n;i++)if(marks[i]){
  let near=0;
  for(let j=i-3*w;j<=i+3*w;j+=w)for(let k=j-3;k<=j+3;k++)near+=marks[k];
  dense[i]=+(near>=6)
 }
 // A row of colourless stones can form one large patch of texture.
 // Use bright neutral regions to separate it, but require both local
 // facet evidence and a dark edge between neighbouring regions.
 const bright=fg.map((v,i)=>+(v&&luma[i]>145&&chroma[i]<29));
 const islands=[];
 for(const g of components(close(bright,w,h,1),w,h,span*span*.003)){
  if(g.edge||g.density<.44||Math.min(g.width,g.height)<span*.065||Math.max(g.width,g.height)>span*.38)continue;
  const x=g.x-view.x*w,y=g.y-view.y*h;
  if(Math.abs(cs*x+sn*y)>span*.52||Math.abs(cs*y-sn*x)<span*Math.sin(view.tilt)*.28)continue;
  let facets=0;
  for(const i of g.pixels)facets+=marks[i];
  if(facets<g.size*.235)continue;
  const s=stone(src,g,box);
  if(s.faceRatio>1.85)continue;
  s.shape=s.faceRatio<1.23?'round':'oval';s.confidence=.67;
  s.ry*=.93;s.rx*=.93;s.clear=true;delete s.edge;
  islands.push(s)
 }
 const out=[];
 for(const g of components(close(dense,w,h,3),w,h,Math.max(30,span*span*.0017))){
  const minor=Math.min(g.width,g.height),major=Math.max(g.width,g.height);
  if(g.edge||g.density<.4||minor<span*.044||major>span*.38)continue;
  const x=g.x-view.x*w,y=g.y-view.y*h,offset=Math.abs(cs*x+sn*y)/span;
  if(offset>.54||Math.abs(cs*y-sn*x)<span*Math.sin(view.tilt)*.25)continue;
  const s=stone(src,g,box);
  if(s.faceRatio>2.05)continue;
  const accent=minor<span*.09||g.size<span*span*.005||offset>.38||s.faceRatio>1.65;
  if(accent&&(major>span*.245||major<span*.065||g.density<.45))continue;
  let light=0;
  for(const i of g.pixels)light+=luma[i];
  if(light<g.size*154)continue;
  // The full cluster includes the outer bright edge of the mount.
  s.shape=s.faceRatio<1.23?'round':'oval';s.confidence=.67;
  s.ry*=.93;s.rx*=.93;s.clear=true;delete s.edge;
  if(accent)accents.push(s);
  else out.push(s)
 }
 const [middle,...sides]=islands.sort((a,b)=>b.ry*b.rx-a.ry*a.rx);
 if(sides.length===2&&middle.ry*middle.rx>1.45*sides[0].ry*sides[0].rx&&
    supportedAccents(middle,[],sides,view,w/box.w,h/box.h).length===2)return islands;
 return out
}

// Measure the apparent radius along the line to the next stone. The
// long axis of a vertical oval overstates its width at the shoulders.
function sameFace(a,b,w,h){
 const dx=(a.cx-b.cx)*w,dy=(a.cy-b.cy)*h,d=Math.hypot(dx,dy);
 if(d<1)return true;
 function radius(s){
  const c=Math.cos(s.angle),t=Math.sin(s.angle);
  return d/Math.hypot((dx*c+dy*t)/(w*s.rx),(dy*c-dx*t)/(h*s.ry))
 }
 return d<.93*(radius(a)+radius(b))
}

// A shallow view can compress a shoulder accent below the threshold for
// an independent centre. Accept such a patch only when two measured
// facet clusters flank a larger face. Never mirror a missing neighbour.
function supportedAccents(main,faces,accents,view,w,h){
 if(!main||!accents.length)return [];
 const cs=Math.cos(view.axis),sn=Math.sin(view.axis);
 const positions=faces.concat(accents).filter(s=>s!==main&&s.ry<main.ry*.89&&!sameFace(s,main,w,h)).map(s=>{
  const dx=(s.cx-main.cx)*w,dy=(s.cy-main.cy)*h;
  return {s,u:cs*dx+sn*dy,v:cs*dy-sn*dx}
 });
 const paired=[];
 for(const a of positions){
  if(!accents.includes(a.s)||Math.abs(a.v)>main.ry*h*1.15)continue;
  const b=positions.find(b=>a.u*b.u<0&&Math.abs(b.v)<main.ry*h*1.15&&
   Math.abs(a.u/b.u)>.39&&Math.abs(a.u/b.u)<2.55&&a.s.ry/b.s.ry>.52&&a.s.ry/b.s.ry<1.92);
  if(b)paired.push(a.s)
 }
 return paired
}

// Use the shoulders to recover the shank even when the tabletop and
// shadow form one foreground region. Only inspect faces on a raised head.
function rimMatch(src,rim,box,diameter,details){
 const {w,h}=src,{cx,cy,rx,ry,axis,thick,mask,head}=rim;
 const below=head&&(head.y-cy)*Math.cos(axis)>(head.x-cx)*Math.sin(axis);
 const tilt=(below?-1:1)*Math.asin(clamp(ry/rx,0,.70));
 // The observed edge also includes the inner wall on the tilted band.
 const gauge=thick/(1+.7*Math.abs(Math.sin(tilt)));
 const width=+clamp(diameter*gauge/(2*rx-gauge),1.2,5).toFixed(2);
 const thickness=+clamp(width*.9,1,2.1).toFixed(2);
 const a={detected:true,metal:'yellow',style:'classic',finish:'polished',profile:'round',
  width,thickness,tilt,bandAngle:axis,variant:1,stones:[],rimAlpha:{w,h,mask}};
 // A perspective projection shifts the centre of the two visible rails
 // toward the near shoulder. Recover the optical centre rather than
 // anchoring the band on the apparent centre of a gemstone.
 const c=Math.cos(axis),s=Math.sin(axis),radius=(diameter+thickness)/2;
 const k=Math.cos(tilt)*radius/90,offset=Math.sign(tilt)*ry*k;
 a.camera={x:(cx-s*offset)/w,y:(cy+c*offset)/h,scale:rx*Math.sqrt(1-k*k)/(radius*w)};
 a.frame=box;
 if(!head||details===false)return a;
 const faces=window.referencePair(src,rim);
 if(!faces){a.checkHead=true;return a}
 const sx=box.w/w,sy=box.h/h;
 a.stones=faces.map(s=>({...s,cx:box.x+s.cx*sx,cy:box.y+s.cy*sy,rx:s.rx*sx,ry:s.ry*sy}));
 const [l,r]=a.stones;
 a.origin={cx:(l.cx+r.cx)/2,cy:(l.cy+r.cy)/2};
 // The camera is 90 mm from the ring centre. The visible crowns sit
 // closer than the shoulders, so measuring them on the same plane
 // would enlarge the stones and shrink the band in the overlay.
 const depth=diameter/2+thickness+faces[0].rx*(diameter+thickness)/(2*rx)+1;
 const mm=(diameter+thickness)/(2*rx)*(1-depth*Math.cos(tilt)/90);
 a.relativeSize=2*faces[0].ry*mm/(diameter+2*thickness);
 const aspect=(w*box.h)/(h*box.w);
 fitFaces(a,diameter,box,aspect);
 if(l.face){
  r.face={...l.face,angle:2*axis-l.face.angle};
  r.lift=l.lift
 }
 return a
}

// A face measured in pixels is foreshortened. Use the independently fitted
// band camera and the perspective derivative at the top of the setting.
// Leave the pixel outlines intact for marking, masking and colour sampling.
function fitFaces(a,diameter,box,aspect){
 const s=a.stones[0],co=Math.cos(a.tilt);
 if(!s||!a.camera||co<.7||a.busy||!['oval','round','pear'].includes(s.shape))return;
 const D=diameter+2*a.thickness;
 const z=(diameter/2+a.thickness+1+.39*(a.relativeSize||.25)*D)/90;
 // Recover the yaw of an off-centre face from its displacement along
 // the band. Its horizontal tangent is also foreshortened on that view.
 const dx=(s.cx-(a.origin?.cx??s.cx))*aspect,dy=s.cy-(a.origin?.cy??s.cy);
 const scale=a.camera.scale*box.w*aspect;
 const u=(dx*Math.cos(a.bandAngle)+dy*Math.sin(a.bandAngle))/(90*z*scale);
 if(Math.abs(u)>.78)return;
 const se=Math.sin(a.tilt);
 let sa=u*(1-z*co);
 for(let i=0;i<3;i++)sa=u*(1-z*co*Math.sqrt(1-sa*sa));
 const ca=Math.sqrt(1-sa*sa),depth=1-z*co*ca,unit=depth/scale;
 // Invert the local camera derivative in the shank tangent / width basis.
 const j00=(ca-z*co)/depth,j01=z*sa*se/depth,j10=sa*se/depth,j11=(co-z*ca)/depth;
 const det=j00*j11-j10*j01;
 if(det<.38)return;
 const theta=s.angle-a.bandAngle,si=Math.sin(theta),cs=Math.cos(theta);
 const r=Math.min(1,s.rx*aspect/s.ry);
 const ux=(j11*cs-j01*si)*r/det,uy=(j00*si-j10*cs)*r/det;
 const vx=(-j11*si-j01*cs)/det,vy=(j00*cs+j10*si)/det;
 const xx=ux*ux+vx*vx,yy=uy*uy+vy*vy,xy=-(ux*uy+vx*vy);
 const diff=Math.hypot(xx-yy,2*xy);
 const stretch=Math.sqrt((xx+yy+diff)/2);
 const ratio=stretch/Math.sqrt((xx+yy-diff)/2);
 const relative=2*s.ry*unit*stretch/D;
 if(!Number.isFinite(ratio)||relative<.05||relative>.86||ratio>3)return;
 let angle=.5*Math.atan2(2*xy,yy-xx);
 if(Math.cos(angle-theta)<0)angle+=Math.PI;
 s.lift=stretch;
 // An inset facet mask and a nearly circular, off-axis contour have
 // less reliable principal axes. Allow for that uncertainty at the cut boundary.
 if(s.shape==='pear'){
  // A pointed cut preserves handedness. The major principal axis of
  // its bounding ellipse is less reliable than the actual tip ray.
  const long=Math.hypot(vx,vy);
  s.lift=long;
  s.face={shape:'pear',faceRatio:clamp(long*long*det/r,1,3.9),angle:Math.atan2(-vx,vy)+a.bandAngle};
  a.relativeSize=2*s.ry*unit*long/D;
  return
 }
 const roundLimit=s.clear?1.19:a.origin&&s.shape==='round'?1.17:1.13;
 // On a steep view the clear face may be almost circular, making
 // its fitted angle unstable. If the observed long axis runs along the
 // band, use the area correction for a circle instead of elongating it.
 const oblique=s.clear&&s.shape==='round'&&ratio<1.34&&co<.86&&Math.abs(cs)<.34;
 if(oblique)s.lift=Math.sqrt(r/det);
 s.face={shape:oblique||ratio<roundLimit?'round':'oval',faceRatio:oblique?1:ratio,angle:angle+a.bandAngle};
 a.relativeSize=oblique?relative*s.lift/stretch:relative;
 // Clear face outlines are inset to avoid the prongs. Recover that
 // margin for sizing and allow for the greater depth on each shoulder.
 for(const t of a.stones.slice(1)){
  if(!t.clear||t.shape!=='round')continue;
  const dx=(t.cx-s.cx)*unit*aspect,dy=(t.cy-s.cy)*unit;
  const u=clamp((dx*Math.cos(a.bandAngle)+dy*Math.sin(a.bandAngle))/(D*.5+1),-.95,.95);
  t.lift=(1-(z-.015)*Math.sqrt(1-u*u)*co)/(1-z*co)/.93
 }
}
// Warm reflections and skin can join a band to the whole hand. Inside a
// user-selected area look for local colour islands instead of treating the
// largest foreground component as one stone. Avoid red/yellow metal glare.
// The editor yields between the same stages used by catalogue and
// geometry tests. Closing the dialog discards the unfinished analysis.
function detect(...args){
 const work=analyse(...args);
 let step;
 do{step=work.next()}while(!step.done);
 return step.value
}
function* analyse(img,box=full,diameter=17.3,details='auto'){
 const src=pixelsFrom(img,box);
 const result=initialMatch(img,box,diameter,details,src);
 if(result.stones?.length||result.busy||result.rimAlpha||!window.BandContour)return result;
 yield 'Tracing the inside and outside edges…';
 result.metal=window.BandContour.bandColour(src,result);
 const fitted=window.BandContour.fit(src,diameter,result);
 const match=fitted||result;
 if(!match.detected||!match.camera||!window.BandContour.polish)return match;
 const [iw,ih]=size(img);
 const resolution=clamp(Math.round(Math.max(iw*box.w,ih*box.h)),256,576);
 yield 'Fitting the width and curves in 3D…';
 return window.BandContour.polish(resolution===256?src:pixelsFrom(img,box,resolution),diameter,match)
}
function initialMatch(img,box,diameter,details,src){
 const {w,h,n,data,hue,chroma,luma}=src;
 const [iw,ih]=size(img),span=Math.max(w,h);
 let gold=0,skin=0,bright=0,silver=0,colour=0;
 const metals=new Uint8Array(n);
 for(let i=0;i<n;i++){
  const t=hue[i],c=chroma[i],l=luma[i];
  if(t<25&&c>25&&(i<8*w||i>=w*(h-8)||i%w<8||i%w>w-9))skin++;
  if(t>29&&t<55&&c>24&&l>50){gold++;metals[i]=1}
  if(c>61&&l>17&&(t>64&&t<328||t<6||t>348)&&data[4*i+3]>128)colour++;
  if(l>142){bright++;if(c<22)silver++}
 }
 const busy=src.noise>11||skin>(w+h)*2.5;
 let recovered;
 if(gold>n*.008&&window.referenceRim&&(busy||colour<n*.003)){
  // A narrow highlight can vanish on one sampling grid. When the
  // shoulders or face are uncertain, check a second grid once.
  for(const resolution of [384,448]){
   const fine=pixelsFrom(img,box,resolution);
   // Low saturation photos lose their highlights at the first threshold.
   // Still require two opposed shoulders and an open bore on the retry.
   const rim=window.referenceRim(fine)||(resolution===448&&!recovered&&window.referenceRim(fine,27));
   if(!rim)continue;
   const match=rimMatch(fine,rim,box,diameter,details);
   // A two-face hypothesis can lock onto two facets of one coloured
   // stone. Prefer independently segmented colours on a quiet background.
   if(match.stones.length){
    if(colour<n*.003)return match;
    recovered={...match,stones:[],origin:null,relativeSize:null,checkHead:true};
    break
   }
   if(!recovered||rim.head)recovered=match;
   if(!rim.head)break
  }
  if(busy&&recovered?.checkHead&&(box===full||colour<n*.003))return recovered
 }
 if(busy&&box===full)return {busy:true,detected:false,stones:[]};
 // The strongly thresholded cutout loses silver highlights. Estimate
 // the geometry separately, falling back to shadow removal if necessary.
 let view=!busy?scene(src):{};
 // Preserve the lower contrast rails of bright silver on a quiet
 // background. A near-white glint through the shoulder can otherwise
 // make a solid shank look like two independent rails.
 const threshold=src.noise<3&&silver>bright*.945&&gold<n*.004&&view.tilt>.31&&view.tilt<.43?19:25;
 const fg=!busy&&view.tilt?close(view.tilt<.2?src.fg:src.fg.map((p,i)=>+(p&&src.diff[i]>threshold)),w,h,2):null;
 if(!busy&&!view.tilt&&!view.multiple)view=scene({...src,fg:silhouette(src)});
 if(view.multiple)return {detected:false,multiple:true,stones:[]};
 const base=window.photoAnalysis(img,'ring',box,0);
 const surface={...src,fg:fg||isolate(src,busy).map(alpha=>+(alpha>=128))};
 let fit=!busy&&window.PhotoRegions.fitBand(surface,diameter);
 if(!fit&&view.tilt&&view.tilt<1.24&&base.detected){
  // A wave can have a complete opening but fail a concentric ellipse fit.
  fit={axis:view.axis,cx:view.x,cy:view.y,span:view.span,width:base.width,
   thickness:1.6,tilt:Math.min(1.4,view.tilt+Math.atan(base.width/diameter)*.72)}
 }
 const accents=[],clear=details!==false&&view.tilt?clearFaces(src,view,box,accents):[];
 const extra=details===true||details==='auto'&&(clear.length||detailCue(surface,view));
 // A low confidence filled patch (even one with bright edges) is not
 // enough evidence for a band. Hand crops with marked faces can still
 // be traced without a visible opening.
 function doubtful(){
  if(fit||view.tilt)return false;
  if(base.confidence<.3)return true;
  const body=components(surface.fg,w,h,n*.012)[0];
  return !body||body.size>.65*n||body.edge&&body.width>=.96*w&&body.height>=.9*h
 }
 const unclear={detected:false,unclear:true,stones:[]};
 if(!extra){
  if(recovered&&!fit&&!view.tilt)return recovered;
  if(doubtful())return unclear;
  base.busy=busy;
  if(fit){
   Object.assign(base,{detected:true,bandOnly:true,bandAngle:fit.axis,tilt:fit.tilt,width:fit.width,thickness:fit.thickness});
   refineBand(base,surface,fit,diameter);
   if(recovered?.checkHead){
    if(!base.camera)return recovered;
    if(base.checkBand||base.style==='classic')base.checkHead=true
   }
  }else if(view.tilt){
   base.tilt=view.tilt;base.bandAngle=view.axis
  }
  if(box!==full&&!base.detected){
   const body=components(surface.fg,w,h,n*.012)[0];
   if(body&&body.size<n*.94){
    base.detected=base.bandOnly=true;
    base.bandAngle=principalAxis(body,w);
    base.width=+clamp(diameter*body.size/Math.max(body.width,body.height)**2,1.2,30).toFixed(2);
    if(gold>n*.1)base.metal='yellow'
   }
  }
  return base
 }
 const a=window.photoAnalysis(img,'ring',box,busy?3:7);
 // On bright white metal, a small achromatic highlight on one shoulder
 // often looks like an isolated face. Preserve paired facet evidence,
 // raised centres and colour detections. Leave ambiguous glare editable
 // via the manual marking tool rather than inventing another setting.
 if(!busy&&view.tilt&&gold<n*.004&&silver>bright*.945){
  if(clear.length===1){
   const s=clear[0],x=((s.cx-box.x)/box.w-view.x)*w,y=((s.cy-box.y)/box.h-view.y)*h;
   const u=Math.abs(x*Math.cos(view.axis)+y*Math.sin(view.axis));
   if(u>view.span*.13&&s.ry*h/box.h<view.span*.09)accents.push(clear.pop())
  }
  if(!clear.length&&a.stones.length===1){
   const s=a.stones[0];
   if(!s.edge&&s.confidence<.62&&s.ry*h/box.h<view.span*.09){
    a.stones=[];a.relativeSize=null;a.bandOnly=true;a.gemFound=false;a.variant=0
   }
  }
 }
 if(a.detected&&(clear.length||accents.length)){
  // Neutral fragments can be narrower than an entire clear face. Use
  // the full measured group if it explains every original fragment.
  if((clear.length===3||clear.length===1&&a.stones.length>1&&
      a.stones.every(s=>s.ry*s.rx<.6*clear[0].ry*clear[0].rx))&&a.stones.length&&a.stones.every(s=>
      !s.edge&&clear.some(t=>sameFace(s,t,iw,ih)))){
   a.stones=[];a.relativeSize=null
  }
  const main=a.stones[0]||clear[0];
  const extra=supportedAccents(main,[...a.stones,...clear],accents,view,iw,ih);
  for(const s of [...clear,...extra]){
   if(a.stones.length===7||a.stones.some(p=>sameFace(p,s,iw,ih)))continue;
   a.stones.push(s)
  }
  if(!a.relativeSize&&a.stones.length){
   a.relativeSize=2*a.stones[0].ry*h/(box.h*view.span);
   a.bandOnly=false;a.gemFound=true;a.variant=1
  }
 }
 if(a.stones.length){
  if(fit&&fit.thickness<diameter*.18)a.thickness=fit.thickness;
  else if(fit)a.checkBand=true;
  if(!fit||!view.tilt||busy)a.checkBand=true
 }
 if(view.tilt&&a.detected&&(!a.tilt||!a.stones.length)){
  if(!a.stones.length)a.bandAngle=view.axis;
  a.tilt=Math.min(view.tilt,a.stones.length?Math.PI/4:Math.PI/2)
 }
 // On a tilted, asymmetric shank the opening can be far to one
 // side of the true centre. Test the exposed shoulders independently.
 if(fit&&view.tilt<.8&&a.detected&&a.stones.length){
  const s=a.stones[0],x=(s.cx-box.x)/box.w,y=(s.cy-box.y)/box.h;
  if((view.y-y)*h*Math.cos(view.axis)+(x-view.x)*w*Math.sin(view.axis)>view.span*.1){
   // Side settings obscure the shoulder width. In that case take only
   // the camera from the fit and keep the independently sampled shank.
   const fitted=a.stones.length===1?a:{...a};
   refineBand(fitted,surface,fit,diameter,{x:x*w,y:y*h});
   if(fitted!==a&&fitted.camera&&a.thickness&&Math.abs(fitted.bandAngle-view.axis)<.16)
    Object.assign(a,{tilt:fitted.tilt,bandAngle:fitted.bandAngle,camera:fitted.camera,az:fitted.az});
   if(a.camera){
    const dx=(x-a.camera.x)*w,dy=(y-a.camera.y)*h,cs=Math.cos(a.bandAngle),sn=Math.sin(a.bandAngle);
    const along=cs*dx+sn*dy;
    if(Math.abs(along)>span*.015)a.origin={cx:s.cx-along*cs*box.w/w,cy:s.cy-along*sn*box.h/h};
    fitFaces(a,diameter,box,iw/ih);a.frame=box;
    return a
   }
  }
 }
 // When looking across an open band, its visible bore is flattened by
 // perspective. A stone off-centre can turn the local tangent by tens of
 // degrees. Align the whole row to the bore, with the main stone on top.
 if(view.tilt&&view.tilt<.8&&a.detected&&a.stones.length){
  // Stone positions are normalized to the original image, whereas the
  // opening and its orientation were measured inside the selected crop.
  const main=a.stones[0],dx=((main.cx-box.x)/box.w-view.x)*w,dy=((main.cy-box.y)/box.h-view.y)*h;
  const up=dx*Math.sin(view.axis)-dy*Math.cos(view.axis);
  if(Math.abs(up)>.56*Math.hypot(dx,dy)||a.stones.length>=3&&Math.abs(up)>view.span*.075){
   a.bandAngle=view.axis;
   // Project the row onto the normal through the bore centre. The
   // largest gem need not be centred, e.g. on an asymmetric cluster.
   const cs=Math.cos(view.axis),sn=Math.sin(view.axis),along=cs*dx+sn*dy;
   if(Math.abs(along)>.015*span){
    a.origin={cx:main.cx-along*cs*box.w/w,cy:main.cy-along*sn*box.h/h}
   }
   // The near and far inner edges conceal part of the opening.
   if(diameter>0&&a.width>0)a.tilt=(up<0?-1:1)*Math.min(Math.PI/4,view.tilt+Math.atan(a.width/diameter))
  }
 }
 if(recovered?.checkHead&&!a.stones.length&&!fit)return recovered;
 a.busy=busy;
 if(!busy&&a.detected){
  if(!a.stones.length&&doubtful())return recovered||unclear;
  if(!a.stones.length&&fit){
   refineBand(a,surface,fit,diameter);
   if(recovered?.checkHead){
    if(!a.camera)return recovered;
    if(a.checkBand||a.style==='classic')a.checkHead=true
   }
  }
  return a
 }
 if(box===full)return a;
 const masks=Array.from({length:4},()=>new Uint8Array(n)),picks=[];
 const yellow=gold>n*.105&&silver<bright*.6;
 for(let i=0;i<n;i++){
  const t=hue[i],c=chroma[i],l=luma[i],r=data[i*4],b=data[i*4+2];
  if(c>10&&l>12&&t>55&&t<180)masks[0][i]=1;
  if(c<=17&&l>19&&l<135&&Math.abs(r-b)<13)masks[3][i]=1;
  if((c>10&&t>=180&&t<330||c>15&&(t>=330||t<13)&&r-b<52)&&l>18)masks[1][i]=1;
  if(yellow&&(l>120&&c<24&&r<b+13||l>155&&c<48&&r<b+23))masks[2][i]=1;
 }
 for(const [k,mask] of masks.entries()){
  const neutral=k===2,m=close(mask,w,h,3);
  for(const group of components(m,w,h,Math.max(38,n*.004))){
   if(group.edge||group.density<.33||Math.min(group.width,group.height)<span*.044||Math.max(group.width,group.height)>span*.67)continue;
   let count=0,light=0,hi=0,lo=255;
   for(const j of group.pixels){
    count+=mask[j];light+=luma[j];hi=Math.max(hi,luma[j]);lo=Math.min(lo,luma[j])
   }
   if(count<group.size*.24||hi-lo<22)continue;
   const s=stone(src,group,box);
   if(s.faceRatio>2.7||s.ry*2*ih>Math.max(iw*box.w,ih*box.h)*.66)continue;
   const pearl=neutral&&group.size<n*.023&&group.density>.61&&s.faceRatio<1.4&&light/group.size>165;
   if(neutral&&!pearl&&(group.size<n*.02||light/group.size<130||s.faceRatio>1.9||hi-lo<52))continue;
   if(pearl){
    s.shape='round';s.rx=s.ry*ih/iw;s.faceRatio=1;s.dome=true;delete s.edge
   }
   if(k===3&&(group.size<n*.017||group.density<.46))continue;
   picks.push({s,score:group.weight*(neutral?.8:1),k,group})
  }
 }
 const found=[];
 for(const item of picks.sort((a,b)=>b.score-a.score)){
  const {s,group:g,k}=item;
  if(s.taken)continue;
  for(const p of picks){
   if(p===item||p.k!==k||p.s.taken||s.dome||p.s.dome||dist(p.s,s,iw,ih)>1.47*(s.ry+p.s.ry)*ih)continue;
   const q=p.group;
   const x=Math.max(q.left-g.left-g.width,g.left-q.left-q.width,0);
   const y=Math.max(q.top-g.top-g.height,g.top-q.top-q.height,0);
   // Split facets can touch, but two complete neighbours should not be
   // fused just because their colours match.
   if(Math.hypot(x,y)>span*.06||Math.min(g.density,q.density)>.55&&
    Math.min(g.size,q.size)>Math.max(g.size,q.size)*.38&&Math.hypot(x,y)>span*.009)continue;
   const left=Math.min(q.left,g.left),top=Math.min(q.top,g.top);
   const merged=stone(src,{pixels:[...g.pixels,...q.pixels],size:g.size+q.size,top,left,
     height:Math.max(g.top+g.height,q.top+q.height)-top},box);
   if(merged.ry*ih<=Math.max(iw*box.w,ih*box.h)*.32){
    Object.assign(s,merged);p.s.taken=true;break
   }
  }
  if(found.some(p=>dist(s,p,iw,ih)<.93*(p.ry+s.ry)*ih))continue;
  found.push(s);if(found.length===7)break
 }
 const fill=Math.max(iw*box.w,ih*box.h);
 if(found.length){
  a.stones=found;a.relativeSize=found[0].ry*2*ih/fill
 }else{
  a.stones=a.stones.filter(s=>s.ry*2*ih>fill*.1&&s.confidence>.71)
 }
 if(!a.stones.length&&doubtful())return recovered||unclear;
 if(yellow)a.metal='yellow';
 else if(silver>bright*.48)a.metal='silver';
 const body=components(close(metals,w,h,4),w,h,90)[0];
 if(w>h*1.6)a.bandAngle=0;
 else if(body&&body.width*body.height>n*.25&&yellow)a.bandAngle=principalAxis(body,w);
 else if(h>w*1.1)a.bandAngle=Math.PI/2;
 else a.bandAngle=0;
 if(found.length>=2){
  const axis=Math.atan2((found[1].cy-found[0].cy)*ih,(found[1].cx-found[0].cx)*iw);
  if(Math.abs(Math.sin(axis-a.bandAngle))<.6||w>h*1.18&&Math.abs(Math.sin(axis))<.36)a.bandAngle=Math.atan(Math.tan(axis))
 }
 a.stones=a.stones.filter((s,i)=>{
  if(!i)return true;
  const dx=iw*(s.cx-a.stones[0].cx),dy=ih*(s.cy-a.stones[0].cy);
  const delta=dy*Math.cos(a.bandAngle)-dx*Math.sin(a.bandAngle);
  return Math.abs(delta)<fill*(s.dome?.23:.17)
 });
 a.detected=true;a.profile='round';a.finish='polished';a.variant=0;a.outline=null;a.tilt=0;
 a.style='classic';a.checkBand=true;
 return a
}


function boxStone(img,b){
 const src=pixelsFrom(img,b),[iw,ih]=size(img),w=b.w*iw,h=b.h*ih,l=Math.max(w,h),r=l/Math.min(w,h);
 // A tight outline gets the final say. A reflection covering only one facet
 // must never replace the face the user just marked.
 const s=window.photoAnalysis(img,'gem',b).stones[0];
 if(s?.edge&&s.bounds.w>b.w*.78&&s.bounds.h>b.h*.78&&s.faceRatio<r*1.5)return s;
 return {cx:b.x+b.w/2,cy:b.y+b.h/2,rx:Math.min(w,h)/(iw*2),ry:l/(ih*2),
  faceRatio:r,shape:r<1.1?'round':'oval',angle:w>h?Math.PI/2:0,color:colorOf(src)}
}
function arrange(a,aspect,length){
 const [main,...others]=a.stones;
 const stones=main?[{...main}]:[];
 if(main){
  const px=length/(2*main.ry*(main.lift||1)),cs=Math.cos(a.bandAngle),sn=Math.sin(a.bandAngle);
  const root=a.origin||main;
  const point=s=>{
   const x=(s.cx-root.cx)*px*aspect,y=(s.cy-root.cy)*px;
   return {...s,along:x*cs+y*sn,shift:x*sn-y*cs}
  };
  if(a.origin)stones[0]=point(main);
  const sorted=others.map(point).sort((s,t)=>Math.abs(s.along)-Math.abs(t.along));
  let left=0,right=0;
  for(const s of sorted){
   const negative=s.along<0&&left<3||right===3;
   s.side=negative?'left':'right';
   if(negative)left++;else right++;
   stones.push(s)
  }
  // For a raised accent between the centre and a shoulder, build the
  // shoulder first. Preserve the usual left/right order for level rows.
  if(a.setting==='reef'){
   for(const side of ['left','right']){
    const same=stones.filter(s=>s.side===side);
    if(same.length<2)continue;
    const [small,outer]=same,dx=Math.abs(small.along/outer.along);
    if(dx>.2&&dx<.85&&small.ry<outer.ry*.65&&small.shift>length*.30){
     const i=stones.indexOf(small),j=stones.indexOf(outer);
     stones[i]=outer;stones[j]={...small,nest:true,traceY:small.shift,shift:0}
    }
   }
  }
 }
 return stones
}
function plan(model,a,aspect,length){
 const stones=arrange(a,aspect,length).map(s=>{
  if(!s.face)return s.lift?{...s,ry:s.ry*s.lift}:s;
  const gem={...s,...s.face,ry:s.ry*s.lift};
  if(s.shape!==gem.shape||Math.abs(Math.sin(s.angle-gem.angle))>.25)delete gem.edge;
  return gem
 });
 const primary=stones[0];
 if(primary?.knownWidth!=null){
  if(!(primary.knownWidth>=Math.max(1,length/4)&&primary.knownWidth<=length))throw Error('Check centre width.');
  primary.faceRatio=length/primary.knownWidth
 }
 const anchored=a.frame&&a.camera&&stones.length;
 const d=window.ShapeLab.photoDesign({...a,detected:true,measured:length,stones,positioned:!anchored},
  a.thickness?{...model,thickness:a.thickness}:model);
 if(anchored&&stones.length===1&&a.jointSeat){
  d.cfg.gems[0].photoSeat=a.jointSeat.slice();return d
 }
 if(anchored){
  // Intersect each measured image ray with the cylinder through its own
  // crown. Lens perspective, metal thickness and shoulder height change
  // from stone to stone. The fitted band remains fixed during edits.
  const targets=projectedMarks(a,stones,aspect);
  const co=Math.cos(a.tilt||0),si=Math.sin(a.tilt||0);
  for(let pass=0;pass<7;pass++){
   const mounts=window.gemMounts(d.cfg,d.variant);
   let moved=false;
   mounts.forEach((m,i)=>{
    const g=d.cfg.gems[i],{u,v}=targets[i],r=m.z+m.crown;
    const z=r*Math.cos(m.angle-(a.az||0));
    const k=(90-z*co+m.centre*si)/90;
    const angle=(a.az||0)+Math.asin(clamp(u*k/r,-.99,.99));
    const offset=(v*k-z*si)/co-m.centre+(g.photoSeat?.[1]||0);
    const seat=[+clamp(angle*m.ro,-24,24).toFixed(2),+clamp(offset,-12,12).toFixed(2)];
    if(g.photoSeat?.[0]!==seat[0]||g.photoSeat?.[1]!==seat[1])moved=true;
    g.photoSeat=seat
   });
   if(!moved)break
  }
 }
 return d
}
function projectedMarks(a,stones,aspect){
 const box=a.frame,cam=a.camera,cs=Math.cos(a.bandAngle),sn=Math.sin(a.bandAngle);
 return stones.map(s=>{
  const x=((s.cx-box.x)/box.w-cam.x)/cam.scale;
  const y=((box.y-s.cy)/box.h+cam.y)*box.h/(box.w*aspect*cam.scale);
  return {u:x*cs-y*sn,v:y*cs+x*sn}
 })
}
// Keep an unmodified local source for eraser repairs. The matte is only
// visual. Replacing a background cannot change any measured landmarks.
function isolate(src,busy,trace){
 const {w,h,fg,hue,chroma,luma,data,n}=src;
 const silver=trace&&!busy&&!trace.stones.length&&window.BandContour?.neutralMetal?.(src);
 const raw=silver||(busy?fg.slice():silhouette(src));
 // Neutral reflections in polished silver can be as dark as the backdrop.
 // Recover them only on a consistently coloured background, where the
 // darker contact shadow still carries the background hue.
 if(trace&&!busy&&src.diff&&src.noise<=8){
  let dark=0,tinted=0;
  for(let i=0;i<n;i+=3)if(!fg[i]&&data[i*4+3]>120&&luma[i]<108){
   dark++;if(chroma[i]>17)tinted++
  }
  if(dark>n*.065&&tinted>dark*.8)for(let i=0;i<n;i++){
   if(chroma[i]<15&&src.diff[i]>13&&data[i*4+3]>120)raw[i]=1
  }
 }
 if(busy)for(let i=0;i<n;i++){
  const t=hue[i],c=chroma[i],l=luma[i];
  if(c>18&&(t<24||t>346&&data[4*i+2]<=data[4*i+1]+3)&&l>35&&l<216)raw[i]=0;
  else if((t>29&&t<58&&c>23||l>172||l<48)&&data[4*i+3]>96)raw[i]=1
 }
 if(busy&&trace?.stones.length){
  // A narrow envelope around the marked row helps separate stacked
  // rings on a hand. Preserve the outer edge of each marked stone.
  const {stones,axis}=trace,cs=Math.cos(axis),sn=Math.sin(axis),span=Math.max(w,h);
  const normal=stones.map(s=>cs*s.y-sn*s.x).sort((a,b)=>a-b);
  const centre=normal[Math.floor(normal.length/2)];
  const corridor=Math.max(span*.106,...stones.map(s=>s.rx*.85));
  for(let i=0;i<n;i++){
   const x=i%w,y=Math.floor(i/w),d=Math.abs(cs*y-sn*x-centre);
   const support=stones.some(s=>{
    const dx=x-s.x,dy=y-s.y;
    return ((dx*s.cs+dy*s.sn)/(s.rx+span*.042))**2+
     ((dy*s.cs-dx*s.sn)/(s.ry+span*.042))**2<=1
   });
   if(support)raw[i]=1;
   else if(d>corridor*1.27)raw[i]=0
  }
 }
 const radius=Math.max(1,Math.round(Math.min(w,h)/(busy?88:155)));
 const parts=components(close(raw,w,h,radius),w,h,Math.max(5,.00035*n));
 const result=new Uint8Array(n);
 for(const g of parts){
  if(g!==parts[0]&&(g.size<parts[0].size*.016||g.edge&&g.central<.62||
   !busy&&(Math.abs(g.x-parts[0].x)>parts[0].width*.6||Math.abs(g.y-parts[0].y)>parts[0].height*.6)))continue;
  for(const i of g.pixels)result[i]=1
 }
 // Fill small glints in polished metal but keep the bore open.
 for(const gap of components(result.map(v=>1-v),w,h,1)){
  if(!gap.edge&&gap.size<n*(busy?.012:.006)&&
   (busy||Math.max(gap.width,gap.height)<Math.max(w,h)*.17))for(const i of gap.pixels)result[i]=1
 }
 const matte=new Uint8ClampedArray(n);
 for(let y=1;y<h-1;y++)for(let i=y*w+1;i<(y+1)*w-1;i++){
  const sum=result[i-1]+result[i+1]+result[i-w]+result[i+w];
  matte[i]=(result[i]*4+sum)*255/8
 }
 for(let i=0;i<n;i++)if(i<w||i>=n-w||i%w===0||i%w===w-1)matte[i]=result[i]*255;
 return matte
}
function cutout(image,box,base,a){
 const src=a.rimAlpha||pixelsFrom(image,box,Math.min(768,Math.max(base.width,base.height)));
 const trace={axis:a.bandAngle,stones:a.stones.map(s=>({
  x:(s.cx-box.x)*src.w/box.w,y:(s.cy-box.y)*src.h/box.h,cs:Math.cos(s.angle),
  sn:Math.sin(s.angle),rx:s.rx*src.w/box.w,ry:s.ry*src.h/box.h
 }))};
 // Use the same independent cutout for the fit and the comparison.
 const band=!a.rimAlpha&&!a.busy&&!a.stones.length&&a.camera&&a.fittedContour?
  window.BandContour?.readSurface(src,a.metal,true):null;
 const alpha=a.rimAlpha?.mask||(band?.bore?band.mask.map(v=>255*v):isolate(src,a.busy,trace));
 const {blank}=window.RingReference,mask=blank(src.w,src.h),p=mask.getContext('2d');
 const data=p.createImageData(src.w,src.h);
 for(let i=0;i<alpha.length;i++)data.data[4*i+3]=alpha[i];
 p.putImageData(data,0,0);
 // Keep highly reflective or dark stones inside the mask.
 for(const s of a.stones){
  p.save();p.translate((s.cx-box.x)*src.w/box.w,(s.cy-box.y)*src.h/box.h);
  p.rotate(s.angle);p.beginPath();
  for(let j=0;j<=64;j++){
   const [x,y]=window.stoneOutline(s,j*Math.PI/32);
   p.lineTo(x*s.rx*src.w/box.w,-y*s.ry*src.h/box.h)
  }
  p.fill();p.restore()
 }
 const layer=blank(base.width,base.height),ctx=layer.getContext('2d');
 ctx.drawImage(base,0,0);
 ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0,layer.width,layer.height);
 return layer
}
// A front view, often a ring on a hand, may have no visible bore. Sample
// the metal across the crop at the same nine angles as the shape editor.
// Guard against short, clipped patches becoming a complete ring profile.
function frontBand(canvas,a,model){
 const w=canvas.width,h=canvas.height,cs=Math.cos(a.bandAngle),sn=Math.sin(a.bandAngle);
 const data=canvas.getContext('2d').getImageData(0,0,w,h).data;
 const bins=Math.ceil(Math.hypot(w,h))*2,low=new Float32Array(bins).fill(Infinity),high=new Float32Array(bins).fill(-Infinity);
 let first=bins,last=0;
 for(let i=0;i<w*h;i++)if(data[i*4+3]>160){
  const x=i%w-w/2,y=Math.floor(i/w)-h/2;
  const u=Math.floor(x*cs+y*sn+bins/2),v=y*cs-x*sn;
  first=Math.min(first,u);last=Math.max(last,u);
  low[u]=Math.min(low[u],v);high[u]=Math.max(high[u],v)
 }
 const span=last-first+1;
 if(span<Math.max(w,h)*.59||span<33)return;
 const sizes=Array.from({length:9},(_,i)=>{
  const t=(i-4)*Math.PI/8,mid=first+span*(.5+.419*Math.sin(t)),widths=[];
  for(let x=Math.round(mid-.045*span);x<=mid+.045*span;x++){
   if(high[x]-low[x]>span*.036)widths.push(high[x]-low[x])
  }
  if(widths.length<span*.04)return 0;
  return widths.sort((a,b)=>a-b)[widths.length>>1]
 });
 const order=sizes.slice().sort((a,b)=>a-b);
 if(!order[0]||order[4]>span*.54||order[8]>span*.72||order[8]>order[0]*4)return;
 // A raised head hides the section below it. Bound its influence on
 // the width and rely more heavily on the visible shoulders.
 const set=a.stones.length>0,base=order[set?1:4];
 const width=(model.diameter+2*model.thickness)*base/span;
 if(width<1||width>14)return;
 a.width=+clamp(width,1.2,30).toFixed(2);
 const outline=sizes.map((v,i)=>{
  const local=((sizes[i-1]||v)+2*v+(sizes[i+1]||v))/4;
  return +clamp(local/base,.6,set?1.3:2.1).toFixed(2)
 });
 if(Math.max(...outline)-Math.min(...outline)>.14)a.outline=outline
}

function photoPose(design,a,box,aspect){
 if(a.camera&&(a.frame||!a.stones.length))return {az:a.az||0,elev:a.tilt||0,roll:a.bandAngle,camera:a.camera};
 if(!a.stones.length){
  const b=a.ringBounds||box;
  return {az:0,elev:a.tilt||0,roll:a.bandAngle,camera:{
   scale:Math.max(b.w,b.h/aspect)/box.w/(design.cfg.diameter+2*design.cfg.thickness),
   x:(b.x+b.w/2-box.x)/box.w,y:(b.y+b.h/2-box.y)/box.h
  }}
 }
 const seats=window.gemMounts(design.cfg,design.variant);
 const origin=a.origin||a.stones[0],elev=a.tilt||0,roll=a.bandAngle;
 const z=seats[0].z+seats[0].crown,k=2*a.stones[0].ry*(a.stones[0].lift||1)/design.cfg.gems[0].length;
 const vertical=k*z*Math.sin(elev);
 return {az:0,elev,roll,camera:{
  scale:k*(1-z*Math.cos(elev)/90)/(box.w*aspect),
  x:(origin.cx-box.x-vertical*Math.sin(roll)/aspect)/box.w,
  y:(origin.cy-box.y+vertical*Math.cos(roll))/box.h
 }}
}
// A frontal view cannot show a stone beyond the visible shoulder.
// Compare the final fitted mounts against the marked points in mm.
function fitWarning(seats,aligned,a,aspect){
 const tilt=a.tilt||0;
 if(!seats.length)return false;
 const cs=Math.cos(tilt),sn=Math.sin(tilt),origin=seats[0].z+seats[0].crown;
 if(a.frame&&a.camera){
  const targets=projectedMarks(a,aligned,aspect);
  return seats.some((m,i)=>{
   const r=m.z+m.crown,z=r*Math.cos(m.angle-(a.az||0));
   const scale=1/(1-(z*cs-m.centre*sn)/90);
   return Math.hypot(r*Math.sin(m.angle-(a.az||0))*scale-targets[i].u,
    (m.centre*cs+z*sn)*scale-targets[i].v)>.22
  })
 }
 return seats.some(({position:[x,y,z]},i)=>{
  const scale=(90-origin*cs)/(90-z*cs+y*sn),s=aligned[i];
  return Math.hypot(x*scale-(s.along||0),(y*cs+z*sn)*scale-origin*sn-(s.traceY??s.shift??0))>.22
 })
}
// A portrait screenshot can contain labels, buttons and multiple previews.
// Consider only wide, continuous panels separated by whitespace. Keep a
// suggestion only for one unambiguous ring opening, and leave Crop available.
function photoPanel(img,diameter){
 const [iw,ih]=size(img);
 if(ih<iw*1.35)return;
 const src=pixelsFrom(img,full,640),{w,h,luma,chroma}=src;
 const bands=[];
 let start=-1;
 for(let y=0;y<=h;y++){
  let pixels=0;
  for(let x=Math.floor(w*.1);x<w*.9&&y<h;x++){
   const i=x+w*y;
   if(luma[i]<198||chroma[i]>34)pixels++
  }
  if(pixels>w*.18){
   if(start<0)start=y
  }else if(start>=0){
   if(start>w*.05&&h-y>w*.05&&y-start>w*.23&&y-start<w*1.18)bands.push([start,y]);
   start=-1
  }
 }
 if(!bands.length||bands.length>4)return;
 let result;
 for(const [top,bottom] of bands){
  let box={x:.075,y:top/h-.008,w:.85,h:(bottom-top)/h+.016};
  // Inset dark picture cards to exclude the white page gutter.
  const mid=Math.floor((top+bottom)/2)*w;
  if(luma[mid+Math.floor(w*.095)]<120&&luma[mid+Math.floor(w*.905)]<120){
   box={x:.086,y:(top+2)/h,w:.828,h:(bottom-top-4)/h}
  }
  const fine=pixelsFrom(img,box,384),rim=window.referenceRim?.(fine);
  const shape=scene(fine);
  if(!rim&&!shape.tilt&&(!window.BandContour||fine.noise>12))continue;
  if(result)return;
  const match=detect(img,box,diameter);
  if(match.detected&&!match.checkHead&&!match.busy&&(match.rimAlpha||match.camera||shape.tilt))
   result={box,match}
 }
 return result
}

function choosePhoto(host,read,projects=false){
 const field=document.createElement('input');
 field.setAttribute('type','file');field.accept=projects?'image/*,.json':'image/*';field.hidden=true;
 field.oncancel=()=>field.remove();
 field.onchange=()=>{const file=field.files?.[0];field.remove();if(file)read(file)};
 host.append(field);field.click()
}
const validPhoto=file=>file.size<=25*1024*1024&&/^image\/(jpeg|png|heif|heic|webp|avif|bmp)$/i.test(file.type);
function pick({model,commit,reference}){
 const open=async file=>{
  if(window.PhotoOutline?.open&&/\.json$/i.test(file.name))return window.PhotoOutline.open({file,model});
  const modal=document.createElement('dialog');
  modal.className='photoMatch';modal.setAttribute('aria-labelledby','pmTitle');
  modal.innerHTML='<div class="line"><h2 id="pmTitle">Photo match</h2><button id="pmClose" aria-label="Close photo match">×</button></div>'+
   '<p id="pmHint">Reading this photo on your device…</p><div id="pmStage"><canvas id="pmCanvas" hidden aria-label="Ring photo"></canvas><canvas id="pmPreview" hidden tabindex="0" aria-label="Drag to rotate your preview"></canvas></div>'+
   '<p id="pmStatus" role="status"></p><div id="pmOptions"></div>'+
   '<div id="pmFoot" hidden><button id="pmBack" class="secondary"></button><button id="pmNext" class="primary"></button></div>';
  const get=id=>modal.querySelector('#pm'+id);
  if(reference)get('Title').textContent='Photo match · '+reference.code;
  get('Close').onclick=()=>modal.close();
  modal.onclose=()=>modal.remove();
  document.body.append(modal);modal.showModal();
  const retry=message=>{
   get('Hint').textContent=message;
   get('Options').innerHTML='<button id="pmAgain" class="primary">Choose another photo</button>';
   get('Again').onclick=()=>{modal.close();pick({model,commit:reference?.fallback||commit})}
  };
  if(!validPhoto(file)){
   retry('Use a JPEG, PNG or WebP photo under 25 MB.');return
  }
  const img=new Image(),url=URL.createObjectURL(file);
  // A mobile browser may evict a decoded photo while a preview is open.
  // Keep its source valid for rescans, layout changes and facet sampling.
  modal.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});
  try{
   await new Promise((resolve,reject)=>{
    img.onload=resolve;img.onerror=reject;img.src=url
   });
   if(!modal.open)return;
   if(Math.min(...size(img))<40)throw Error();
   review(img,modal,get,model,commit,reference?.code)
  }catch{if(modal.open)retry('Could not open the image. Try a larger JPEG or PNG.')}
 };
 if(reference)return open(reference.file);
 choosePhoto(document.querySelector('dialog[open]')||document.body,open,!!window.PhotoOutline?.open)
}
// Convert a pair of strokes in crop pixels into the same angular samples
// as the editable shank. Use the common span, ignoring pen overshoot.
// The hidden palm fades smoothly back to a level, constant width band.
function traceBand(paths,w,h,diameter,thickness){
 if(paths.length!==2||paths.some(p=>p.length<2))return;
 const delta=paths.map(p=>[p.at(-1)[0]-p[0][0],p.at(-1)[1]-p[0][1]]);
 const [first,last]=delta;
 const direction=first[0]*last[0]+first[1]*last[1]<0?-1:1;
 const dx=first[0]+direction*last[0],dy=first[1]+direction*last[1];
 if(Math.hypot(dx,dy)<Math.max(w,h)*.5)return;
 const angle=Math.atan2(dx<0?-dy:dy,Math.abs(dx)),cs=Math.cos(angle),sn=Math.sin(angle);
 const lines=paths.map(row=>row.map(([x,y])=>[x*cs+y*sn,y*cs-x*sn]).sort((a,b)=>a[0]-b[0]));
 const start=Math.max(...lines.map(row=>row[0][0])),end=Math.min(...lines.map(row=>row.at(-1)[0]));
 const span=end-start;
 if(span<Math.max(w,h)*.23||lines.some(row=>row.at(-1)[0]-row[0][0]>1.4*span))return;
 const sample=(row,u)=>{
  const x=start+span*clamp(u,0,1),i=Math.max(1,row.findIndex(p=>p[0]>=x));
  const [l,y]=row[i-1],[r,z]=row[i];
  return y+(z-y)*(x-l)/Math.max(1e-6,r-l)
 };
 const D=diameter+2*thickness,k=D/span;
 const cross=u=>lines.map(row=>[-2,-1,0,1,2].reduce((s,j)=>s+sample(row,u+j*.012)*(3-Math.abs(j)),0)/9);
 const centre=u=>{const [p,q]=cross(u);return (p+q)*.5};
 const widths=Array.from({length:9},(_,i)=>{
  const [p,q]=cross(.5+.46*Math.sin((i-4)*Math.PI/8));return (q-p)*k
 });
 if(!widths.every(v=>v*widths[0]>0&&Math.abs(v)>=.5&&Math.abs(v)<.78*D))return;
 const base=Math.abs(widths.slice().sort((a,b)=>a-b)[4]);
 if(!Number.isFinite(base)||base<.9||base>30)return;
 const width=Math.max(1.2,base),mid=(start+end)/2,v=centre(.5);
 const outline=widths.map(n=>+clamp(Math.abs(n)/width,.55,2.2).toFixed(3));
 const curve=Array.from({length:128},(_,i)=>{
  const t=(i<64?i:i-128)*Math.PI/64;
  const f=clamp((2.32-Math.abs(t))/.75,0,1);
  const u=.5+.46*Math.sin(clamp(t,-Math.PI/2,Math.PI/2));
  return +clamp((v-centre(u))*k*f*f*(3-2*f),-6,6).toFixed(3)
 });
 return {width:+width.toFixed(2),outline,curve,bandAngle:angle,style:'classic',tilt:0,
  camera:{scale:span/(D*w),x:(mid*cs-v*sn)/w,y:(mid*sn+v*cs)/h}}
}
// A raised, solitary centre can use both crown marks if each picture has
// an independent shank camera. Keep the band, setting and metal unchanged.
// Photo coordinates stay in this dialog. Only the fitted seat enters cfg.
function fitCentre(a,b,aspect1,aspect2,model,changed=new Set(),measured=''){
 const pair=[a,b],aspects=[aspect1,aspect2],D=model.diameter;
 const valid=v=>v?.detected&&v.frame&&v.camera&&v.camera.scale>0&&!v.multiple&&!v.busy&&
  !v.checkHead&&!v.unclear&&!v.manual&&v.stones?.length===1&&v.stones[0].face&&
  v.relativeSize>0&&v.thickness>=.9&&Math.abs(v.tilt)<.79&&Number.isFinite(v.bandAngle);
 if(!pair.every(valid)||a.metal!==b.metal||a.style!==b.style||a.variant!==b.variant||
   Math.abs(a.tilt-b.tilt)<.14||Math.abs(Math.log(a.width/b.width))>.32||
   Math.abs(Math.log(a.thickness/b.thickness))>.47||changed.has('tilt')||changed.has('bandAngle'))return null;
 const [p,q]=pair.map(v=>v.stones[0].face);
 if(p.shape!==q.shape||!['round','oval','pear'].includes(p.shape))return null;
 const axis=p.angle-a.bandAngle-q.angle+b.bandAngle;
 if(p.shape!=='round'&&(Math.abs(Math.sin(axis))>.38||(p.shape==='pear'&&Math.cos(axis)<0)))return null;
 const dims=pair.map(v=>{
  const l=v.relativeSize*(D+2*v.thickness);
  return [l,l/v.stones[0].face.faceRatio]
 });
 if(dims[0].some((v,i)=>!Number.isFinite(v)||!Number.isFinite(dims[1][i])||Math.abs(Math.log(v/dims[1][i]))>.22))return null;
 const round=x=>+x.toFixed(2)||0;
 const weights=pair.map(v=>Math.cos(v.tilt)**2);
 const fuse=i=>round((weights[0]*dims[0][i]+weights[1]*dims[1][i])/(weights[0]+weights[1]));
 const length=measured!==''&&measured!=null?Number(String(measured).replace(/[,٫，．]/g,'.')):fuse(0);
 const width=a.stones[0].knownWidth??(p.shape==='round'?length:fuse(1));
 if(!(length>=1&&length<=18&&width>=Math.max(1,length/4)&&width<=length)||
   p.shape==='round'&&width!==length)return null;
 const views=pair.map(v=>({...v,stones:[{...v.stones[0],knownWidth:width}]}));
 for(const v of views)delete v.jointSeat;
 let d;
 try{d=plan(model,views[0],aspect1,length)}catch{return null}
 const g=d.cfg.gems[0],seat=g.photoSeat?.slice();
 if(!seat)return null;
 const targets=pair.map((v,i)=>projectedMarks(v,v.stones,aspects[i])[0]);
 // Minimise both mark errors on the actual mounting. A local finite
 // difference accounts for changes in support height on curved shanks.
 function residual(x,y){
  g.photoSeat=[x,y];
  const m=window.gemMounts(d.cfg,d.variant)[0],r=m.z+m.crown;
  const errors=[];
  pair.forEach((v,i)=>{
   const alpha=m.angle-(v.az||0),z=r*Math.cos(alpha),co=Math.cos(v.tilt),si=Math.sin(v.tilt);
   const k=1/(1-(z*co-m.centre*si)/90);
   errors.push(k*r*Math.sin(alpha)-targets[i].u,k*(m.centre*co+z*si)-targets[i].v)
  });
  return errors
 }
 let [x,y]=seat;
 for(let pass=0;pass<4;pass++){
  const e=residual(x,y),u=residual(x+.01,y),v=residual(x,y+.01);
  let xx=.001,xy=0,yy=.001,ex=0,ey=0;
  for(let j=0;j<4;j++){
   const dx=(u[j]-e[j])*100,dy=(v[j]-e[j])*100;
   xx+=dx*dx;xy+=dx*dy;yy+=dy*dy;ex+=dx*e[j];ey+=dy*e[j]
  }
  const det=xx*yy-xy*xy;
  x-=(yy*ex-xy*ey)/det;y-=(xx*ey-xy*ex)/det
 }
 if(!Number.isFinite(x+y)||Math.abs(x)>8||Math.abs(y)>Math.min(2,a.width*.65))return null;
 const solved=[round(x),round(y)],r=residual(...solved);
 if(Math.max(Math.hypot(r[0],r[1]),Math.hypot(r[2],r[3]))>.4||
   window.seatConcerns?.(d.cfg,d.variant)?.length)return null;
 for(const view of views)view.jointSeat=solved.slice();
 return {views,length,width}
}

// Use the second view as an independent measurement. A shallow view
// resolves the face width best, a steeper view exposes wall thickness.
// Never average view coordinates or assume that two photos match.
function refineViews(a,b,changed=new Set()){
 if(!b?.detected||b.busy||b.checkHead||a.stones.length!==b.stones.length||
  a.stones.some((s,i)=>{
   const t=b.stones[i];
   // At a steep angle an oval can project to a circle. Allow that
   // ambiguity only when the two observations have similar proportions.
   return s.shape!==t.shape&&(![s,t].every(v=>['oval','round'].includes(v.shape))||
    Math.abs(Math.log((s.faceRatio||1)/(t.faceRatio||1)))>.42)
  })||a.style!==b.style||
  a.relativeSize&&b.relativeSize&&Math.abs(Math.log(a.relativeSize/b.relativeSize))>.32)return null;
 const proposal={},x=Math.abs(a.tilt||0),y=Math.abs(b.tilt||0);
 for(const key of ['width','thickness']){
  const v=a[key],u=b[key],better=key==='width'?x-y:y-x;
  if(!v||!u||changed.has(key)||a.curve||b.checkBand||better<.12||Math.abs(Math.log(u/v))>.38)continue;
  const estimate=+((2*u+v)/3).toFixed(2);
  if(Math.abs(estimate-v)>=.025)proposal[key]=estimate
 }
 return proposal
}
// Compare the edited cutout and the actual camera projection in the same
// crop. Use intersection over union so missing and extra metal both count.
function silhouetteOverlap(photo,render){
 const {width:w,height:h}=render,n=w*h;
 if(!photo||photo.width!==w||photo.height!==h||Math.min(w,h)<64)return;
 const source=photo.getContext('2d').getImageData(0,0,w,h).data;
 const map=render.getContext('2d').getImageData(0,0,w,h),pixels=map.data;
 let both=0,photoOnly=0,modelOnly=0;
 // Ignore translucent fringes and the renderer's soft contact shadow.
 for(let i=0;i<n;i++){
  const j=i*4,inPhoto=source[j+3]>=160,inModel=pixels[j+3]>=160;
  if(!inPhoto&&!inModel){pixels[j+3]=0;continue}
  if(i<w||i>=n-w||i%w===0||i%w===w-1)return; // cut off by the crop
  if(inPhoto&&inModel){both++;pixels[j]=136;pixels[j+1]=131;pixels[j+2]=124}
  else if(inPhoto){photoOnly++;pixels[j]=0;pixels[j+1]=101;pixels[j+2]=115}
  else{modelOnly++;pixels[j]=204;pixels[j+1]=76;pixels[j+2]=15}
  pixels[j+3]=255
 }
 const minArea=Math.max(256,n*.01);
 if(both+photoOnly<minArea||both+modelOnly<minArea||both+photoOnly>n*.8)return;
 const union=both+photoOnly+modelOnly;
 // Only identical binary masks may read 100%, even for a one-pixel miss.
 return {map,score:Math.floor(1000*both/union)/10}
}
// Apply a local displacement to the actual shank, never to the photo.
// For a single edge, split the movement between sweep and breadth so the
// opposite edge stays in place. Keep the bore, wall and base width fixed.
function movePhotoEdge(cfg,v,shift,taper){
 const ratio=cfg.widthCurve||Array(32).fill(1),curve=cfg.nestCurve||Array(128).fill(0);
 const weight=t=>{
  const d=Math.abs(t-v.turn),u=Math.max(0,1-Math.min(d,1-d)/(taper?.08:.105));
  return u*u*(3-2*u)
 };
 shift=clamp(shift,-3,3);
 let widthCurve=cfg.widthCurve;
 if(taper){
  const scale=2*v.half*cfg.width;
  if(Math.abs(scale)<.45)return cfg;
  let delta=shift/scale;
  for(let i=0;i<32;i++){
   const k=weight(i/32);
   if(k>0)delta=clamp(delta,(.5-ratio[i])/k,(1.9-ratio[i])/k)
  }
  shift=delta*scale*.5;
  widthCurve=ratio.map((f,i)=>+clamp(f+delta*weight(i/32),.5,1.9).toFixed(3))
 }
 if(Math.abs(shift)<.003)return cfg;
 const nestCurve=curve.map((y,i)=>+clamp(y+shift*weight(i/128),-6,6).toFixed(3));
 return {...cfg,nestCurve,widthCurve}
}
function refinePhotoEdges(original,start,pose,apply){
 const k=810/Math.max(original.width,original.height);
 const w=Math.max(1,Math.round(original.width*k)),h=Math.max(1,Math.round(original.height*k));
 const project=cfg=>window.BandContour.editEdges(cfg,pose,w,h);
 let points=project(start),draft=start,active,drag,frame=0,taper=false;
 if(!points.length)return;
 const dialog=document.createElement('dialog'),history=[];
 dialog.className='photoEdges';dialog.setAttribute('aria-labelledby','peTitle');
 dialog.innerHTML='<div class="line"><h2 id="peTitle">Refine edges</h2><button id="peUndo" disabled>Undo</button></div>'+
  '<div class="switch" role="group" aria-label="Shape the band"><button id="peBend">Bend band</button><button id="peTaper">One edge</button></div>'+
  '<p id="peHelp"></p>'+
  '<canvas id="pePhoto" tabindex="0" aria-label="Drag the green outline or use left and right to choose a point, up and down to move it." aria-describedby="peHelp"></canvas>'+
  '<div class="peActions"><button id="peCancel" class="secondary">Cancel</button><button id="peApply" class="primary" disabled>Keep changes</button></div>';
 const el=id=>dialog.querySelector('#pe'+id);
 const pad=el('Photo'),ctx=pad.getContext('2d');
 pad.width=w;pad.height=h;
 const size=()=>w/pad.getBoundingClientRect().width;
 function draw(){
  const s=size();
  if(!Number.isFinite(s))return;
  ctx.clearRect(0,0,w,h);ctx.drawImage(original,0,0,w,h);
  for(const [c,r] of [['#ffffffd9',1.65],['#005a4f',.86]]){
   ctx.fillStyle=c;ctx.beginPath();
   const d=Math.max(.7,s*r);
   for(const p of points)ctx.rect(p.x-d,p.y-d,d*2,d*2);
   ctx.fill()
  }
  if(active){
   const {x,y}=active;
   ctx.strokeStyle='#fff';ctx.lineWidth=2*s;
   // A second view above the fingertip reveals the actual photo edge.
   if(drag&&w>180*s&&h>102*s){
    const r=Math.min(44*s,h*.2),u=x<w/2?w-r-10*s:r+10*s,z=r+10*s;
    ctx.save();ctx.beginPath();ctx.arc(u,z,r,0,Math.PI*2);ctx.clip();
    ctx.drawImage(pad,x-r*.6,y-r*.6,r*1.2,r*1.2,u-r,z-r,2*r,2*r);
    ctx.restore();ctx.stroke()
   }
   ctx.beginPath();ctx.arc(x,y,s*4,0,Math.PI*2);
   ctx.fillStyle='#133b32';ctx.fill();ctx.stroke()
  }
 }
 function render(){
  frame=0;points=project(draft);
  if(active)active=nearest(active.x,active.y);
  draw();el('Undo').disabled=!history.length;
  el('Apply').disabled=draft===start||!!drag
 }
 function refresh(){
  if(!frame)frame=requestAnimationFrame(render)
 }
 function select(one){
  if(drag)return;
  taper=one;active=null;
  el('Bend').ariaPressed=String(!one);el('Taper').ariaPressed=String(one);
  el('Help').textContent=one?'Drag a green edge to change the width at that spot.':'Drag the green outline to bend both edges together.';
  draw()
 }
 function nearest(x,y){
  let best,dist=Infinity;
  for(const p of points){
   if(taper&&Math.abs(2*p.half*draft.width)<.45)continue;
   const d=(x-p.x)**2+(y-p.y)**2;
   if(d<dist){dist=d;best=p}
  }
  return best
 }
 function save(cfg){
  if(draft!==cfg){history.push(cfg);if(history.length>40)history.shift()}
 }
 function move(base,p,amount){
  draft=movePhotoEdge(base,p,amount,taper);
  active=draft===base?p:{...p,x:p.x+p.bx*amount,y:p.y+p.by*amount};
  refresh()
 }
 function trace(e){
  const {p,x,y,base}=drag;
  const dx=(e.clientX-x)*size(),dy=(e.clientY-y)*size();
  const d=(dx*p.bx+dy*p.by)/(p.bx*p.bx+p.by*p.by);
  move(base,p,clamp(d,-3,3))
 }
 pad.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  const rect=pad.getBoundingClientRect(),s=size(),x=(e.clientX-rect.left)*s,y=(e.clientY-rect.top)*s;
  const p=nearest(x,y);
  if(!p||Math.hypot(p.x-x,p.y-y)>28*s)return;
  active=p;drag={id:e.pointerId,p,x:e.clientX,y:e.clientY,base:draft};
  pad.setPointerCapture(e.pointerId);draw()
 };
 pad.onpointermove=e=>{if(drag?.id===e.pointerId)trace(e)};
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
  if(drag?.id!==e.pointerId)return;
  if(e.type==='pointerup'){trace(e);save(drag.base)}
  else draft=drag.base;
  drag=null;refresh()
 };
 pad.onkeydown=e=>{
  if(drag||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  const p=active||nearest(w*.5,0);
  if(!p)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   const dir=e.key==='ArrowLeft'?-1:1;
   active=nearest(p.x+dir*size()*9,p.y);draw();return
  }
  const prior=draft;
  move(draft,p,e.key==='ArrowUp'?.12:-.12);save(prior)
 };
 el('Undo').onclick=()=>{if(!drag&&history.length){draft=history.pop();active=null;refresh()}};
 el('Cancel').onclick=()=>dialog.close();
 el('Apply').onclick=()=>{
  if(drag||draft===start)return;
  dialog.close();apply(draft)
 };
 el('Bend').onclick=()=>select(false);el('Taper').onclick=()=>select(true);
 dialog.onkeydown=e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
   e.preventDefault();e.stopPropagation();if(!e.shiftKey)el('Undo').click()
  }
 };
 document.body.append(dialog);dialog.showModal();
 const observer=new ResizeObserver(draw);observer.observe(pad);
 dialog.onclose=()=>{cancelAnimationFrame(frame);observer.disconnect();dialog.remove()};
 select(false)
}

function review(img,modal,$,model,commit,code){
 const suffix=code?' · '+code:'';
 model={...model};
 let lines=[],other,alternate=false;
 const second=()=>step===2&&alternate&&(alternate===2?other?.extra:other);
 const [iw,ih]=size(img),t=$('Canvas'),p=t.getContext('2d'),options=$('Options');
 const caption=$('Hint'),status=$('Status'),next=$('Next'),back=$('Back');
 let starter,lastFit,step=0,crop,view=full,a,selected=0,orbit,design,measured='',busy=false;
 let original,isolated,layer,strokes=[],tool='move',useCutout=false,drag,unitLength;
 let mode,rendered,overlap,differences=false,revision=0,photoFacets=false,removed;
 const changed=new Set();
 // The independent outline editor uses the same in-memory original and
 // crop. Keep this dialog beneath it so the browser retains the image.
 function onDesign(cfg,variant,reference,angle){
  modal.close();commit(cfg,variant,reference,angle)
 }
 function editOutline(parent){
  if(!window.PhotoOutline?.open||!parent)return;
  const b=document.createElement('button');
  b.className='link';b.id='pmOutline';b.type='button';b.textContent='Relief editor';b.title='Trace the silhouette as a raised surface';
  b.onclick=()=>{if(!busy)window.PhotoOutline.open({image:img,box:{...(crop||full)},model:{...model},onDesign})};
  parent.append(b)
 }
 // Hold the band fixed while moving or replacing its central stone.
 function holdOrigin(){
  const s=a.stones[0];
  if(s&&!a.origin)a.origin={cx:s.cx,cy:s.cy}
 }
 modal.addEventListener('close',()=>orbit?.dispose());
 const say=message=>status.textContent=message;
 const pair=(left,right)=>'<div class="pmPair">'+left+right+'</div>';
 const menu=(id,label,opts)=>'<label>'+label+'<select id="pm'+id+'">'+Object.entries(opts).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')+'</select></label>';
 const number=(id,label,min,max)=>'<label>'+label+'<input type="text" inputmode="decimal" autocomplete="off" id="pm'+id+'" min="'+min+'" max="'+max+'" step=".01"></label>';
 const slider=(id,label,min,max,value)=>'<label class="pmSlider">'+label+'<input type="range" min="'+min+'" max="'+max+'" step="1" id="pm'+id+'" value="'+value+'"></label>';
 const button=(id,label,active)=>'<button id="pm'+id+'" type="button" aria-pressed="'+!!active+'">'+label+'</button>';
 const group=buttons=>'<div class="pmChoice">'+buttons+'</div>';
 const names=Object.fromEntries(window.ringCuts.map(id=>[id,window.cutName(id)]));
 const degrees=angle=>Math.round(Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI);
 const {blank}=window.RingReference;
 const editing=()=>tool==='erase'||tool==='restore';
 const source=()=>useCutout?layer:original;
 function zoom(box){
  view=box;
  const w=iw*box.w,h=ih*box.h,k=Math.min(1,1120/Math.max(w,h));
  t.width=Math.max(1,Math.round(w*k));t.height=Math.max(1,Math.round(h*k));
  t.hidden=false;
  original=blank(t.width,t.height);
  const ctx=original.getContext('2d');
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(img,iw*box.x,ih*box.y,w,h,0,0,t.width,t.height)
 }
 function paint(box){
  const {width:w,height:h}=t;
  if(step===2&&mode==='overlay'&&differences&&overlap){p.putImageData(overlap.map,0,0);return}
  p.clearRect(0,0,w,h);p.drawImage(step===2?(second()?second().canvas:mode==='photo'?layer:original):step?source():original,0,0);
  if(step===2){
   if(mode==='overlay'&&rendered){
    p.globalAlpha=+$('Blend').value/100;p.drawImage(rendered,0,0);p.globalAlpha=1
   }
   return
  }
  const dx=w/view.w,dy=h/view.h,unit=Math.max(1,w/300,h/300);
  const X=x=>(x-view.x)*dx,Y=y=>(y-view.y)*dy;
  const circle=(x,y,r,color)=>{p.beginPath();p.arc(x,y,r*unit,0,Math.PI*2);p.fillStyle=color;p.fill()};
  if(step===1&&tool==='trace'){
   const traces=drag?.path?[...lines,drag.path]:lines;
   traces.forEach((row,j)=>{
    p.beginPath();for(const [x,y] of row)p.lineTo(x,y);
    p.lineJoin=p.lineCap='round';p.strokeStyle='white';p.lineWidth=3.6*unit;p.stroke();
    p.strokeStyle=j?'#97480f':'#116960';p.lineWidth=1.9*unit;p.stroke();
    circle(...row[0],3,p.strokeStyle)
   });return
  }
  if(step===1&&!editing()){
   if(tool==='band'){
    const root=a.origin||a.stones[0],x=X(root.cx),y=Y(root.cy);
    p.save();p.translate(x,y);p.rotate(a.bandAngle);p.beginPath();p.moveTo(-w-h,0);p.lineTo(w+h,0);
    p.strokeStyle='white';p.lineWidth=3*unit;p.stroke();
    p.strokeStyle='#744628';p.lineWidth=1.8*unit;p.setLineDash([6*unit,3*unit]);p.stroke();p.restore();
    circle(x,y,8,'#fff');circle(x,y,6,'#744628');circle(x,y,2,'#fff')
   }
   a.stones.forEach((s,j)=>{
    const x=X(s.cx),y=Y(s.cy),rx=s.rx*dx,ry=s.ry*dy;
    const ink=j===selected?'#97480f':'#116960';
    p.save();p.translate(x,y);p.rotate(s.angle);p.beginPath();
    for(let k=0;k<=96;k++){
     const [sx,sy]=window.stoneOutline(s,Math.PI*k/48);
     p.lineTo(sx*rx,-sy*ry)
    }
    p.closePath();p.lineWidth=unit*3.3;p.strokeStyle='#fff';p.stroke();
    p.lineWidth=unit*1.8;p.strokeStyle=ink;p.stroke();p.restore();
    const cy=clamp(y-Math.hypot(ry*Math.cos(s.angle),rx*Math.sin(s.angle))-7*unit,10*unit,h-10*unit);
    circle(x,cy,9,ink);p.fillStyle='#fff';p.font='bold '+11*unit+'px sans-serif';
    p.textAlign='center';p.textBaseline='middle';p.fillText(j?String(j+1):'C',x,cy)
   })
  }
  const b=box||(!step&&crop);
  if(b){
   const x=X(b.x),y=Y(b.y),bw=b.w*dx,bh=b.h*dy;
   p.fillStyle='#19120a8f';p.beginPath();p.rect(0,0,w,h);p.rect(x,y,bw,bh);p.fill('evenodd');
   p.strokeStyle='white';p.lineWidth=unit*1.4;p.strokeRect(x,y,bw,bh);
   for(const l of [x,x+bw])for(const m of [y,y+bh])circle(l,m,4,'#fff')
  }
 }
 function resetUI(){
  $('Foot').querySelector('#pmApplyView')?.remove();
  next.hidden=false;
  revision++;rendered=null;overlap=null;differences=false;drag=null;options.oninput=null;next.disabled=false;
  if(step!==2)alternate=false;
  const base=second()?second().canvas:original;
  if(base&&(t.width!==base.width||t.height!==base.height)){t.width=base.width;t.height=base.height}
  $('Stage').classList.toggle('pmCompare',step===2);
  $('Stage').classList.remove('pmTogether');
  $('Stage').querySelector('.pmSource')?.remove();
  $('Preview').hidden=step!==2;
  $('Title').textContent=['Choose one ring',editing()?'Clean up the cutout':'Place details',code?'3D approximation':'Your 3D ring'][step]+suffix;
  next.textContent=['Match ring','See ring','Use this ring'][step];
  back.textContent=['Replace','Crop','Crop'][step];
  options.textContent='';say('');modal.scrollTop=0
 }
 function focus(){
  const previous=step&&!a.manual?{step,a,crop,view}:null;
  step=0;resetUI();zoom(full);
  caption.textContent='Drag a box around one complete ring. Include both edges of the band.';
  options.innerHTML='<div class="line"><button id="pmFull" class="link">Reset selection</button>'+
   '<button id="pmManual" class="link">Trace band by hand</button>'+
   (previous?'<button id="pmCancelCrop" class="link">Cancel crop</button>':'')+'</div>';
  editOutline($('Manual').parentElement);
  $('Manual').onclick=()=>{
   if(busy)return;
   changed.clear();selected=0;measured='';other=null;
   a={manual:true,detected:true,bandAngle:0,tilt:0,stones:[],metal:model.metal,
    thickness:model.thickness,profile:model.profile,width:model.width,finish:model.finish,style:'classic'};
   preparePhoto();trace()
  };
  if(previous)$('CancelCrop').onclick=()=>{
   if(busy)return;
   crop=previous.crop;a=previous.a;zoom(previous.view);
   if(previous.step===2)preview(mode);else stones()
  };
  $('Full').onclick=()=>{if(busy)return;crop=null;paint();say('Drag around one ring to focus on it.')};
  say('Your photo stays on this device.');
  paint()
 }
 // Record brush paths instead of a full bitmap per stroke. Restoring
 // always uses the original crop, including transparent PNG pixels.
 function brush(stroke,i){
  const ctx=layer.getContext('2d'),[x,y]=stroke.points[i],[u,v]=stroke.points[i-1]||[x,y];
  const angle=Math.atan2(y-v,x-u)+Math.PI/2,r=stroke.width/2;
  ctx.save();ctx.beginPath();
  ctx.arc(u,v,r,angle,angle+Math.PI);ctx.arc(x,y,r,angle+Math.PI,angle+2*Math.PI);
  ctx.closePath();ctx.clip();ctx.clearRect(0,0,layer.width,layer.height);
  if(stroke.restore)ctx.drawImage(original,0,0);
  ctx.restore()
 }
 function rebuild(){
  layer=blank(t.width,t.height);layer.getContext('2d').drawImage(isolated,0,0);
  for(const stroke of strokes)stroke.points.forEach((_,i)=>brush(stroke,i));
  paint()
 }
 function trace(){
  step=1;tool='trace';lines=[];resetUI();t.hidden=false;useCutout=false;
  back.textContent='Cancel';
  $('Title').textContent='Trace the front of the band'+suffix;
  caption.textContent='Use a straight-on photo. Draw along the top edge from one shoulder to the other.';
  options.innerHTML='<p class="pmNote">Follow the metal under any stones. Use the full width of the ring. You can mark the stones afterwards.</p>'+
   '<button class="link" id="pmReset">Start again</button>';
  next.disabled=true;next.textContent='Use outline';

  $('Reset').onclick=trace;
  paint()
 }
 function traceDone(){
  const result=traceBand(lines,t.width,t.height,model.diameter,a.thickness||model.thickness);
  if(!result){say('Trace both edges over the same span without crossing.');return}
  Object.assign(a,result,{manual:false,checkBand:false});delete a.scaleBase;delete a.frame;delete a.az;delete a.widthCurve;delete a.wall;delete a.jointSeat;
  for(const key of ['style','bandAngle','width','tilt'])changed.add(key);
  unitLength=result.camera.scale*(model.diameter+2*(a.thickness||model.thickness))*iw*view.w;
  for(const s of a.stones){delete s.face;delete s.lift}
  a.origin={cx:view.x+result.camera.x*view.w,cy:view.y+result.camera.y*view.h};
  tool='move';other=null;preview('overlay');say('Your trace sets the visible band. Check the width and add any stones using Adjust on photo.')
 }
 function mark(){
  $('Title').textContent=(editing()?'Clean up the cutout':'Place details')+suffix;
  const stones=a.stones,s=stones[selected];
  const clean=editing(),band=tool==='band';
  caption.textContent=clean?'Brush away the background or restore the original pixels. Your 3D design stays unchanged.':
   band?'Tap the middle of the band, then line up the dashed guide along it.':
   tool==='add'?'Tap a missing stone or draw a tight box around it.':
   s?'Drag each outline into place. Draw a box around a missed stone. C marks the centre stone.':
   'Draw around a gemstone to add it, or continue for a plain band.';
  options.innerHTML=group(button('Original','Original',!useCutout)+button('Cutout','Cutout',useCutout&&!clean)+button('Clean','Clean up',clean));
  const switchTo=(cut,action)=>{tool=action;useCutout=cut;say('');mark()};
  $('Original').onclick=()=>switchTo(false,'move');
  $('Cutout').onclick=()=>switchTo(true,'move');
  $('Clean').onclick=()=>switchTo(true,'erase');
  paint();
  if(clean){
   options.insertAdjacentHTML('beforeend',group(button('Erase','Erase',tool==='erase')+button('Restore','Restore',tool==='restore')+
    '<button id="pmUndo">Undo</button>')+slider('Brush','Brush size',3,54,20)+
    '<div class="line"><button class="link" id="pmClear">Reset cutout</button><button class="secondary" id="pmDone">Done</button></div>');
   $('Erase').onclick=()=>{tool='erase';$('Erase').ariaPressed='true';$('Restore').ariaPressed='false'};
   $('Restore').onclick=()=>{tool='restore';$('Erase').ariaPressed='false';$('Restore').ariaPressed='true'};
   $('Undo').disabled=!strokes.length;
   $('Undo').onclick=()=>{strokes.pop();rebuild();$('Undo').disabled=!strokes.length};
   $('Clear').onclick=()=>{strokes=[];rebuild();$('Undo').disabled=true};
   $('Done').onclick=()=>preview('photo');
   return
  }
  options.insertAdjacentHTML('beforeend','<div class="line"><b>'+stones.length+' stone'+(stones.length===1?'':'s')+'</b>'+
   (stones.length<7?'<button id="pmAdd" class="link">'+(tool==='add'?'Cancel add':'+ Stone')+'</button>':'')+
   (s?'<button id="pmBand" class="link">'+(band?'Back to stones':'Align band')+'</button>':'<span>Band only</span>')+'</div>');
  editOutline(options.querySelector('.line'));
  if($('Add'))$('Add').onclick=()=>switchTo(useCutout,tool==='add'?'move':'add');
  if(s)$('Band').onclick=()=>switchTo(useCutout,band?'move':'band');
  if(!s||tool==='add')return;
  if(band){
   options.insertAdjacentHTML('beforeend',slider('Axis','Direction',-180,180,degrees(a.bandAngle))+
    '<button class="link" id="pmRecenter">Align to centre stone</button>');
   $('Recenter').onclick=()=>{delete a.origin;delete a.frame;delete a.az;paint()};
   $('Axis').oninput=e=>{a.bandAngle=+e.target.value*Math.PI/180;changed.add('bandAngle');paint()};return
  }
  options.insertAdjacentHTML('beforeend',pair(menu('Seat','Edit',stones.map((_,j)=>j?'Stone '+(j+1):'Centre')),menu('Shape','Shape',names))+
   '<details><summary>Size, angle and colour</summary>'+
   slider('Scale','Size',35,195,100)+slider('Ratio','Width',25,100,Math.round(100/s.faceRatio))+
   slider('Angle','Turn',-180,180,degrees(s.angle))+
   pair('<label>Colour<input id="pmColour" type="color"></label>',menu('Surface','Surface',{cut:'Faceted',dome:'Domed'}))+
   '</details><div class="line">'+(selected?'<button id="pmCentre" class="link">Make centre</button>':'')+
   '<button class="link" id="pmDrop">Remove selected</button></div>');
  $('Seat').value=String(selected);
  $('Seat').onchange=e=>{selected=+e.target.value;mark()};
  $('Drop').onclick=()=>{if(!selected)holdOrigin();stones.splice(selected,1);if(!selected)measured='';if(!stones.length)delete a.origin;selected=0;removed=null;mark()};
  if(selected)$('Centre').onclick=()=>{holdOrigin();stones.unshift(stones.splice(selected,1)[0]);selected=0;measured='';mark()};
  $('Surface').selectedIndex=s.dome?1:0;
  $('Surface').onchange=e=>s.dome=e.target.selectedIndex===1;
  $('Shape').value=s.face?.shape||s.shape;
  $('Shape').onchange=e=>{
   s.shape=e.target.value;delete s.edge;delete s.face;delete s.lift;delete s.knownWidth;
   if(s.shape==='round'){s.rx=s.ry*ih/iw;s.faceRatio=1}
   else if(s.faceRatio===1&&!['triangle','trillion','princess','heart','hexagon','octagon','pentagon'].includes(s.shape)){
    s.faceRatio=1.3;s.rx=s.ry*ih/(1.3*iw)
   }
   if(s.shape==='cabochon'){s.dome=true;$('Surface').value='dome'}
   $('Ratio').value=String(Math.round(100/s.faceRatio));paint()
  };
  $('Colour').value=s.color;$('Colour').oninput=e=>{s.color=e.target.value;s.tinted=true};
  $('Angle').oninput=e=>{if(s.face)s.shape=s.face.shape;delete s.face;delete s.lift;delete s.knownWidth;s.angle=+e.target.value*Math.PI/180;paint()};
  const {ry}=s;
  $('Scale').oninput=e=>{
   s.ry=ry*+e.target.value/100;s.rx=s.ry*ih/(s.faceRatio*iw);if(!selected)measured='';paint()
  };
  $('Ratio').oninput=e=>{
   delete s.face;delete s.lift;delete s.knownWidth;s.faceRatio=100/+e.target.value;s.rx=s.ry*ih/(s.faceRatio*iw);
   if(s.shape==='round'&&s.faceRatio>1)$('Shape').value=s.shape='oval';
   paint()
  }
 }
 // Trim empty margins for the comparison only. The full crop and its
 // scale stay intact for measuring, painting and registering the overlay.
 function comparison(photo=false){
  const {width:w,height:h}=layer;
  const pixels=layer.getContext('2d').getImageData(0,0,w,h).data;
  let l=w,t=h,r=-1,b=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(pixels[4*(y*w+x)+3]<96)continue;
   if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y
  }
  if(r<l)return photo?original:layer;
  const sw=r-l+1,sh=b-t+1,scale=Math.min(1,760/Math.max(sw,sh));
  const framed=blank(sw*1.1*scale,sh*1.1*scale);
  const ctx=framed.getContext('2d');
  ctx.imageSmoothingQuality='high';
  if(photo)ctx.drawImage(original,l-sw*.05,t-sh*.05,sw*1.1,sh*1.1,0,0,framed.width,framed.height);
  else ctx.drawImage(layer,l,t,sw,sh,sw*.05*scale,sh*.05*scale,sw*scale,sh*scale);
  return framed
 }
 function preparePhoto(){
   removed=null;
   zoom(crop||full);strokes=[];photoFacets=false;
   isolated=cutout(img,view,original,a);useCutout=true;rebuild();
   if(!a.camera&&!a.tilt&&crop)frontBand(layer,a,{...model,thickness:a.thickness||1.6});
   // Preserve absolute scale if the user changes which stone is central.
   const main=a.stones[0];
   unitLength=main&&!a.busy&&a.relativeSize?2*main.ry*ih*(main.lift||1)/a.relativeSize:
    Math.max(iw*view.w,ih*view.h);
   if(!a.origin&&a.busy&&main&&a.stones.length>1){
    const cx=view.x+view.w/2,cy=view.y+view.h/2;
    if(dist(main,{cx,cy},iw,ih)<unitLength*.24)a.origin={cx,cy}
   }
 }
 function stones(action='move'){
  if(action!=='erase'&&action!=='restore'){delete a.jointSeat;other=null}
  if(!editing()&&action!=='erase')useCutout=false;
  step=1;tool=action;resetUI();t.hidden=false;mark()
 }
 function length(){
  const s=a.stones[0];if(!s)return 0;
  return +clamp((model.diameter+2*(a.thickness||model.thickness))*2*s.ry*ih*(s.lift||1)/unitLength,1,18).toFixed(2)
 }
 // Sample only the marked face, in its own upright frame. These pixels
 // live in the preview copy. The editable model and links contain none.
 function sample(s){
  const width=clamp(Math.round(160/s.faceRatio),32,160),height=160;
  const ctx=blank(width,height).getContext('2d');
  ctx.translate(width/2,height/2);
  ctx.scale(width/(s.rx*iw*1.98),height/(s.ry*ih*1.98));
  ctx.rotate(-s.angle);ctx.drawImage(img,-s.cx*iw,-s.cy*ih);
  return ctx.getImageData(0,0,width,height)
 }
 function preview(initial='3d'){
  step=2;
  if(other&&a.stones.length!==other.a.stones.length){other=null;alternate=false}
  resetUI();
  const liveAngle=second()?second().a:a;
  const main=a.stones[0],settings=window.RingSettings.items,cut=main?.face?.shape||main?.shape;
  const metals={silver:'Silver',yellow:'Yellow gold',rose:'Rose gold',white:'White gold',red:'Red gold'};
  const textures=new Map();
  const sourceButton=document.createElement('button');
  sourceButton.className='pmSource';sourceButton.type='button';
  sourceButton.setAttribute('aria-label','Inspect original photo');
  sourceButton.append(second()?second().canvas:!main&&a.camera&&a.curve?comparison(true):original,document.createTextNode(second()?'Angle '+(alternate+1):'Original'));
  $('Stage').prepend(sourceButton);
  a.stones.forEach((s,i)=>s.sourceIndex=i);
  options.innerHTML=group(button('Orbit','3D ring')+button('Overlay','Overlay')+button('Photo','Cutout')+button('Original','Original'))+
   '<button type="button" id="pmRefine" hidden>Refine edges</button>'+
   '<div id="pmMix" hidden>'+
    '<div id="pmOverlap" hidden><span>2D overlap <output id="pmScore"></output></span>'+button('Diff','Differences')+'</div>'+
    '<div id="pmLegend" hidden><span>Both</span><span>Photo only</span><span>Model only</span></div>'+
    slider('Blend','3D opacity',0,100,56)+'</div>'+
   '<section id="pmViews" aria-label="Multi-angle fit">'+
    '<div id="pmViewTabs" hidden>'+button('FirstView','Angle 1')+button('SecondView','Angle 2')+button('ThirdView','Angle 3')+'<button id="pmRemoveView" type="button" aria-label="Remove second photo">Remove</button></div>'+
    '<div id="pmPairSetup"><button id="pmAnglePhoto" type="button"></button>'+
     '<select id="pmTurn" aria-label="Camera position relative to angle 1" '+(main?'hidden':'')+'>'+
     '<option value="0">Same side</option><option value="45">45° right</option><option value="-45">45° left</option><option value="90">Right side</option><option value="-90">Left side</option><option value="180">Opposite side</option></select></div>'+
    '<p id="pmAngleTip" role="status"></p>'+
    '<button class="primary" id="pmApplyView" hidden>Apply 3D fit</button>'+
    '<button class="secondary" id="pmUndoFit" hidden>Undo fit</button></section>'+
   '<div id="pmStarter" hidden><span></span><button id="pmUseStarter" type="button">Use original</button></div>'+
   '<button id="pmTouch" class="link" hidden>Clean up background</button>'+
   '<div class="pmFix"><span>'+(main?a.stones.length+' stone'+(a.stones.length===1?'':'s')+' · '+(names[cut]||'Custom')+' centre':a.curve?'Custom curve':(window.RingReference.styles[a.style]||'Plain')+' band')+'</span><button id="pmStones" class="link">Adjust on photo</button></div>'+
   pair(menu('Metal','Metal',metals),menu('Style','Band shape',a.curve?{custom:'Custom curve',...window.RingReference.styles}:window.RingReference.styles))+
   '<div class="pmMetrics">'+number('Diameter','Inside Ø (mm)',10,35)+number('Width','Width (mm)',1.2,30)+number('Thickness','Thickness (mm)',.9,8)+'</div>'+
   '<div class="pmAngles">'+(!main&&window.RingDrawing?'<button id="pmCurve" class="link">Edit curve</button>':'')+'<button id="pmTrace" class="link">Trace band</button></div>'+
   '<details><summary>Surface and angle</summary>'+
    pair(menu('Profile','Profile',{round:'Round',flat:'Flat',knife:'Knife edge'}),menu('Finish','Finish',{polished:'Polished',brushed:'Brushed',satin:'Satin',hammered:'Hammered'}))+
    slider('Axis','Direction',-180,180,degrees(liveAngle.bandAngle))+
    slider('Tilt','Tilt',main?-45:-90,main?45:90,degrees(liveAngle.tilt||0))+'</details>'+
   '<details id="pmGems"><summary>'+(main?'Stones and settings ('+a.stones.length+')':'Add stones')+'</summary>'+
    (main?menu('Setting','Setting',Object.fromEntries(settings.map(x=>[x.id,x.name])))+
      pair(number('Length',cut==='round'?'Stone diameter (mm)':'Centre length (mm)',1,18),
       cut==='round'?'':number('StoneWidth','Centre width (mm)',1,18))+
      '<label class="pmTick"><input type="checkbox" id="pmFacets">Preview original facets</label>':'')+
    '<div class="line"><button id="pmDetail" class="link">'+(main?'Band only':removed?'Restore stones':'Match from photo')+'</button></div></details>'+
   '<p class="pmNote">Confirm the inside diameter for scale. Check hidden details with your jeweller. Photos stay on this device.</p>';
  // The workshop may have the editable original. Offer it separately
  // from the estimate. A similar photo is not evidence of finger size.
  if(starter&&!main&&!other&&!removed&&!changed.size){
   const {model:originalModel,pose,title}=starter;
   const c=originalModel.c;
   $('Starter').hidden=false;
   $('Starter').querySelector('span').textContent='Similar to '+title+' · Ø '+c.diameter+' mm · '+c.width+' × '+c.thickness+' mm';
   $('UseStarter').setAttribute('aria-label','Use original '+title+' with its saved dimensions');
   $('UseStarter').onclick=()=>{
    const cfg={...c,gems:[{name:'Diamond',shape:'round',width:3,length:3,color:'#e8eef4'}]};
    modal.close();commit(cfg,originalModel.variant,comparison(),pose)
   }
  }
  editOutline($('Trace').parentElement);
  const refine=$('Refine');
  refine.onclick=()=>{
   if(next.disabled||!design||other||$('AnglePhoto').disabled)return;
   refinePhotoEdges(original,design.cfg,photoPose(design,a,view,iw/ih),cfg=>{
    a.curve=cfg.nestCurve;a.widthCurve=cfg.widthCurve;
    delete a.scaleBase;changed.add('style');
    preview('overlay')
   })
  };
  $('Trace').onclick=trace;
  if($('Curve'))$('Curve').onclick=()=>{
   if(next.disabled||!design||second())return;
   window.RingDrawing.open({model:design.cfg,head:design.variant,commit:cfg=>{
    a.style=cfg.style;a.width=cfg.width;a.curve=cfg.nestCurve;a.outline=cfg.outline;
    delete a.scaleBase;a.widthCurve=cfg.widthCurve;
    changed.add('style');changed.add('width');
    other=null;preview('3d')
   }})
  };
  $('Diameter').value=model.diameter;$('Diameter').required=true;
  $('Diameter').setAttribute('aria-label','Inside diameter in millimetres');
  const turn=$('Turn');
  const third=!!(other?.applied&&other.kind==='band'&&!other.extra&&!other.edited);
  turn.value=String(third?(other.turn===90?-90:90):other?.turn||0);
  const photoAction=third?'+ Add third angle':other?'Replace angle':'+ Add another angle';
  const tip=$('AngleTip');
  const guide=()=>main?'Optional · Add a higher view with the stone facing you.':
   +turn.value?'Move the camera around the ring as selected. Keep the opening visible.':
    'Optional · A higher view from the same side can help with hidden edges.';
  const refreshAngle=()=>{
   $('AnglePhoto').textContent=photoAction;
   $('ThirdView').hidden=!other?.extra;
   $('PairSetup').hidden=!!other?.extra||!!(other?.applied&&(!third||other.edited));
   $('RemoveView').setAttribute('aria-label',other?.extra?'Remove third photo':'Remove second photo');
   next.hidden=!!other?.pending;
   back.textContent=other?.pending?'Cancel fit':'Crop';
   if(other?.pending)$('Foot').append($('ApplyView'));
   $('ViewTabs').hidden=!other;
   $('Trace').hidden=!!second();
   if($('Curve'))$('Curve').hidden=!!second();
   $('Stones').hidden=!!second();
   $('FirstView').ariaPressed=String(!alternate);
   $('SecondView').ariaPressed=String(alternate===1);
   $('ThirdView').ariaPressed=String(alternate===2);
   $('ApplyView').hidden=true;
   $('UndoFit').hidden=!other?.undo;
   turn.disabled=!!other&&!third;
   if(!other){tip.textContent=guide();return}
   if(other.applied){
    tip.textContent=other.kind==='stone'?'Centre fitted from both photos. Check its position in each overlay.':
     other.extra?'All three views use one 3D band. Check each overlay.':third?
     'Both views fitted. For a third shot, move around the ring from angle 1.':'Check the fit from both angles.';
    if(other.kind==='band'&&[a,other.a,other.extra?.a].some(v=>v?.checkHead))
     tip.textContent+=' Check for a missed stone before using this band.';
    return
   }
   if(other.pending){
    const fit=other.pending;
    $('ApplyView').hidden=false;
    $('ApplyView').textContent=fit.kind==='stone'?'Apply centre fit':'Apply 3D fit';
    tip.textContent=fit.kind==='stone'?'Suggested centre '+fit.length+' × '+fit.width+' mm. Check the setting in both photos.':
     (other.extra?'Showing the two-photo model. Fit all three views to refine the shoulders.':
      'Showing the first model. Apply the fit to refine the curves'+(changed.has('thickness')?' with your wall thickness.':' and wall thickness.'));
    if(fit.views.some(v=>v.checkHead))tip.textContent+=' Check for a missed stone. This fit assumes a plain band.';
    return
   }
   if(other.edited){tip.textContent='Comparing your edits. Replace the second photo to fit again.';return}
   const proposal=refineViews(a,other.a,changed);
   const labels=Object.entries(proposal||{}).map(([key,v])=>key+' '+v+' mm');
   tip.textContent=labels.length?'Measurement suggestions · '+labels.join(' · '):
    'Comparison only. These views do not give enough detail for a shared 3D fit.';
   $('ApplyView').hidden=!labels.length;
   $('ApplyView').textContent='Use suggested measurements'
  };
  turn.oninput=e=>{e.stopPropagation();tip.classList.remove('pmCaution');tip.textContent=third?'Choose the camera position relative to your first shot. Keep the whole ring in frame.':guide()};
  $('FirstView').onclick=()=>{alternate=false;preview('overlay')};
  $('SecondView').onclick=()=>{alternate=1;preview('overlay')};
  $('ThirdView').onclick=()=>{alternate=2;preview('overlay')};
  $('RemoveView').onclick=()=>{
   if(other.undo){a=other.undo.first;measured=other.undo.measured}
   alternate=false;
   if(other.extra&&other.prior){other=other.prior;preview('overlay');return}
   other=null;preview('3d')
  };
  $('ApplyView').onclick=()=>{
   if(!other||next.disabled)return;
   if(other.pending){
    const fit=other.pending;
    other.undo={first:a,second:other.a,third:other.extra?.a,measured,pending:fit};
    [a,other.a]=fit.views;
    if(other.extra)other.extra.a=fit.views[2];
    if(fit.kind==='stone')measured=String(fit.length);
    other.pending=null;other.kind=fit.kind;other.applied=true;
    preview('overlay');return
   }
   for(const [key,v] of Object.entries(refineViews(a,other.a,changed)||{})){
    $(key==='width'?'Width':'Thickness').value=v;changed.add(key)
   }
   change();tip.textContent='Measurements updated. Check both views.'
  };
  $('UndoFit').onclick=()=>{
   if(!other?.undo)return;
   const undo=other.undo;
   a=undo.first;measured=undo.measured;other.a=undo.second;
   if(other.extra)other.extra.a=undo.third;
   other.undo=null;other.pending=undo.pending;other.applied=false;
   alternate=false;preview('overlay')
  };
  $('AnglePhoto').onclick=()=>choosePhoto(modal,async file=>{
   if(!validPhoto(file)){tip.textContent='Choose a JPEG, PNG or WebP photo under 25 MB.';return}
   if(next.disabled){tip.textContent='Check your measurements first.';return}
   const image=new Image(),url=URL.createObjectURL(file),control=$('AnglePhoto');
   const ticket=revision;
   const current=()=>modal.open&&control.isConnected&&ticket===revision;
   const angle=+turn.value;
   const first=a;
   const firstLength=measured;
   const report=text=>{tip.textContent=text;tip.classList.add('pmCaution')};
   control.disabled=true;control.textContent='Reading angle…';turn.disabled=true;
   tip.classList.remove('pmCaution');tip.textContent='Checking the new photo on your device…';
   const error={
    mismatch:'These outlines do not match. Check the camera position and use photos of the same ring.',
    separation:'The angles are too similar. Move the camera higher or lower so the opening changes shape.',
    opening:'Show the whole opening in each photo on a plain, contrasting surface.',
    unsupported:'For a 3D fit, use a single continuous band and show the opening in each photo.'
   };
   try{
    image.src=url;await image.decode();
    if(!current())return;
    const [w,h]=size(image);
    if(Math.min(w,h)<40)throw Error();
    const panel=photoPanel(image,model.diameter);
    const box=panel?.box||full,b=panel?.match||detect(image,full,model.diameter);
    if(!b.detected||(b.checkHead&&!b.fittedContour)||b.busy||b.multiple||b.unclear)throw Error();
    if(b.stones.length!==first.stones.length){report('The stone counts differ. Show the same stones in both photos.');return}
    const k=Math.min(1,1120/Math.max(w*box.w,h*box.h)),canvas=blank(Math.round(w*box.w*k),Math.round(h*box.h*k));
    canvas.getContext('2d').drawImage(image,w*box.x,h*box.y,w*box.w,h*box.h,0,0,canvas.width,canvas.height);
    let pending=null;
    if(!main&&window.BandContour?.combineAsync&&!changed.has('style')&&!first.manual){
     tip.textContent='Fitting one 3D band to the photos…';control.textContent='Fitting…';
     await new Promise(resolve=>setTimeout(resolve,0));
     if(!current())return;
     const source=c=>pixelsFrom(c,full,clamp(Math.max(c.width,c.height),256,448));
     const images=[{src:source(original),a:first}];
     if(third)images.push({src:source(other.canvas),a:other.a});
     images.push({src:source(canvas),a:b});
     const fit=await window.BandContour.combineAsync(images,model.diameter,{
      turn:third?other.turn:angle,thirdTurn:angle,lockWidth:changed.has('width'),
      lockThickness:changed.has('thickness')
     },current);
     if(!current())return;
     if(fit.ok){
      pending={...fit,kind:'band'};
      b.az=fit.views.at(-1).az;
      if(Math.cos(b.bandAngle-fit.views.at(-1).bandAngle)<0)b.bandAngle+=Math.PI
     }else if(third||fit.reason!=='unsupported'){
      report(error[fit.reason]||error.opening);return
     }
    }else if(main&&first.stones.length===1){
     const centre=fitCentre(first,b,iw/ih,w/h,model,changed,firstLength);
     if(centre)pending={...centre,kind:'stone'}
    }
    if(!pending){
     if(Math.abs((first.tilt||0)-(b.tilt||0))<.105&&!angle){report(error.separation);return}
     if(refineViews(first,b,changed)===null){report(error.mismatch);return}
    }
    const matte=cutout(image,box,canvas,b);
    if(!current())return;
    a=first;measured=firstLength;
    const added={a:b,box,aspect:w/h,canvas,matte,turn:angle};
    other=third?{...other,prior:other,extra:added,pending,applied:false,undo:null}:{...added,pending};
    alternate=third?2:1;preview('overlay')
   }catch{if(current())report('Could not read this view. Use a clear photo with the whole ring in frame.')}
   finally{
    URL.revokeObjectURL(url);
    if(control.isConnected){
     control.disabled=false;control.textContent=photoAction;turn.disabled=!!other&&!third
    }
   }
  });
  $('Touch').onclick=()=>{useCutout=true;stones('erase')};
  $('Stones').onclick=()=>stones(main?'move':'add');
  $('Detail').onclick=()=>{
   delete a.jointSeat;other=null;alternate=false;
   selected=0;
   if(main){
    removed={stones:a.stones,origin:a.origin,measured};
    a.stones=[];delete a.origin;measured=''
   }else if(removed){
    a.stones=removed.stones;a.origin=removed.origin;measured=removed.measured;removed=null
   }else{
    const result=detect(img,view,model.diameter,true);
    if(!result.stones.length){stones('add');return}
    const saved=a;
    a=result;
    for(const key of changed)a[key]=saved[key];
    if(changed.has('style')){a.outline=saved.outline;a.curve=saved.curve;a.widthCurve=saved.widthCurve}
    if(changed.has('setting'))a.variant=saved.variant;
    if(!strokes.length){isolated=cutout(img,view,original,a);rebuild()}
    unitLength=result.relativeSize?2*a.stones[0].ry*ih*(a.stones[0].lift||1)/result.relativeSize:Math.max(iw*view.w,ih*view.h)
   }
   preview()
  };
  for(const key of ['Metal','Style','Profile','Finish','Width','Thickness']){
   const field=$(key);
   const k=key.toLowerCase();
   field.value=k==='style'&&a.curve?'custom':String(a[k]??({width:2.4,thickness:1.6,metal:'silver',style:'classic',profile:'round',finish:'polished'})[k]);
   field.required=true
  }
  if(main){
   $('Setting').value=a.setting||String(a.variant);
   $('Length').placeholder='≈ '+length();$('Length').value=measured;
   if($('StoneWidth'))$('StoneWidth').value=main.knownWidth??'';
   $('Facets').checked=photoFacets
  }
  function showOverlap(result){
   overlap=result;
   $('Overlap').hidden=!result;
   $('Score').textContent=result?result.score+'%':'';
   $('Diff').setAttribute('aria-pressed',String(differences));
   $('Legend').hidden=!result||!differences;
   $('Blend').parentElement.hidden=!$('Legend').hidden;
   if(mode!=='3d')paint()
  }
  $('Diff').onclick=()=>{differences=!differences;showOverlap(overlap)};
  const change=e=>{
   if(e?.target===$('Blend')){paint();return}
   if(e?.target){
    $('Starter').hidden=true;
    const k=e.target.id.slice(2).toLowerCase();
    changed.add(k==='axis'?'bandAngle':k);
    if(k==='thickness')delete a.wall;
    if(k!=='facets'){
     if(other){
      other.pending=null;other.undo=null;other.prior=null;other.edited=true;
      next.hidden=false;back.textContent='Crop'
     }
     if(k!=='metal'&&k!=='finish')delete a.jointSeat
    }
   }
   // Invalidate any in-flight overlay before validating transient input.
   // Original and Cutout must always paint their own source, even while
   // a field is empty or the user is halfway through a decimal.
   const ticket=++revision;
   const current=()=>ticket===revision&&modal.open;
   rendered=null;showOverlap(null);
   next.disabled=true;
   let width=window.RingDecimal.read($('Width')),l=main?window.RingDecimal.read($('Length')):0;
   let thickness=window.RingDecimal.read($('Thickness'));
   const diameter=window.RingDecimal.read($('Diameter'));
   const stoneWidth=$('StoneWidth')?window.RingDecimal.read($('StoneWidth')):null;
   if(!diameter||!width||!thickness||main&&!$('Length').validity.valid||$('StoneWidth')&&!$('StoneWidth').validity.valid){$('ApplyView').hidden=true;say('Check the highlighted measurement.');return}
   if(main){
    measured=$('Length').value;
    const item=window.RingSettings.find($('Setting').value);
    a.variant=item.v;a.setting=item.id!==String(item.v)?item.id:undefined;
    photoFacets=$('Facets').checked
   }
   // Recompute derived estimates from their original scale on every
   // keystroke. Explicit workshop measurements always take precedence.
   if(!a.scaleBase)a.scaleBase={d:model.diameter,w:width,t:thickness,c:a.camera?.scale,curve:a.curve};
   if(diameter!==model.diameter){
    const base=a.scaleBase,k=diameter/base.d;
    if(!changed.has('width'))$('Width').value=width=+clamp(base.w*k,1.2,30).toFixed(2);
    if(!changed.has('thickness'))$('Thickness').value=thickness=+clamp(base.t*k,.9,8).toFixed(2);
    if(a.camera&&base.c)a.camera={...a.camera,scale:base.c/k};
    if(a.curve&&base.curve)a.curve=base.curve.map(v=>+(v*k).toFixed(3));
    if(other)for(const frame of [other,other.extra].filter(Boolean)){
     const b=frame.a,ratio=diameter/model.diameter;
     if(b.camera)b.camera.scale/=ratio;
     if(b.width)b.width*=ratio;
     if(b.thickness)b.thickness*=ratio
    }
   }
   model.diameter=diameter;
   // Do not round the fitted pose to a slider tick when changing metal or width.
   if(e?.target===$('Axis'))liveAngle.bandAngle=+$('Axis').value*Math.PI/180;
   if(e?.target===$('Tilt'))liveAngle.tilt=+$('Tilt').value*Math.PI/180;
   a.bandAngle??=0;a.tilt=clamp(a.tilt||0,main?-Math.PI/4:-Math.PI/2,main?Math.PI/4:Math.PI/2);
   a.width=width;a.thickness=thickness;a.metal=$('Metal').value;
   a.profile=$('Profile').value;a.finish=$('Finish').value;
   if($('Style').value!=='custom'&&(a.style!==$('Style').value||a.curve)){
    a.outline=null;delete a.curve;delete a.widthCurve;delete a.wall;delete a.jointSeat;delete a.fittedContour;delete a.scaleBase;
    a.style=$('Style').value;
    $('Style').querySelector('option[value=custom]')?.remove()
   }
   if(main)$('Length').placeholder='≈ '+length();
   const metric=l||length();
   if($('StoneWidth')){
    $('StoneWidth').placeholder='≈ '+Math.max(1,metric/(main.face?.faceRatio||main.faceRatio||1)).toFixed(2);
    if(stoneWidth&&(stoneWidth>metric||stoneWidth<metric/4)){
     $('ApplyView').hidden=true;
     say('Enter the longer side as length. Width must be between '+(Math.ceil(metric*25)/100)+' and '+metric+' mm.');return
    }
    main.knownWidth=stoneWidth
   }
   try{design=plan(model,a,iw/ih,metric)}
   catch{say('Check the band shape and measurements.');return}
   const aligned=arrange(a,iw/ih,metric),{cfg,variant:v}=design;
   let show={cfg,v};
   if(main&&photoFacets){
    const gems=cfg.gems.map((g,i)=>{
     const s=aligned[i];
     if(s.tinted)return g;
     if(!textures.has(s.sourceIndex))textures.set(s.sourceIndex,{texture:sample(s),textureId:Math.random()});
     return {...g,...textures.get(s.sourceIndex)}
    });
    show={cfg:{...cfg,gems},v}
   }
   const seats=window.gemMounts(cfg,v);
   refine.hidden=!!(other||main||!window.BandContour?.editEdges||!a.camera||
    Math.abs(a.tilt||0)>1.32||['twist','double','rope'].includes(cfg.style));
   const issues=window.seatConcerns?.(cfg,v,seats)||[];
   if(fitWarning(seats,aligned,a,iw/ih))
    issues.unshift('A stone falls outside the visible ring. Check the centre length and band alignment.');
   if(aligned.some((s,i)=>i&&Math.abs(s.ry*(s.lift||1)*metric/(main.ry*(main.lift||1))-cfg.gems[i].length)>.015))
    issues.unshift('Side stones fit 1–8 mm. Check the marked sizes and centre length.');
   if(mode==='3d'){
    const live=second()?second().a:a;
    const pose={az:live.az||0,elev:live.tilt||0,roll:live.bandAngle};
    const realign=e?.target===$('Axis')||e?.target===$('Tilt')||!e;
    if(orbit)orbit.change(show,realign?pose:undefined);
    else orbit=window.StudioDisplay.rotate($('Preview'),show,pose)
   }else if(mode==='overlay'){
    // Allocate only for the latest edit in this frame. Slider bursts can
    // otherwise retain dozens of canvases behind one slow worker frame.
    requestAnimationFrame(()=>{
     if(!current())return;
     const pose=second()?photoPose(design,second().a,second().box,second().aspect):photoPose(design,a,view,iw/ih);
     // Register the second view to the bore, where available. A tilted
     // gemstone appears shorter even when the real dimensions are fixed.
     if(second()&&second().a.camera)pose.camera=second().a.camera;
     else if(!second()&&a.camera&&a.frame)pose.camera=a.camera;
     const w=t.width,h=t.height;
     const outline=blank(w,h);
     window.StudioDisplay.exportView(outline,show,{...pose,noShadow:true},{w,h,current}).then(view=>{
      if(!current())return;
      rendered=outline;
      let result;
      if(view&&!view.clipped&&!liveAngle.busy&&!liveAngle.multiple&&!liveAngle.unclear){
       try{result=silhouetteOverlap(second()?second().matte:layer,outline)}catch{/* Keep the opacity control if pixels are unavailable. */}
      }
      showOverlap(result)
     }).catch(()=>{if(current())say('Could not draw the overlay. Check the design in 3D.')})
    })
   }
   const issue=issues[0]||(!main&&a.checkHead?'Check for a setting. Use Adjust on photo to mark any stones.':!refine.hidden&&(a.checkBand||a.curve)?
    (a.checkBand?'Check both edges against the photo. Use Refine edges to correct the shape.':'Use Refine edges to adjust a bend or change the width in one spot.'):!main&&a.checkBand?'Check the fit in Overlay. Use Trace band if the edges differ.':(a.busy||a.checkBand||a.checkHead)?'Check the band shape and stone positions before applying.':'');
   say(other&&!issues.length?'':issue.startsWith('Settings may touch.')&&a.rimAlpha?
    'These settings are close. Have a jeweller check the spacing before making the ring.':issue);
   next.textContent=mode==='3d'&&!photoFacets&&!second()?'Use this ring':'Check 3D ring';
   next.disabled=false;refreshAngle()
  };
  const switchMode=value=>{
   if(value==='photo'&&second()){alternate=false;preview('photo');return}
   mode=value;t.hidden=mode==='3d';$('Preview').hidden=mode!=='3d';
   $('Stage').classList.toggle('pmTogether',mode==='3d');
   for(const [id,key] of [['Orbit','3d'],['Overlay','overlay'],['Photo','photo'],['Original','original']])
    if($(id))$(id).setAttribute('aria-pressed',String(mode===key));
   $('Mix').hidden=mode!=='overlay';$('Touch').hidden=mode!=='photo';
   caption.textContent=second()?'Angle '+(alternate+1)+' · Compare this view with the same model.':mode==='3d'?(code?'Compare the shape and stones with the print before applying your edits.':'Drag the 3D ring to rotate. Tap Original for the full photo.'):
    mode==='overlay'?'Compare the visible shape at this angle. Check the cutout for missing edges.':
    mode==='original'?'Your original photo stays on this device.':
    'Your ring with the background removed.';
   change()
  };
  sourceButton.onclick=()=>switchMode('original');
  $('Orbit').onclick=()=>switchMode('3d');$('Photo').onclick=()=>switchMode('photo');
  $('Original').onclick=()=>switchMode('original');
  $('Overlay').onclick=()=>switchMode('overlay');
  options.oninput=change;switchMode(initial)
 }
 function location(e){
  const r=t.getBoundingClientRect();
  return [view.x+clamp((e.clientX-r.x)/r.width,0,1)*view.w,view.y+clamp((e.clientY-r.y)/r.height,0,1)*view.h]
 }
 function nearest(x,y,threshold){
  return a.stones.map((s,i)=>{
   const dx=iw*(x-s.cx),dy=ih*(y-s.cy),cs=Math.cos(s.angle),sn=Math.sin(s.angle);
   return {i,d:Math.hypot((dx*cs+dy*sn)/(s.rx*iw),(dy*cs-dx*sn)/(s.ry*ih))}
  }).sort((a,b)=>a.d-b.d).find(v=>v.d<threshold)?.i
 }
 const rect=(x,y)=>({x:Math.min(x,drag.x),y:Math.min(y,drag.y),w:Math.abs(x-drag.x),h:Math.abs(y-drag.y)});
 function track(x,y){
  if(drag.path){
   drag.path.push([(x-view.x)*t.width/view.w,(y-view.y)*t.height/view.h])
  }else if(drag.stroke){
   const s=drag.stroke;
   s.points.push([(x-view.x)*t.width/view.w,(y-view.y)*t.height/view.h]);
   brush(s,s.points.length-1)
  }else if(drag.band)a.origin={cx:x,cy:y};
  else if(drag.stone){
   drag.stone.cx=clamp(drag.cx+x-drag.x,view.x,view.x+view.w);
   drag.stone.cy=clamp(drag.cy+y-drag.y,view.y,view.y+view.h)
  }else{paint(rect(x,y));return}
  paint()
 }
 t.onpointerdown=e=>{
  if(step===2||e.button||!e.isPrimary||busy)return;
  t.setPointerCapture(e.pointerId);
  const [x,y]=location(e),r=t.getBoundingClientRect();drag={x,y};
  if(!step&&crop){
   for(const i of [0,1])for(const j of [0,1]){
    if(Math.hypot((x-crop.x-i*crop.w)*r.width,(y-crop.y-j*crop.h)*r.height)<16)
     drag={x:crop.x+(1-i)*crop.w,y:crop.y+(1-j)*crop.h}
   }
  }else if(step===1){
   if(tool==='trace'){
    if(lines.length===2)lines=[];
    next.disabled=true;drag.path=[];track(x,y)
   }else if(editing()){
    drag.stroke={restore:tool==='restore',width:+$('Brush').value*t.width/r.width,points:[]};track(x,y)
   }else if(tool==='band'){
    drag.band=true;drag.previous=a.origin;track(x,y)
   }else if(tool==='move'){
    const id=nearest(x,y,1.08);
    if(id!==undefined){
     selected=id;
     const stone=a.stones[id];Object.assign(drag,{stone,cx:stone.cx,cy:stone.cy,previous:a.origin});if(!id)holdOrigin();paint()
    }
   }
  }
 };
 t.onpointermove=e=>{if(drag&&e.isPrimary)track(...location(e))};
 t.onpointercancel=t.onlostpointercapture=()=>{
  if(!drag)return;
  if(drag.stroke)rebuild();
  if(drag.band)a.origin=drag.previous;
  if(drag.stone){a.origin=drag.previous;Object.assign(drag.stone,{cx:drag.cx,cy:drag.cy})}
  drag=null;paint()
 };
 t.onpointerup=e=>{
  if(!drag||!e.isPrimary)return;
  const [x,y]=location(e),r=t.getBoundingClientRect(),pending=drag;
  let b=rect(x,y);
  if(drag.stroke||drag.stone||drag.band||drag.path)track(x,y);
  drag=null;say('');
  if(pending.path){
   lines.push(pending.path);next.disabled=lines.length!==2;
   caption.textContent=next.disabled?'Now draw along the lower edge over the same span.':'Check both edges. Start again or use this outline in 3D.';
   paint();return
  }
  if(pending.stroke){strokes.push(pending.stroke);$('Undo').disabled=false;return}
  if(pending.band){delete a.frame;delete a.az;return}
  if(pending.stone){mark();return}
  const tap=Math.min(b.w/view.w*r.width,b.h/view.h*r.height)<6;
  if(!step){
   if(tap)crop={x:clamp(x-.12,0,.76),y:clamp(y-.12,0,.76),w:.24,h:.24};
   else crop=b;
   say('Drag the white corners to fine-tune the box.');paint();return
  }
  const prev=tool==='add'?undefined:nearest(b.x+b.w/2,b.y+b.h/2,tap?1.3:.63);
  if(tap){
   if(tool!=='add'){
    if(prev===undefined){say('Draw a box around the stone to add it.');paint();return}
    selected=prev;mark();return
   }
   const diameter=Math.min(iw*view.w,ih*view.h)*.16,w=diameter/iw,h=diameter/ih;
   b={x:clamp(x-w/2,view.x,view.x+view.w-w),y:clamp(y-h/2,view.y,view.y+view.h-h),w,h}
  }
  if(prev===undefined&&a.stones.length===7){say('Seven stones marked. Remove one first.');paint();return}
  const id=prev??a.stones.length,prior=a.stones[id];
  if(id===0&&prior)holdOrigin();
  try{
   const face=tap&&window.ReferenceFocus?.pickStone(img,view,x,y);
   a.stones[id]=face||boxStone(img,b)
  }
  catch{say('Please draw a larger box around this stone.');paint();return}
  selected=id;tool='move';
  if(prior?.dome)a.stones[selected].dome=true;
  if(a.checkHead&&!a.origin&&a.stones.length===2){
   const [l,r]=a.stones;
   a.origin={cx:(l.cx+r.cx)/2,cy:(l.cy+r.cy)/2}
  }
  if(!selected)measured='';
  mark()
 };
 back.onclick=()=>{
  if(step===2&&other?.pending){$('RemoveView').click();return}
  if(!step){modal.close();pick({model,commit});return}
  if(step===1&&tool==='trace'){tool='move';if(a.manual)focus();else preview();return}
  options.oninput=null;next.disabled=false;
  focus()
 };
 function showKnown(item,box){
  const {c,variant}=item.model,pose=item.pose;
  const cfg=structuredClone(c);
  if(cfg.bare&&!cfg.gems.length)cfg.gems=[{name:'Diamond',shape:'round',width:3,length:3,color:'#e8eef4'}];
  zoom(box);t.hidden=true;
  step=2;resetUI();
  $('Title').textContent=item.title;
  const n=c.bare?0:c.gems.length;
  caption.textContent='This looks like a Studio preview. Compare it with the original editable design.';
  const source=document.createElement('div');
  source.className='pmSource';
  source.append(original,document.createTextNode('Your photo'));
  $('Stage').prepend(source);$('Stage').classList.add('pmTogether');
  orbit=window.StudioDisplay.rotate($('Preview'),{cfg,v:variant},pose);
  options.innerHTML='<div class="pmIdentified"></div><p class="pmNote">Drag the ring to rotate. The dimensions belong to the Studio design. You can change them in the editor.</p>';
  options.firstChild.textContent=({silver:'Sterling silver',yellow:'Yellow gold',rose:'Rose gold',white:'White gold',red:'Red gold'})[c.metal]+' · '+c.width+' mm · '+(n?n+' stone'+(n===1?'':'s'):'Plain band');
  const pick=next.onclick,ret=back.onclick;
  next.textContent='Use this design';back.textContent='Fit from photo';
  next.onclick=()=>{
   modal.close();commit(cfg,variant,original,pose)
  };
  back.onclick=()=>{
   orbit?.dispose();orbit=null;next.onclick=pick;back.onclick=ret;
   step=0;focus();scan(false,true)
  }
 }
 function scan(initial=false,skipLibrary=false){
   if(busy)return;
   busy=true;next.disabled=back.disabled=true;say('Finding the ring in your photo…');
   modal.setAttribute('aria-busy','true');
   const yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,18));
   requestAnimationFrame(async()=>{
    try{
     if(!modal.open)return;
     if(!code&&!skipLibrary&&window.PreviewMatch){
      const known=window.PreviewMatch.find(img,crop||full);
      if(known){showKnown(known,crop||full);return}
     }
     // Prefer the actual shoulder paths over a catalogue ring when both
     // arcs and the clear centre are supported. Keep the normal matching
     // controls underneath, including crop, manual trace and Use this ring.
     if(window.PhotoOutline?.open&&window.OutlineBand&&window.OutlineModel){
      const box=crop||window.OutlineBand.panel(img)||full;
      const sample=pixelsFrom(img,box,320);
      const centre=window.OutlineAccents?.centre?.(sample);
      if(lastFit!==JSON.stringify(box)){
       const direct=centre&&window.OutlineModel.fromPhoto(img,box,'ring',sample,centre);
       const aligned=window.ReferenceFocus?.fit(img,box,direct,sample);
       if(aligned){
        const {image,box:frame,result}=aligned;
        lastFit=JSON.stringify(box);crop={...box};paint();
        say('Both shoulders and the centre were found. Reopen the fit or select a different area.');
        const show=()=>window.PhotoOutline.open({image,box:frame,result:structuredClone(result),model:{...model},onDesign});
        if($('Outline')){$('Outline').textContent='Reopen fit';$('Outline').onclick=show}
        show();return
       }
      }
     }
     // Check a single product panel before treating toolbar icons, text or
     // colour swatches in a phone screenshot as part of the jewellery.
     const panel=initial&&!crop&&photoPanel(img,model.diameter);
     if(panel){
      crop=panel.box;
      const known=!code&&!skipLibrary&&window.PreviewMatch?.find(img,crop);
      if(known){showKnown(known,crop);return}
     }
     let candidate=panel?.match;
     if(!candidate){
      const work=analyse(img,crop||full,model.diameter);
      while(modal.open){
       await yieldFrame();
       if(!modal.open)return;
       const step=work.next();
       if(step.done){candidate=step.value;break}
       say(step.value)
      }
     }
     if(!modal.open)return;
     if(!crop&&!candidate.multiple&&(candidate.unclear||candidate.busy||!candidate.detected)){
      const hint=window.ReferenceFocus?.detailBox(pixelsFrom(img,full,384));
      if(hint){
       crop=hint.box;paint();
       caption.textContent='Is this your ring? Adjust the corners to include both edges.';
       say('Check the selection before fitting. The hidden side will be estimated.');
       const band=document.createElement('button');
       band.className='secondary';band.id='pmBandHint';band.textContent='Fit band without stones';
       options.prepend(band);
       band.onclick=()=>{
        if(busy||!crop)return;
        const local=crop===hint.box?hint:window.ReferenceFocus.detailBox(pixelsFrom(img,crop,320))||hint;
        a={detected:true,manual:true,bandOnly:true,checkBand:true,busy:true,bandAngle:local.angle,
          metal:local.warm?'yellow':'silver',finish:local.texture>.4?'hammered':'polished',
          profile:'round',style:'classic',tilt:.025,variant:0,thickness:model.thickness,stones:[],
          width:+clamp(local.ratio*(model.diameter+2*model.thickness),1.2,12).toFixed(2)};
        changed.clear();other=null;selected=0;measured='';tool='move';preparePhoto();preview('3d');
        say('Front view estimate. Check the metal and width before continuing.')
       };
       $('Full').onclick=()=>{if(!busy){crop=null;focus()}};
       return
      }
     }
     if(candidate.unclear){say('The background blends into the ring. Crop closer or use a contrasting surface.');return}
     if(candidate.multiple){say('More than one ring may be visible. Draw a box around one ring.');return}
     if(!crop&&candidate.busy){say('Several details overlap. Draw a box around just one ring.');return}
     if(!candidate.detected){
      say('No clear outline. Drag a box around one ring.');return
     }
     a=candidate;starter=null;
     say('Preparing your editable ring…');
     await yieldFrame();
     if(!modal.open)return;
     if(!skipLibrary&&!a.busy&&!a.checkHead&&!a.stones.length&&window.CatalogueFit){
      try{starter=window.CatalogueFit.find(img,crop||full,a)}catch{/* A catalogue miss never blocks fitting. */}
     }
     // A busy background gives no evidence for a particular setting or width.
     changed.clear();other=null;alternate=false;tool='move';
     selected=0;measured='';preparePhoto();
     if(a.checkHead&&!a.fittedContour){
      useCutout=false;stones('add');
      say('Check the setting. Mark each stone, or continue for a plain band.')
     }else preview(a.checkBand||a.busy?'overlay':'3d')
    }catch{step=0;focus();say('Choose a clearer area or a different photo.')}
    finally{
     busy=false;modal.removeAttribute('aria-busy');
     if(modal.open){back.disabled=false;if(step!==2)next.disabled=false}
    }
   })
 }
 next.onclick=()=>{
  if(!step)scan();
  else if(step===1&&tool==='trace')traceDone();
  else if(step===1)preview();
  else if(other?.pending)return;
  else if(mode!=='3d'||photoFacets||second()){
   alternate=false;
   // Only commit what the client can see without temporary textures.
   photoFacets=false;preview();modal.scrollTop=0
  }
  else{modal.close();commit(design.cfg,design.variant,comparison(),{az:a.az||0,elev:a.tilt||0,roll:a.bandAngle})}
 };
 $('Foot').hidden=false;focus();scan(true)
}
window.RingPhoto={pick,photoPanel,detect,boxStone,plan,isolate,photoPose,traceBand,refineViews,fitCentre};
})();
