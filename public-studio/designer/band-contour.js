// Fit both edges of each visible shoulder in image space. A sloping,
// off-centre opening is common on carved bands, so we do not require
// concentric ellipses or a ray from the centre through every part.
(()=>{
'use strict';
const {sin,cos,PI,abs,max,min,round,asin,atan2}=Math;
const clamp=(n,a,b)=>max(a,min(b,n));
const median=a=>a.sort((a,b)=>a-b)[a.length>>1];
const tau=2*PI, columns=55, steps=96, knots=24;
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const circle=row(steps+1,i=>[i*tau/steps,sin(i*tau/steps),cos(i*tau/steps)]);
const sample=(p,t)=>{
 const k=Math.floor(t),u=t-k,f=i=>p[(k+i+p.length)%p.length];
 const a=f(-1),b=f(0),c=f(1),d=f(2);
 return b+.5*u*((c-a)+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
};
// Silver on warm paper often loses a whole edge where a reflection turns
// white. A consistent colour cast can distinguish it from the background
// even when the two sides have the same brightness. Exclude tinted metal.
function neutralMetal(src){
 const {w,h,fg,n,luma,data,chroma,diff,noise}=src;
 if(!diff||noise>8)return;
 let background=0,warm=0,neutral=0,foreground=0;
 for(let i=0;i<n;i+=3){
  const x=i%w,y=Math.floor(i/w);
  if(x<w*.04||x>w*.96||y<h*.04||y>h*.96){
   background++;
   if(luma[i]>175&&data[4*i+3]>245&&data[4*i]-data[4*i+2]>10)warm++
  }else if(fg[i]&&diff[i]>32){
   foreground++;
   if(chroma[i]<20)neutral++
  }
 }
 if(warm<background*.86||foreground<n*.013||neutral<foreground*.84)return;
 return fg.map((_,i)=>+(data[4*i+3]>110&&chroma[i]<23&&data[4*i]-data[4*i+2]<8))
}
function surface(src,soft=false,alloy,fine=false){
 const {w,h,n,fg,diff,chroma,luma,data,noise}=src;
 const {close,components,principalAxis}=window.PhotoRegions;
 if(noise>13||!diff||Math.min(w,h)<38)return;
 // Discard grey drop shadows without losing the dark reflections of
 // neutral silver on a coloured background.
 let dark=0,saturated=0;
 for(let i=0;i<n;i+=3){
  if(!fg[i]&&luma[i]<108&&data[4*i+3]>120){dark++;if(chroma[i]>17)saturated++}
 }
 const tinted=dark>n*.065&&saturated>dark*.66;
 // Suppress shadow when choosing a style, then include subtler edges
 // of silver when fine-tuning an already detected band.
 const neutral=fine&&(alloy==='silver'||alloy==='white');
 const cast=!soft&&neutralMetal(src);
 const mask=close(cast||fg.map((p,i)=>+(data[i*4+3]>110&&
   (tinted?chroma[i]<16||luma[i]>122||diff[i]>43:(soft?diff[i]>max(16,noise*2.45):p&&(diff[i]>max(neutral?16:25,noise*3)||data[i*4+3]<225))))),w,h,2);
 const [body,other]=components(mask,w,h,n*.009);
 if(!body||body.edge||body.size>n*.72||other?.size>body.size*.23||
    max(body.width,body.height)<max(w,h)*.31)return;
 const filled=new Uint8Array(n);
 for(const p of body.pixels)filled[p]=1;
 const holes=components(filled.map(p=>1-p),w,h,1).filter(g=>!g.edge).sort((a,b)=>b.size-a.size);
 const hole=holes[0];
 if(holes[1]&&holes[1].size>max(.28*hole.size,n*.012))return;
 // A rectangular opening with four square corners is inconsistent
 // with a round finger bore, even when the outer edges look ring-like.
 if(hole?.density>.953&&hole.size>n*.035)return {rectangular:true};
 const axis=principalAxis(body,w),cs=cos(axis),sn=sin(axis);
 let lo=Infinity,hi=-lo,top=lo,bottom=hi;
 const u=i=>(i%w+.5-body.x)*cs+(Math.floor(i/w)+.5-body.y)*sn;
 const v=i=>(Math.floor(i/w)+.5-body.y)*cs-(i%w+.5-body.x)*sn;
 let gold=0,colour=0;
 for(const i of body.pixels){
  const x=u(i),y=v(i);
  lo=min(lo,x);hi=max(hi,x);top=min(top,y);bottom=max(bottom,y);
  if(chroma[i]>38){if(src.hue[i]>15&&src.hue[i]<61)gold++;else if(!(['rose','red'].includes(alloy)&&(src.hue[i]<31||src.hue[i]>339)))colour++}
 }
 const span=hi-lo+1,mid=(hi+lo)/2;
 if(span<58||bottom-top>span*.94||colour>body.size*.075)return;
 const sections=Array.from({length:columns},()=>[Infinity,-Infinity,Infinity,-Infinity]);
 const index=i=>round((u(i)-mid)*columns/span)+(columns-1)/2;
 function record(g,j){
  for(const i of g.pixels){
   const b=sections[index(i)];if(!b)continue;
   const y=v(i);b[j]=min(b[j],y);b[j+1]=max(b[j+1],y)
  }
 }
 record(body,0);
 if(hole)record(hole,2);
 const open=sections.filter(([t,b,l,r])=>r-l>1&&l>t+1&&r<b-1);
 const centre=sections.slice(6,-6);
 const base=median(centre.map(([t,b])=>b-t+1));
 if(!Number.isFinite(base)||base<.048*span)return;
 const bore=open.length>=columns*.28&&hole?.size>body.size*.034;
 // A closed-looking front view must be long, continuous, visibly
 // shaped and narrow. Do not wrap an arbitrary block into a ring.
 if(!bore){
  const widths=centre.map(([t,b])=>b-t+1),line=centre.map(([t,b])=>(t+b)*.5);
  if(max(...widths)>min(...widths)*3.9||hole?.size>n*.01||base>span*.32||min(...widths)<.035*span||
   max(...widths)>.48*span||max(...line)-min(...line)<.054*span&&
   max(...widths)-min(...widths)<span*.07)return
 }
 const targets=sections.map(([t,b,l,r])=>[t-.5,b+.5,...(bore&&r>l+1?[l-.5,r+.5]:[])]);
 const x=body.x+mid*cs,y=body.y+mid*sn;
 const mm=bore?median(open.map(([t,b,l,r])=>(l-t+b-r)/2)):base;
 const height=bore?median(open.map(([t,b,l,r])=>(b-t+r-l)/2)):0;
 for(const g of holes)if(g!==hole)for(const i of g.pixels)filled[i]=1;
 return {mask:filled,targets,bore,span,x,y,axis,cs,sn,mm,height,metal:gold>body.size*.14?'yellow':'silver',w,h}
}
// Sweep the same cross sections as the mesh renderer. For each chord
// retain the front and rear envelopes separately. Only score the opening
// where it is actually visible. All model coordinates are in millimetres.
function projected(m,obs){
 const {span}=obs,s=span/columns;
 const ring=window.bandSweep(m,0);
 const ce=cos(m.tilt),se=sin(m.tilt),cr=cos(m.roll),sr=sin(m.roll),ca=cos(m.az),sa=sin(m.az);
 const upper=new Float64Array(columns*2).fill(Infinity),lower=new Float64Array(columns*2).fill(-Infinity);
 const parts=12,profile=row(parts,j=>ring.point(j*tau/parts));
 const lastX=new Float64Array(parts),lastY=new Float64Array(parts);
 let left=Infinity,right=-Infinity;
 for(let i=0;i<=steps;i++){
  const [a,x0,z0]=circle[i],section=ring.at(a),u=x0*ca-z0*sa,d=z0*ca+x0*sa;
  const offset=d>0?0:columns;
  for(let j=0;j<parts;j++){
   const [p,q]=profile[j],r=ring.radius(a,section,p,q,1);
   const x=u*r,z=d*r,y=ring.lateral(section,p,1),up=z*se+y*ce;
   const k=m.scale/(1-(z*ce-y*se)/90);
   const local=m.dx+k*(x*cr+up*sr),v=m.dy+k*(x*sr-up*cr);
   left=min(left,local);right=max(right,local);
   const col=local/s+(columns-1)*.5;
   if(i){
    const b=lastX[j],prev=lastY[j];
    const start=max(0,Math.ceil(min(col,b))),end=min(columns-1,Math.floor(max(col,b)));
    for(let h=start;h<=end;h++){
     const a=h+offset,y=prev+(v-prev)*(h-b)/(col-b||1);
     upper[a]=min(upper[a],y);lower[a]=max(lower[a],y)
    }
   }
   lastX[j]=col;lastY[j]=v
  }
 }
 const delta=[left+span/2,right-span/2];
 for(let j=1;j<columns-1;j++){
  const [t,b,l,r]=obs.targets[j],k=j+columns;
  const hi=min(upper[j],upper[k]),lo=max(lower[j],lower[k]);
  delta.push(hi-t,lo-b);
  if(l!=null){
   const high=min(lower[j],lower[k]),low=max(upper[j],upper[k]);
   delta.push(high-l,low-r)
  }else if(obs.bore){
   const gap=max(upper[j],upper[k])-min(lower[j],lower[k]);
   delta.push(Number.isFinite(gap)?max(0,gap-1):0)
  }
 }
 return delta.map(v=>clamp(v,-.16*span,.16*span))
}
function cost(d,span){
 let sum=0;
 for(const x of d)sum+=min(.09*span,abs(x));
 return sum/(span*d.length)
}
// Penalise abrupt changes between neighbouring controls. Recompute the
// projection at each iteration, including lens perspective and occlusion.
function adjust(base,obs,custom,passes){
 const size=custom?7+knots+9:7,scale=base.scale;
 const initial=window.bandSweep(base,0);
 const ratios=row(9,i=>initial.at((i-4)*PI/8).breadth/base.width);
 const variables=new Float64Array(size);
 const limit=[1.6,1.6,1.7,2.5,2,1.7,.85];
 const step=[1,1,.055,.09,.12,1,1];
 function build(p){
  const m={...base,dx:base.dx+p[0]*scale,dy:base.dy+p[1]*scale,
   scale:base.scale*(1+step[2]*p[2]),tilt:clamp(base.tilt+step[3]*p[3],0,1.38),
   roll:base.roll+step[4]*p[4],width:clamp(base.width+p[5],1.2,30),
   thickness:clamp(base.thickness+p[6],.9,min(8,base.diameter*.21))};
  if(custom){
   const values=p.subarray(7,7+knots);
   m.nestCurve=row(128,i=>clamp((base.nestCurve?.[i]||0)+sample(values,i*knots/128),-5,5));
   m.outline=ratios.map((x,i)=>clamp(x+p[7+knots+i]/m.width,.55,2.2))
  }
  return m
 }
 const residual=p=>projected(build(p),obs).map(v=>v/scale);
 let best=base,score=cost(projected(base,obs),obs.span);
 const eps=.065;
 for(let n=0;n<passes;n++){
  const d=residual(variables);
  const jac=row(size,i=>{
   const p=variables.slice();p[i]+=eps;
   const a=residual(p);p[i]-=2*eps;
   const b=residual(p);
   return a.map((x,j)=>clamp((x-b[j])/(2*eps),-5,5))
  });
  const weights=d.map((x,j)=>(j<2?3:1)*min(1,1.55/(abs(x)||1)));
  for(let iter=0;iter<10;iter++)for(let i=0;i<size;i++){
   const curve=i>=7&&i<7+knots,reg=i<7?.21:curve?.135:.18;
   const v=variables[i],a=jac[i];let grad=v*reg,weight=reg;
   for(let j=0;j<d.length;j++){
    grad+=a[j]*d[j]*weights[j];weight+=a[j]*a[j]*weights[j]
   }
   if(i>=7){
    for(const sign of [-1,1]){
     const k=curve?7+(i-7+knots+sign)%knots:i+sign;
     const adjacent=!curve&&(k<7+knots||k>=size)?0:variables[k];
     grad+=.29*(v-adjacent);weight+=.29
    }
   }
   const bound=limit[i]??(curve?3.3:base.width*.83);
   const delta=clamp(v-grad/weight,-bound,bound)-v;
   variables[i]+=delta;
   for(let j=0;j<d.length;j++)d[j]+=delta*a[j]
  }
  const m=build(variables),next=cost(projected(m,obs),obs.span);
  if(next<score){score=next;best=m}
 }
 return {m:best,score}
}
function fit(src,diameter,a){
 if(a.multiple||a.stones?.length||a.busy||a.rimAlpha||!Number.isFinite(diameter)||diameter<10||diameter>35)return;
 const obs=surface(src,false,a.metal)||surface(src,true,a.metal);
 if(!obs)return;
 if(obs.rectangular)return {detected:false,stones:[]};
 const {axis,x,y,w,h,span,cs,sn,bore,mm,height}=obs;
 const thickness=diameter*.092,scale=span/(diameter+2*thickness);
 const tilt=bore?asin(clamp(height/span*1.22,.11,.92)):0;
 const width=clamp(mm/(scale*cos(tilt))*1.01,1.2,12);
 const plain={style:'classic',diameter,thickness,width,scale,tilt,bare:true,gems:[],profile:'round',roll:0,az:0,dx:0,dy:0};
 const score=m=>cost(projected(m,obs),span);
 let best,prior=Infinity;
 function consider(m){
  const err=score(m);
  if(!best||err<best.score)best={m,score:err}
 }
 if(a.camera&&a.tilt!=null){
  const dx=a.camera.x*w-x,dy=a.camera.y*h-y;
  const m={...plain,style:a.style,profile:a.profile,thickness:a.thickness,width:a.width,
   outline:a.outline,nestCurve:a.curve,scale:a.camera.scale*w,tilt:a.tilt,
   roll:a.bandAngle-axis,az:a.az||0,dx:dx*cs+dy*sn,dy:dy*cs-dx*sn};
  if(['double','rope','twist'].includes(a.style))return;
  consider(m);prior=best.score;
  // Preserve a well-supported named style. Tiny changes often come
  // from glints, shadows, or aliasing rather than a different shape.
  if(prior<.008||a.fitError<.016&&a.style!=='classic'&&!a.curve&&prior<.026)return
 }
 // Include real workshop proportions at the showroom camera angle as
 // candidates. Match by measured geometry, never by file or sample name.
 if(bore&&window.starterDesign){
  for(let i=1;i<=50;i++){
   const c=window.starterDesign('sample-'+i)?.model?.c;
   if(!c?.bare||!['flow','melt','tide','pebble','wave'].includes(c.style))continue;
   const ratio=diameter/c.diameter;
   const m={...plain,style:c.style,width:c.width*ratio,thickness:c.thickness*ratio,
    tilt:.457,roll:-.19-axis,az:.32,profile:c.profile};
   const d=projected(m,obs);
   m.scale*=span/max(.52*span,span+d[1]-d[0]);
   const r=projected(m,obs);m.dx=-(r[0]+r[1])/2;
   const v=projected(m,obs);m.dy=-median(v.slice(2).filter(x=>abs(x)<.15*span));
   consider(m)
  }
 }
 const single=best;
 if(bore&&(!best||best.score>.019)){
  for(const style of ['flow','wave','tide','melt','pebble']){
   for(const az of [-.32,0,.32])for(const roll of [-.22,0,.22]){
    consider({...plain,style,az,roll,width:clamp(width/(style==='pebble'?1.4:1.15),1.5,5.5)})
   }
  }
 }
 consider(plain);
 const improved=adjust(best.m,obs,false,3);
 if(improved.score<best.score)best=improved;
 if(single&&single.m!==best.m&&single.score<.046){
  const other=adjust(single.m,obs,false,3);
  if(other.score<best.score)best=other
 }
 if(best.score>.0045){
  // Retain both solutions until the edge observations decide whether a
  // template or an independent smooth curve explains the photo better.
  const raw=adjust(plain,obs,false,3);
  const sources=[raw.m];
  if(best.m.style!=='classic'&&best.m.style!=='signet'&&best.m.style!=='dome')sources.push(best.m);
  for(const m of sources){
   const match=adjust(m,obs,true,4);
   if(match.score<best.score*.86&&match.score<.022)best=match
  }
 }
 const {m}=best;
 if(![best.score,m.width,m.thickness,m.tilt,m.scale,m.dx,m.dy,m.az,m.roll].every(Number.isFinite))return;
 if(best.score>.021||best.score>prior*.92||(!bore&&!m.nestCurve))return;
 if(m.nestCurve&&a.camera&&!a.curve&&m.style==='classic'&&
    max(...m.nestCurve)-min(...m.nestCurve)<.6&&max(...m.outline)-min(...m.outline)<.25)return;
 const angle=atan2(sin(axis+m.roll),cos(axis+m.roll));
 const clean=v=>Number(v.toFixed(3))||0;
 return {detected:true,bandOnly:true,stones:[],variant:0,metal:a.metal||obs.metal,profile:m.profile,
  finish:a.finish||'polished',style:m.style,bandAngle:angle,tilt:m.tilt,az:m.az,
  thickness:+m.thickness.toFixed(2),width:+m.width.toFixed(2),
  camera:{scale:m.scale/w,x:(x+m.dx*cs-m.dy*sn)/w,y:(y+m.dy*cs+m.dx*sn)/h},
  curve:m.nestCurve?.map(clean),outline:m.outline?.map(clean),fittedContour:true,
  checkBand:!bore||best.score>.011,checkHead:!!a.checkHead}
}
// Compare a second, finer projection with the photo itself. Treat the bore
// as background and fill tiny reflection holes in the metal. The distance
// map is signed so a curve can move either inwards or outwards.
function distanceField(mask,w,h){
 const d=new Float32Array(mask.length).fill(1e3);
 for(let i=0;i<d.length;i++)if((i%w&&mask[i]!==mask[i-1])||(i>=w&&mask[i]!==mask[i-w])){
  if(i%w&&mask[i]!==mask[i-1])d[i]=d[i-1]=.5;
  if(i>=w&&mask[i]!==mask[i-w])d[i]=d[i-w]=.5
 }
 for(const s of [1,-1]){
  for(let i=s>0?w+1:d.length-w-2;i>=w+1&&i<d.length-w-1;i+=s){
   d[i]=min(d[i],d[i-s]+1,d[i-s*w]+1,d[i-s*w-1]+1.414,d[i-s*w+1]+1.414)
  }
 }
 for(let i=0;i<d.length;i++)if(mask[i])d[i]*=-1;
 return d
}
const controls=32,stations=192,sides=24;
function geometry(m){
 const ring=window.bandSweep(m,0);
 const ce=cos(m.tilt),se=sin(m.tilt),cr=cos(m.roll),sr=sin(m.roll);
 const cross=row(sides,i=>ring.point(i*tau/sides));
 return row(stations,i=>{
  const angle=i*tau/stations,section=ring.at(angle);
  const u=sin(angle-m.az),d=cos(angle-m.az);
  return cross.map(([p,q])=>{
   const r=ring.radius(angle,section,p,q,1),x=u*r,z=d*r;
   const y=ring.lateral(section,p,1),up=z*se+y*ce,depth=z*ce-y*se;
   const lens=1/(90-depth),k=m.scale*90*lens;
   const X=k*(x*cr+up*sr),Y=k*(x*sr-up*cr);
   // Analytic derivatives of this projected point with respect to axial
   // displacement, tilt, and radial thickness. Account for perspective.
   const radial=(r-m.diameter/2)/m.thickness;
   return {x:X+m.dx,y:Y+m.dy,i,
    bx:k*sr*ce-X*lens*se,by:-k*cr*ce-Y*lens*se,
    half:(y-section.sweep)/m.widthCurve[i*controls/stations|0]/m.width,
    tx:k*sr*depth-X*lens*up,ty:-k*cr*depth-Y*lens*up,
    rx:radial*(k*(u*cr+d*se*sr)+X*lens*d*ce),
    ry:radial*(k*(u*sr-d*se*cr)+Y*lens*d*ce)}
  })
 })
}
// Each adjacent pair of convex cross sections spans a short solid strip.
// Union the strips at pixel centres. Only exposed edges contribute to the
// solve, even where two lobes overlap or hide part of the opening.
function silhouette(mesh,w,h,transpose,edge,mask){
 const [width,height]=transpose?[h,w]:[w,h];
 const buckets=row(width,()=>[]);
 const low=new Float64Array(width),high=new Float64Array(width);
 const first=[],last=[];
 let start,end;
 function chord(a,b){
  const x=transpose?a.y:a.x,y=transpose?a.x:a.y;
  const u=transpose?b.y:b.x,v=transpose?b.x:b.y;
  const lo=max(0,Math.ceil(min(x,u)-.5)),hi=min(width,Math.ceil(max(x,u)-.5));
  for(let j=lo;j<hi;j++){
   const f=(j+.5-x)/(u-x),z=y+f*(v-y);
   if(z<low[j]){low[j]=z;first[j]=f<.5?a:b}
   if(z>high[j]){high[j]=z;last[j]=f<.5?a:b}
  }
 }
 for(let i=0;i<stations;i++){
  const A=mesh[i],B=mesh[(i+1)%stations];
  start=width;end=0;
  for(const section of [A,B])for(const point of section){
   const x=transpose?point.y:point.x;
   start=min(start,Math.ceil(x-.5));end=max(end,Math.ceil(x-.5))
  }
  start=max(0,start);end=min(width,end);
  if(start>=end)continue;
  low.fill(Infinity,start,end);high.fill(-Infinity,start,end);
  for(let j=0;j<sides;j++){
   chord(A[j],A[(j+1)%sides]);chord(B[j],B[(j+1)%sides]);chord(A[j],B[j])
  }
  for(let j=start;j<end;j++)if(low[j]<high[j]){
   buckets[j].push({a:low[j],b:high[j],first:first[j],last:last[j]})
  }
 }
 let count=0,both=0;
 for(let j=0;j<width;j++){
  const spans=buckets[j].sort((a,b)=>a.a-b.a);
  for(let i=0;i<spans.length;i++){
   let {a,b,first,last}=spans[i];
   while(i+1<spans.length&&spans[i+1].a<=b+.01){
    const s=spans[++i];
    if(s.b>b){b=s.b;last=s.last}
   }
   if(transpose){edge(a,j+.5,first);edge(b,j+.5,last)}
   else{
    edge(j+.5,a,first);edge(j+.5,b,last);
    count+=Math.ceil(b-.5)-Math.ceil(a-.5);
    for(let y=max(0,Math.ceil(a-.5));y<min(height,b-.5);y++)both+=mask[y*width+j]
   }
  }
 }
 return [both,count]
}
function polish(src,diameter,a){
 if(!a?.detected||a.stones?.length||a.multiple||a.busy||!a.camera||a.rimAlpha||
    ['rope','twist','double'].includes(a.style)||!Number.isFinite(a.tilt))return a;
 const obs=surface(src,false,a.metal,true)||surface(src,true,a.metal);
 if(!obs||!obs.bore)return a;
 const {mask,w,h}=obs,distance=distanceField(mask,w,h);
 const area=mask.reduce((s,v)=>s+v,0);
 const {width,thickness,tilt,bandAngle,az=0,camera}=a;
 const scale=camera.scale*w,size=6+controls*2;
 if(![diameter,width,thickness,tilt,bandAngle,az,scale,camera.x,camera.y].every(Number.isFinite)||
    width<1.2||scale<1||thickness<.9||diameter<10||diameter>35)return a;
 const parameters=new Float64Array(size);
 const limits=[1,1,1,1,1,min(.65,.42*thickness)];
 function model(){
  const p=parameters,curve=p.subarray(6,6+controls);
  return {style:a.style,profile:a.profile,bare:true,gems:[],diameter,width,outline:a.outline,
   dx:camera.x*w+scale*p[0],dy:camera.y*h+scale*p[1],scale:scale*(1+.08*p[2]),
   roll:bandAngle+.1*p[3],tilt:clamp(tilt+.1*p[4],0,1.4),az,
   thickness:clamp(thickness+p[5],.9,min(8,.21*diameter)),
   nestCurve:row(128,i=>clamp((a.curve?.[i]||0)+sample(curve,i*controls/128),-6,6)),
   widthCurve:row(controls,i=>clamp(1+p[6+controls+i]/width,.5,1.9))}
 }
 let best,initial=0,score=0;
 for(let pass=0;pass<=8;pass++){
  const m=model(),mesh=geometry(m);
  const gram=new Float64Array(size*size),rhs=new Float64Array(size);
  const idx=[0,1,2,3,4,5,0,0,0,0],vec=new Float64Array(10);
  function edge(x,y,v){
   if(x<2||y<2||x>=w-2||y>=h-2)return;
   const i=(x-.5|0)+(y-.5|0)*w;
   const s=(x-.5)%1,t=(y-.5)%1;
   const D=distance[i],E=distance[i+1],F=distance[i+w],G=distance[i+w+1];
   const err=((1-t)*(D+(E-D)*s)+t*(F+(G-F)*s))/scale;
   const nx=(distance[i+1]-distance[i-1]+distance[i+w+1]-distance[i+w-1])*.25;
   const ny=(distance[i+w]-distance[i-w]+distance[i+w+1]-distance[i-w+1])*.25;
   const len=Math.hypot(nx,ny);
   if(len<.25)return;
   const gx=nx/len,gy=ny/len;
   const shift=(gx*v.bx+gy*v.by)/scale;
   vec[0]=gx;vec[1]=gy;vec[2]=.08*(gx*(x-m.dx)+gy*(y-m.dy))/m.scale;
   vec[3]=.1*(gy*(x-m.dx)-gx*(y-m.dy))/scale;
   vec[4]=.1*(gx*v.tx+gy*v.ty)/scale;vec[5]=(gx*v.rx+gy*v.ry)/scale;
   const u=v.i*controls/stations,k=Math.floor(u),q=u-k;
   idx[6]=6+k;idx[7]=6+(k+1)%controls;idx[8]=idx[6]+controls;idx[9]=idx[7]+controls;
   vec[6]=shift*(1-q);vec[7]=shift*q;vec[8]=vec[6]*v.half;vec[9]=vec[7]*v.half;
   const weight=min(1,(pass<3?1.25:.52)/(abs(err)||1));
   for(let j=0;j<10;j++){
    const n=idx[j],f=weight*vec[j];
    rhs[n]-=f*err;
    for(let l=0;l<10;l++)gram[n*size+idx[l]]+=f*vec[l]
   }
  }
  const [both,count]=silhouette(mesh,w,h,false,edge,mask);
  const iou=both/(area+count-both);
  if(!pass){
   initial=iou;
   if(initial<.5||initial>.992)return a
  }
  if(iou>score){score=iou;best=m}
  if(pass===8||iou<score-.05)break;
  silhouette(mesh,w,h,true,edge,mask);
  // Smooth periodic controls around the circumference. Penalize changes
  // in unsupported regions rather than copying the face to the back.
  const delta=new Float64Array(size);
  const custom=pass>=2&&score<.972;
  const n=custom?size:6;
  for(let sweep=0;sweep<18;sweep++)for(let j=0;j<n;j++){
   const local=j>=6,position=j<6+controls;
   const reg=local?.15:j===5?3:.65;
   let total=rhs[j]-parameters[j]*reg,diag=gram[j*size+j]+reg+.45;
   for(let k=0;k<n;k++)if(k!==j)total-=gram[j*size+k]*delta[k];
   if(local){
    const start=position?6:6+controls;
    const lam=pass<4?1.45:.42;
    for(const dir of [-1,1]){
     const k=start+(j-start+dir+controls)%controls;
     total+=lam*(parameters[k]+delta[k]-parameters[j]);diag+=lam
    }
   }
   const limit=limits[j]??(position?2.6:width*.9);
   delta[j]=clamp(parameters[j]+total/diag,-limit,limit)-parameters[j]
  }
  for(let j=0;j<n;j++)parameters[j]+=.86*delta[j]
 }
 if(!best||score<initial+.001||score<.70)return a;
 const clean=v=>+v.toFixed(3)||0;
 const changed=best.widthCurve.some(v=>abs(v-1)>.006)||best.nestCurve.some((v,i)=>abs(v-(a.curve?.[i]||0))>.012);
 return {...a,thickness:+best.thickness.toFixed(2),tilt:best.tilt,bandAngle:best.roll,
  camera:{scale:best.scale/w,x:best.dx/w,y:best.dy/h},
  curve:changed?best.nestCurve.map(clean):a.curve,widthCurve:changed?best.widthCurve.map(clean):undefined,
  checkBand:a.checkBand||score<.91}
}

window.BandContour={fit,polish,neutralMetal};
})();
