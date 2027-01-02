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
   if(luma[i]>148&&data[4*i+3]>245&&data[4*i]-data[4*i+2]>10)warm++
  }else if(fg[i]&&diff[i]>32){
   foreground++;
   if(chroma[i]<20)neutral++
  }
 }
 if(warm<background*.86||foreground<n*.013||neutral<foreground*.84)return;
 return fg.map((_,i)=>+(data[4*i+3]>110&&chroma[i]<23&&data[4*i]-data[4*i+2]<8))
}
function surface(src,soft=false,alloy,fine=false,suppliedMask){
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
 const cast=!suppliedMask&&!soft&&neutralMetal(src);
 const mask=suppliedMask||close(cast||fg.map((p,i)=>+(data[i*4+3]>110&&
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
 // A broad band seen from above can project farther in the direction
 // of the finger than across it. Its metal then has the wrong major axis.
 // Use the opening when the two axes strongly disagree and the opening
 // is large enough to provide an independent direction.
 const outside=principalAxis(body,w);
 const inside=hole?.size>n*.065&&hole.size>body.size*.42?principalAxis(hole,w):outside;
 const axis=abs(sin(outside-inside))>.76?inside:outside,cs=cos(axis),sn=sin(axis);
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
 // At high elevation the opening approaches a circle. Only accept that
 // aspect ratio when there is a substantial, curved interior boundary.
 const steep=hole&&hole.size>n*.04&&hole.density>.42&&hole.density<.91;
 if(span<58||bottom-top>span*(steep?1.09:.94)||colour>body.size*.075)return;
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
 const bore=open.length>=columns*.22&&hole?.size>body.size*.029;
 // A closed-looking front view must be long, continuous, visibly
 // shaped and narrow. Do not wrap an arbitrary block into a ring.
 if(!bore){
  const widths=centre.map(([t,b])=>b-t+1),line=centre.map(([t,b])=>(t+b)*.5);
  // A wide wave viewed almost edge-on can hide the whole opening.
  // Require variation in both edges, a curved centre and tapering ends.
  // Uniform badges and straight strips are deliberately left for cropping.
  const curve=max(...line)-min(...line),variation=max(...widths)-min(...widths);
  const tapers=[sections.slice(0,3),sections.slice(-3)].every(end=>end.some(([t,b])=>b>t&&b-t<base*.85));
  const wide=curve>.048*span&&variation>.11*span&&tapers&&bottom-top<span*.65;
  if(max(...widths)>min(...widths)*3.9||hole?.size>n*.01||base>span*(wide ? .52 : .32)||min(...widths)<.035*span||
   max(...widths)>(wide ? .63 : .48)*span||curve<.054*span&&variation<span*.07&&
   !(curve>.021*span&&variation>.048*span&&tapers))return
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
// Measure the colour of high-contrast pixels in the metal, not the
// background. A beige tabletop can otherwise turn silver into gold.
function bandColour(src,a){
 if(!src.diff||src.noise>11)return a.metal;
 const {n,hue,chroma,data,diff}=src;
 let warm=0,rose=0,neutral=0,count=0;
 for(let i=0;i<n;i+=2){
  if(data[4*i+3]<175||diff[i]<max(34,src.noise*4))continue;
  count++;
  if(chroma[i]<22){neutral++;continue}
  if(chroma[i]>39&&hue[i]>4&&hue[i]<59){
   warm++;
   if(hue[i]<28)rose++
  }
 }
 if(count<n*.008)return a.metal;
 if(neutral>count*.86&&['yellow','rose','red'].includes(a.metal)&&neutralMetal(src))return 'silver';
 if(warm>count*.54&&rose>warm*.72)return 'rose';
 return a.metal
}
// A soft drop shadow can differ from the paper as much as the metal.
// Keep abrupt local transitions and material colour rather than adding
// the whole shadow. On cream paper a white glint loses the paper's tint.
// A long soft shadow may be larger than the ring. Trust the smaller
// candidate only when real colour transitions support its perimeter.
function edgeSupport({w,h,data},mask){
 let n=0,strong=0;
 for(let y=2;y<h-2;y++)for(let i=y*w+2;i<(y+1)*w-2;i++){
  if(!mask[i])continue;
  const d=mask[i+1]-mask[i-1]+w*(mask[i+w]-mask[i-w]);
  if(!d)continue;
  n++;
  let best=0;
  for(let c=0;c<3;c++){
   const k=4*i+c;
   best=max(best,abs(data[k-8*d]-data[k+4*d]),abs(data[k-4*d]-data[k+8*d]))
  }
  if(best>26)strong++
 }
 return strong/max(1,n)
}
function recoverSurface(src,alloy,prior){
 const {w,h,n,diff,noise,luma,data,chroma}=src;
 if(!diff||noise>11||min(w,h)<80||prior?.rectangular)return prior;
 let rough=0,light=0,cast=0,count=0;
 for(let y=1;y<h-1;y+=2)for(let x=1;x<w-1;x+=2){
  if(x>w*.04&&x<w*.96&&y>h*.04&&y<h*.96)continue;
  const i=x+w*y;
  if(data[i*4+3]<235)return prior;
  rough+=abs(diff[i]-diff[i-1]);light+=luma[i];cast+=data[i*4]-data[i*4+2];count++
 }
 rough/=count;cast/=count;light/=count;
 if(rough>5||light<155||!count)return prior;
 const raw=new Uint8Array(n),threshold=max(cast>10?17:12,rough*7),cool=cast>1.5&&alloy!=='yellow'&&alloy!=='rose'&&alloy!=='red';
 let evidence=0;
 for(let i=w+1;i<n-w-1;i++){
  const d=diff[i],tint=data[i*4]-data[i*4+2];
  if(d>85||d>threshold+min(diff[i-1],diff[i+1],diff[i-w],diff[i+w])||
     cool&&chroma[i]<20&&tint<(cast<10?-1:min(6,cast*.38-2))&&(noise<4||luma[i]<245||tint<0)||
     tint>cast+48||
     luma[i]>251&&chroma[i]<3&&noise<4&&(light<226||cast>4.2&&light<249)){
   raw[i]=1;evidence++
  }
 }
 if(evidence<.02*n||evidence>.55*n)return prior;
 const mask=window.PhotoRegions.close(raw,w,h,max(3,round(min(w,h)*.015)));
 if(prior?.bore){
  // Only expand into white reflections or well separated metal, and
  // avoid repeating the component fit for nearly identical contours.
  let gain=0,loss=0,support=0,metal=0,area=0;
  for(let i=0;i<n;i++){
   if(prior.mask[i]){
    area++;
    if(!mask[i]){
     loss++;
     if(data[4*i+2]>data[4*i]+2)metal++
    }
   }
   else if(mask[i]){
    gain++;
    if(luma[i]>247&&chroma[i]<15||data[4*i+2]>data[4*i]+1||diff[i]>44)support++
   }
  }
  const limit=noise>4&&support>.85*gain ? .46 : .35;
  if(gain+loss<.031*area||gain>limit*area||gain>loss&&support<.54*gain||
     loss>gain&&metal>.30*loss)return prior
 }
 const obs=surface(src,false,alloy,true,mask);
 if(!obs?.bore)return prior;
 if(prior?.mask){
  let either=0,both=0;
  for(let i=0;i<n;i++){either+=obs.mask[i]|prior.mask[i];both+=obs.mask[i]&prior.mask[i]}
  if(both>.965*either)return prior;
  if(both<.56*either){
   if(both<.16*either||edgeSupport(src,obs.mask)<max(.56,edgeSupport(src,prior.mask)+.18))return prior;
   obs.shadow=true
  }
 }
 return obs
}

// JPEG compression can spread the colour of a bright edge onto an
// adjacent background pixel. Compare local contrast on both sides of
// the boundary. Only move a fringe by one pixel where the interior and
// exterior really differ. Both edges stay independent of the 3D model.
function refineMask(src,obs){
 if(!obs?.bore||obs.span<155)return obs;
 const {w,h,data}=src,mask=obs.mask,copy=mask.slice();
 for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
  const i=y*w+x,k=mask[i];
  const dx=mask[i+1]-mask[i-1],dy=mask[i+w]-mask[i-w];
  if(!dx&&!dy)continue;
  const j=dx+w*dy;
  if(!mask[i+j]||mask[i-j]||!mask[i+2*j]||mask[i-2*j])continue;
  let contrast=0,dot=0,outer=0;
  for(let c=0;c<3;c++){
   const p=i*4+c;
   const a=data[p-8*j],b=data[p+8*j]-a;
   contrast+=b*b;dot+=b*(data[p]-a);
   outer+=(data[p-12*j]-a)**2
  }
  if(contrast<max(750,25*outer))continue;
  if(k&&dot<.35*contrast)copy[i]=0;
  if(!k&&dot>.68*contrast)copy[i]=1
 }
 return {...obs,mask:copy}
}

function readSurface(src,alloy,fine=false){
 const obs=recoverSurface(src,alloy,surface(src,false,alloy,fine)||surface(src,true,alloy));
 return fine?refineMask(src,obs):obs
}
function fit(src,diameter,a){
 if(a.multiple||a.stones?.length||a.busy||a.rimAlpha||!Number.isFinite(diameter)||diameter<10||diameter>35)return;
 const obs=readSurface(src,a.metal);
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
 const divided=['double','rope','twist'].includes(a.style);
 // A single shoulder crossing the far edge can look like a twist from
 // a shallow angle. Keep an actual divided band unless the proposed rail
 // shape has a poor fit and an independent single sweep matches the photo.
 const ambiguous=a.style==='twist'&&bore&&a.checkBand&&a.fitError>.027&&height/span<.34;
 if(divided&&!ambiguous&&(!bore||!a.checkBand||!obs.shadow&&(a.style!=='double'||a.fitError<.017&&a.metal!=='silver')))return;
 if(a.camera&&a.tilt!=null&&!divided){
  const dx=a.camera.x*w-x,dy=a.camera.y*h-y;
  const m={...plain,style:a.style,profile:a.profile,thickness:a.thickness,width:a.width,
   outline:a.outline,nestCurve:a.curve,scale:a.camera.scale*w,tilt:a.tilt,
   roll:a.bandAngle-axis,az:a.az||0,dx:dx*cs+dy*sn,dy:dy*cs-dx*sn};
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
 if(best.score>prior*.92||(!bore&&!m.nestCurve))return;
 if(ambiguous&&(best.score>.017||!m.nestCurve))return;
 if(ambiguous||best.score>.021){
  // A shallow view may hide most of the opening. Accept a wider band
  // only when the projected solid closely matches the entire foreground.
  if(!ambiguous&&(best.score>.04||a.camera||!bore||height/span>.30||mm/span<.12))return;
  const pose={...m,roll:axis+m.roll,dx:x+m.dx*cs-m.dy*sn,dy:y+m.dy*cs+m.dx*sn,
   widthCurve:row(controls,()=>1)};
  const [both,count]=silhouette(geometry(pose),w,h,false,()=>{},obs.mask);
  const union=obs.mask.reduce((p,q)=>p+q,0)+count-both;
  if(both<(ambiguous ? .82 : .80)*union||edgeSupport(src,obs.mask)<.53)return
 }
 if(prior<.04&&m.nestCurve&&a.camera&&!divided&&!a.curve&&m.style==='classic'&&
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
   const radial=(r-m.diameter/2)/section.thickness;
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
function edgeFunction(w,h,distance,m,scale,pass,gram,rhs,view,balance){
  const size=rhs.length,start=size-2*controls-8,cols=12,cam=5*view;
  const idx=[cam,cam+1,cam+2,cam+3,cam+4,start-1,0,0,0,0,0,0],vec=new Float64Array(cols);
  return function edge(x,y,v){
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
   idx[6]=start+k;idx[7]=start+(k+1)%controls;idx[8]=idx[6]+controls;idx[9]=idx[7]+controls;
   vec[6]=shift*(1-q);vec[7]=shift*q;vec[8]=vec[6]*v.half;vec[9]=vec[7]*v.half;
   const at=v.i*8/stations,station=Math.floor(at),r=(at-station)**2*(3-2*(at-station));
   idx[10]=start+2*controls+station;idx[11]=start+2*controls+(station+1)%8;
   vec[10]=vec[5]*(1-r);vec[11]=vec[5]*r;
   const weight=balance*min(1,(pass<3?1.25:.52)/(abs(err)||1));
   for(let j=0;j<cols;j++){
    const n=idx[j],f=weight*vec[j];
    rhs[n]-=f*err;
    for(let l=0;l<cols;l++)gram[n*size+idx[l]]+=f*vec[l]
   }
  }
}
// The signed distance supplies a measurement along the edge normal. Solve the
// small damped system jointly: at a shoulder, magnification and wall gauge
// are closely coupled, and moving either alone can explain the same pixel.
function solve(G,b){
 const n=b.length;
 for(let i=0;i<n;i++){
  const u=i*n;
  for(let j=0;j<=i;j++){
   const v=j*n;
   let x=G[u+j];
   for(let k=0;k<j;k++)x-=G[u+k]*G[v+k];
   G[u+j]=i===j?Math.sqrt(max(.001,x)):x/G[v+j]
  }
  for(let j=0;j<i;j++)b[i]-=G[u+j]*b[j];
  b[i]/=G[u+i]
 }
 for(let i=n-1;i>=0;i--){
  for(let j=i+1;j<n;j++)b[i]-=G[j*n+i]*b[j];
  b[i]/=G[i*n+i]
 }
 return b
}
function polish(src,diameter,a){
 if(!a?.detected||a.stones?.length||a.multiple||a.busy||!a.camera||a.rimAlpha||
    ['rope','twist','double'].includes(a.style)||!Number.isFinite(a.tilt))return a;
 const {width,thickness,tilt,bandAngle,az=0,camera}=a;
 const scale=camera.scale*src.w;
 if(![diameter,width,thickness,tilt,bandAngle,az,scale,camera.x,camera.y].every(Number.isFinite)||
    width<1.2||scale<1||thickness<.9||diameter<10||diameter>35)return a;
 const obs=readSurface(src,a.metal,true);
 // The outside edges still constrain a low-angle sculpted band.
 // Keep the viewing angle and gauge fixed where the bore is hidden.
 if(!obs?.mask||!obs.bore&&(!a.fittedContour||!a.curve))return a;
 const {mask,w,h,span}=obs,distance=distanceField(mask,w,h);
 const area=mask.reduce((s,v)=>s+v,0);
 const start=6,spread=start+controls,wall=spread+controls,size=wall+8;
 const p=new Float64Array(size),gram=new Float64Array(size*size),rhs=new Float64Array(size);
 const cap=[1.6,1.6,1.7,2,1.8,min(1.25,thickness*.54)];
 function model(){
  const curve=p.subarray(start,spread),T=hundredths(clamp(thickness+p[5],.9,min(8,.25*diameter)));
  return {style:a.style,profile:a.profile,bare:true,gems:[],diameter,width,outline:a.outline,
   dx:camera.x*w+scale*p[0],dy:camera.y*h+scale*p[1],scale:scale*(1+.08*p[2]),
   roll:bandAngle+.1*p[3],tilt:clamp(tilt+.1*p[4],0,1.48),az,thickness:T,
   zones:{width:Array(8).fill(null),thickness:row(8,i=>hundredths(clamp(T+p[wall+i],.9,8)))},
   nestCurve:row(128,i=>rounded(clamp((a.curve?.[i]||0)+sample(curve,i*controls/128),-6,6))),
   widthCurve:row(controls,i=>rounded(clamp(1+p[spread+i]/width,.5,1.9)))}
 }
 const initial=model(),band=window.bandSweep(initial,0);
 const natural=row(controls,i=>band.at(i*tau/controls));
 const heights=natural.map(f=>f.sweep),breadths=natural.map(f=>f.breadth);
 // A single projection leaves the depth ambiguous. A weak gauge
 // prior prevents a broad shoulder from inflating the whole shank.
 const gauge=clamp(.085*diameter+.085*(width-3),1.15,2.5);
 function smooth(start,values,ratio,lambda){
  const n=values.length;
  for(let i=0;i<n;i++){
   const L=(i+n-1)%n,R=(i+1)%n;
   const index=[L,i,R],v=[ratio[L],-2*ratio[i],ratio[R]];
   let d=values[L]-2*values[i]+values[R];
   for(let j=0;j<3;j++)d+=v[j]*p[start+index[j]];
   for(let j=0;j<3;j++){
    const k=start+index[j];
    rhs[k]-=lambda*v[j]*d;
    for(let l=0;l<3;l++)gram[k*size+start+index[l]]+=lambda*v[j]*v[l]
   }
  }
 }
 const unit=row(controls,()=>1),ratio=breadths.map(x=>x/width);
 let best,baseline=0,score=0,merit=-Infinity;
 const saved=p.slice();
 let damping=1;
 for(let pass=0;pass<=10;pass++){
  const m=pass?model():initial,mesh=geometry(m);
  gram.fill(0);rhs.fill(0);
  const edge=edgeFunction(w,h,distance,m,scale,pass,gram,rhs,0,320/span);
  const [both,count]=silhouette(mesh,w,h,false,edge,mask);
  const iou=both/(area+count-both);
  if(!pass){
   baseline=iou;
   if(iou<.48)return {...a,checkBand:true};
   if(iou>.994)return a
  }
  const custom=!!a.curve||baseline<.944;
  const broad=custom&&['classic','taper','flow','wave','melt','tide','pebble','chevron'].includes(a.style);
  const prior=broad?.007*(m.thickness-gauge)**2:0;
  if(iou-prior>merit){score=iou;best=m;merit=iou-prior;saved.set(p)}
  // When an edge jumps to the other shoulder, backtrack to the best
  // projection. Smaller steps let the local controls refine that edge
  // without permanently shifting the camera away from the photo.
  else if(iou<score-.012&&score<.945&&pass<8){
   p.set(saved);damping=max(.28,damping*.55);continue
  }
  if(pass===10||iou<score-.072||!custom&&pass>=3&&score>.971||score>.995)break;
  silhouette(mesh,w,h,true,edge,mask);
  // Regularise the curvature of the finished band instead of repeatedly
  // smoothing an edit to an already wavy estimate. The periodic stencil
  // leaves long bends free to move and bridges occluded sections.
  const free=pass>=2&&(custom||score<.962),walls=pass>=4&&broad;
  const strength=pass<4?3.8:pass<7?1.5:.65;
  if(free){
   smooth(start,heights,unit,strength);
   smooth(spread,breadths,ratio,.62*strength)
  }
  if(walls)smooth(wall,Array(8).fill(0),unit,1.2);
  for(let i=0;i<size;i++){
   const reg=i<5?.16:i===5?broad?.28:3:i<wall?.075:3;
   const lock=(!obs.bore&&(i===4||i===5||i>=wall))||(i>=wall?!walls:i>=start&&!free);
   gram[i*size+i]+=lock?1e7:reg+(pass<3?.6:.16);
   rhs[i]-=reg*p[i]
  }
  if(broad&&free){
   gram[5*size+5]+=4.8;rhs[5]+=4.8*(gauge-thickness-p[5])
  }
  const delta=solve(gram,rhs);
  for(let j=0;j<size;j++){
   const limit=cap[j]??(j<spread?3:j<wall?width*.9:.44);
   p[j]=clamp(p[j]+.82*damping*delta[j],-limit,limit)
  }
 }
 if(!best||score<baseline+.001||score<.70)return baseline<.90?{...a,checkBand:true}:a;
 const changed=best.widthCurve.some(v=>abs(v-1)>.006)||best.nestCurve.some((v,i)=>abs(v-(a.curve?.[i]||0))>.012);
 const walls=best.zones.thickness;
 return {...a,thickness:best.thickness,tilt:best.tilt,bandAngle:best.roll,
  camera:{scale:best.scale/w,x:best.dx/w,y:best.dy/h},
  curve:changed?best.nestCurve:a.curve,widthCurve:changed?best.widthCurve:undefined,
  wall:max(...walls)-min(...walls)>.065?walls.map(t=>rounded(t/best.thickness)):undefined,
  checkBand:a.checkBand||score<.93}
}
// Two or three photographs constrain one swept ring. Each camera gets its own
// translation, magnification, roll and elevation. The known turn is around
// the bore; changing roll in an image editor does not reveal another side.
const rounded=v=>+v.toFixed(3)||0;
const hundredths=v=>+v.toFixed(2)||0;
const reject=reason=>({ok:false,reason});
function* fitViews(input,diameter,options={}){
 const {turn=0,lockThickness=false,lockWidth=false}=options;
 if(!Number.isFinite(diameter)||diameter<10||diameter>35||!Number.isFinite(turn)||abs(turn)>180||
    !Array.isArray(input)||![2,3].includes(input.length))return reject('input');
 const data=input.map(frame=>frame.a),a=data[0];
 const turns=[0,turn,options.thirdTurn];
 if(data.length===3&&(!Number.isFinite(turns[2])||abs(turns[2])>180))return reject('input');
 for(const v of data){
  if(!v?.detected||v.stones?.length||v.busy||v.rimAlpha||v.checkHead&&!v.fittedContour||v.multiple||v.unclear||
     !v.camera||!['classic','taper','wave','flow','melt','tide','pebble','chevron'].includes(v.style)||
     ![v.camera.x,v.camera.y,v.camera.scale,v.width,v.thickness,v.tilt,v.bandAngle,v.az??0].every(Number.isFinite)||
     v.camera.scale<=0||v.width<1.2||v.width>30||v.thickness<.9||v.thickness>8||
     v.tilt<.08||v.tilt>1.43)return reject('unsupported')
 }
 for(let i=1;i<data.length;i++)for(let j=0;j<i;j++){
  if(abs(sin((turns[i]-turns[j])*PI/360))<.13&&abs(data[i].tilt-data[j].tilt)<.135)return reject('separation')
 }
 const obs=[];
 for(const {src,a:v} of input){
  if(!src||src.w<80||src.h<80||src.w*src.h>1024*1024)return reject('input');
  const o=readSurface(src,v.metal,true);
  if(!o?.bore||o.span<105||o.span/(v.camera.scale*o.w)<diameter*.80||
    o.span/(v.camera.scale*o.w)>diameter*1.8)return reject('opening');
  o.area=o.mask.reduce((p,q)=>p+q,0);
  o.distance=distanceField(o.mask,o.w,o.h);
  obs.push(o)
 }
 for(let i=1;i<obs.length;i++)for(let j=0;j<i;j++){
  if(obs[i].metal!==obs[j].metal&&data[i].metal!==data[j].metal)return reject('mismatch');
  if(obs[i].w!==obs[j].w||obs[i].h!==obs[j].h)continue;
  let different=0;
  for(let k=0;k<obs[i].mask.length;k++)different+=obs[i].mask[k]^obs[j].mask[k];
  if(different<min(obs[i].area,obs[j].area)*.015)return reject('separation')
 }
 yield;
 // Keep measured gauge and breadth independent of pose. Eight bounded
 // wall stations use the existing editor and stock volume integration.
 const gauge=data.length*5,shapeStart=gauge+1,wallStart=shapeStart+controls*2,size=wallStart+8;
 const p=new Float64Array(size),{width,thickness}=a;
 const pose=data.map((v,i)=>({
  dx:v.camera.x*obs[i].w,dy:v.camera.y*obs[i].h,scale:v.camera.scale*obs[i].w,
  roll:v.bandAngle,tilt:v.tilt,az:(a.az||0)+turns[i]*PI/180
 }));
 const currentWidth=a.widthCurve||row(controls,()=>1);
 const initialWall=(!lockThickness&&a.wall)||row(8,()=>1);
 function build(){
  const curve=p.subarray(shapeStart,shapeStart+controls);
  const T=hundredths(clamp(thickness+p[gauge],.9,min(8,diameter*.25)));
  const walls=initialWall.map((x,i)=>hundredths(clamp(T*x+p[wallStart+i],.9,8)));
  const model={diameter,width,thickness:T,bare:true,gems:[],profile:a.profile,style:a.style,outline:a.outline,
   zones:{thickness:walls,width:Array(8).fill(null)},
   nestCurve:row(128,i=>rounded(clamp((a.curve?.[i]||0)+sample(curve,i*controls/128),-6,6))),
   widthCurve:currentWidth.map((x,i)=>rounded(clamp(x+p[shapeStart+controls+i]/width,.5,1.9)))};
  return pose.map((v,i)=>{
   const k=i*5;
   return {...model,az:v.az,dx:v.dx+v.scale*p[k],dy:v.dy+v.scale*p[k+1],
    scale:v.scale*(1+.08*p[k+2]),roll:v.roll+.1*p[k+3],tilt:clamp(v.tilt+.1*p[k+4],.065,1.48)}
  })
 }
 function measure(m,i,system,pass){
  const {mask,w,h,distance,area,span}=obs[i],mesh=geometry(m);
  const edge=system?edgeFunction(w,h,distance,m,pose[i].scale,pass,system.gram,system.rhs,i,320/span):()=>{};
  const [both,count]=silhouette(mesh,w,h,false,edge,mask);
  if(system)silhouette(mesh,w,h,true,edge,mask);
  return both/(area+count-both)
 }
 // The principal axis is only defined modulo 180 degrees. Test both
 // orientations before solving, without reflecting the ring itself.
 const start=build(),before=[measure(start[0],0)];
 for(let i=1;i<data.length;i++){
  const normal=measure(start[i],i);
  const inverted=measure({...start[i],roll:start[i].roll+PI},i);
  if(inverted>normal+.025)pose[i].roll+=PI;
  before.push(max(normal,inverted))
 }
 if(before[0]<.67||min(...before)<.34)return reject('mismatch');
 let best,score=-1;
 const merit=pair=>.72*pair.reduce((a,b)=>a+b,0)/pair.length+.28*min(...pair);
 // First register the two views rigidly. Only then allow measured edges
 // to change the model. High elevation exposes more radial thickness.
 const system={gram:new Float64Array(size*size),rhs:new Float64Array(size)};
 const {gram,rhs}=system;
 for(let pass=0;pass<=12;pass++){
  yield;
  gram.fill(0);rhs.fill(0);
  const models=build();
  const pair=models.map((m,i)=>measure(m,i,system,pass));
  if(pass===3&&min(...pair)<.59)return reject('mismatch');
  if(merit(pair)>score&&pair[0]>=before[0]-.032){
   best={models,pair};score=merit(pair)
  }
  if(pass===12||min(...pair)>.992)break;
  const active=pass<3?gauge:pass<7?wallStart:size;
  const delta=new Float64Array(active);
  for(let iteration=0;iteration<19;iteration++)for(let j=0;j<active;j++){
   const wall=j>=wallStart,local=j>=shapeStart,spread=local&&!wall&&j>=shapeStart+controls;
   if((j===gauge||wall)&&lockThickness||spread&&lockWidth)continue;
   const limit=j<gauge?[1.75,1.75,1.65,2.7,2.1][j%5]:
    j===gauge?min(.85,.48*thickness):wall?min(.55,thickness*.32):spread?width*.60:2.4;
   const reg=j<gauge?(j%5===4?2:1):j===gauge?2:wall?2.9:.31;
   let g=rhs[j]-reg*p[j],diag=gram[j*size+j]+reg+.6;
   for(let k=0;k<active;k++)if(k!==j)g-=gram[j*size+k]*delta[k];
   if(local){
    const start=wall?wallStart:shapeStart+(spread?controls:0),n=wall?8:controls;
    const lambda=wall?1.9:pass<7?2.5:.96;
    for(const sign of [-1,1]){
     const k=start+(j-start+n+sign)%n;
     g+=lambda*(p[k]+delta[k]-p[j]);diag+=lambda
    }
   }
   delta[j]=clamp(p[j]+g/diag,-limit,limit)-p[j]
  }
  for(let j=0;j<active;j++)p[j]+=.84*delta[j]
 }
 if(!best||min(...best.pair)<.865||best.pair.slice(1).some((r,i)=>r<before[i+1]-.024)||
    best.pair[0]<before[0]-.032||score<merit(before)-.001)return reject('mismatch');
 const {models,pair:after}=best;
 if(abs(turn)<15&&abs(models[0].tilt-models[1].tilt)<.13)return reject('separation');
 const ring=models[0];
 const wall=ring.zones.thickness.map(t=>rounded(t/ring.thickness));
 const views=data.map((v,i)=>{
  const m=models[i],o=obs[i];
  const out={...v,style:a.style,profile:a.profile,outline:a.outline?.slice(),width,
   curve:m.nestCurve.slice(),widthCurve:m.widthCurve.slice(),thickness:m.thickness,
   wall:wall.some(v=>v!==1)?wall.slice():undefined,
   tilt:m.tilt,az:m.az,bandAngle:atan2(sin(m.roll),cos(m.roll)),
   camera:{scale:m.scale/o.w,x:m.dx/o.w,y:m.dy/o.h},fittedContour:true,checkBand:after[i]<.93};
  delete out.scaleBase;
  return out
 });
 return {ok:true,views,before,after}
}
function combine(...args){
 const job=fitViews(...args);
 let step;
 do{step=job.next()}while(!step.done);
 return step.value
}
// Give mobile browsers a paint and cancellation opportunity between passes.
async function combineAsync(input,diameter,options,current){
 const job=fitViews(input,diameter,options);
 while(current()){
  const step=job.next();
  if(step.done)return step.value;
  await new Promise(resolve=>setTimeout(resolve,0))
 }
 return reject('cancelled')
}

// The correction handle belongs to an exposed strip, including the lower
// edge of the far side. A hidden strip cannot win a hit test through it.
function editEdges(cfg,pose,w,h){
 const {camera,az=0,elev=0,roll=0}=pose;
 const mesh=geometry({...cfg,widthCurve:cfg.widthCurve||row(controls,()=>1),az,roll,tilt:elev,
  dx:camera.x*w,dy:camera.y*h,scale:camera.scale*w});
 const points=[],mask=new Uint8Array(w*h);
 function add(x,y,v){
  if(x>=0&&x<=w&&y>=0&&y<=h)
   points.push({x,y,turn:v.i/stations,bx:v.bx,by:v.by,half:v.half})
 }
 silhouette(mesh,w,h,false,add,mask);
 silhouette(mesh,w,h,true,add,mask);
 return points
}

window.BandContour={editEdges,bandColour,readSurface,fit,polish,neutralMetal,combine,combineAsync};
})();
