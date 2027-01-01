// A paired pear has two different faces with converging tips. Fit the visible
// girdles together in the rim's coordinate frame, including achromatic faces.
(() => {
  'use strict';
  const {PI,cos,sin,sqrt,min,max,abs,round} = Math;
  const outline = Array.from({length:48},(_,i)=>{
    const t=2*PI*(i+.5)/48, v=cos(t);
    const u=v>-.26?sin((1-v)*PI/2.52):sqrt(max(0,1-((v+.26)/.74)**2));
    return [Math.sign(sin(t))*u,v];
  });
  const oval=outline.map(([u,v])=>[Math.sign(u)*sqrt(1-v*v),v]);
  const square=oval.map(([u,v])=>[u/max(abs(u),abs(v)),v/max(abs(u),abs(v))]);
  window.referencePair = function(src,rim) {
    if(!rim || !(rim.rx>=36)) return null;
    const {w,h,luma,chroma,data}=src, {rx:R,ry,axis=0,head}=rim;
    // Suppress saturated metal relative to clear facets and cap glare.
    const field=new Float32Array(w*h);
    for(let i=0;i<field.length;i++) field[i]=max(0,min(200,luma[i]-chroma[i]));
    const index=(x,y)=>round(x)+round(y)*w;
    const along=head?(head.x-rim.cx)*cos(axis)+(head.y-rim.cy)*sin(axis):0;
    const across=head?(head.y-rim.cy)*cos(axis)-(head.x-rim.cx)*sin(axis):0;
    const dirs=abs(across)>ry*.4?[Math.sign(across)]:[1,-1];
    let winner=null;
    for(const dir of dirs) {
      let best=null;
      const a=axis+(dir<0?PI:0), c=cos(a),s=sin(a);
      const baseX=max(-R*.18,min(R*.18,along*dir)),baseY=abs(across)||ry+.1*R;
      // Compare face contrast with the signed jumps across each girdle.
      // Weight the taper separately, so the tips need image support too.
      function score(x,y,r,t,ratio,gap,profile=outline) {
        const z=ratio*r;
        const tipGap=gap-ratio*sin(t);
        if(r<8 || profile===outline && (ratio<1.27 || ratio>1.88 || t<.26 || t>.78 ||
          gap<.94 || gap>1.22 || tipGap<.03 || tipGap>.53))return;
        const pair=[];
        for(const side of [-1,1]) {
          const cx=rim.cx+(x+gap*r*side)*c-y*s, cy=rim.cy+(x+gap*r*side)*s+y*c;
          const turn=a+side*t-side*PI, ca=cos(turn),sa=sin(turn), angle=Math.atan2(sa,ca);
          let inside=0,border=0,outer=0;
          for(let k=0;k<profile.length;k++) {
            const uv=profile[k],u=uv[0],v=uv[1];
            const dx=ca*u*r+sa*v*z,dy=sa*u*r-ca*v*z;
            if(cx+dx*1.2<0||cx+dx*1.2>=w-1||cy+dy*1.2<0||cy+dy*1.2>=h-1)return;
            const inner=field[index(cx+.55*dx,cy+.55*dy)];
            const edge=field[index(cx+.9*dx,cy+.9*dy)];
            const out=field[index(cx+1.13*dx,cy+1.13*dy)];
            inside+=inner+edge;
            border+=edge-out;
            if(side*u<0 && v>0)outer+=edge-out;
          }
          pair.push({cx,cy,angle,inside:inside/96,border:border/48,outer:outer/12});
        }
        const [l,b]=pair, diff=l.inside-b.inside, polarity=Math.sign(diff);
        const value=(abs(diff)+polarity*(l.border-b.border+.26*(l.outer-b.outer)))*Math.pow(r/R,.35);
        if(profile!==outline)return value;
        if(polarity*l.border<7||polarity*b.border> -7)return;
        if(!best || value>best.value) best={value,pair,x,y,r,t,ratio,gap,diff};
      }
      // Coarse search followed by alternating position and shape refinement.
      for(const offset of [0,-.06,.06,-.12,.12,baseX/R])for(let j=-4;j<=4;j++)
        for(let k=0;k<6;k++)for(const tilt of [.4,.56])
          score(offset*R,baseY+j*R*.06,R*(.105+.035*k),tilt,1.45,1.04);
      if(!best || best.value<75) continue;
      for(const step of [.1,.04]){
        for(let k=0;k<2;k++){
          const b=best;
          for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(let f=-1;f<=1;f++)
            score(b.x+i*b.r*step,b.y+j*b.r*step,b.r*(1+f*step),b.t,b.ratio,b.gap);
          const m=best;
          for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let f=-1;f<=1;f++)
            score(m.x,m.y,m.r,m.t+i*step,m.ratio+j*step,m.gap+f*step);
        }
      }
      if(!winner || best.value>winner.value)winner={...best,score};
    }
    if(!winner || winner.value<114 || abs(winner.diff)<75)return null;
    const {pair,r,ratio,diff,score,x,y,t,gap}=winner;
    // Reject pairs explained just as well by round, oval or square faces.
    let rival=0;
    for(const profile of [oval,square])for(const f of [.81,.92,1,1.08])for(const v of [1,ratio*.89,ratio])
      rival=max(rival,score(x,y,r*f,t,v,gap/f,profile)||0);
    if(winner.value<1.10*rival)return null;
    // A round stone on a larger gold support can mimic the taper. Check
    // for a continuous circular girdle around the brighter measured face,
    // letting its centre move independently of the pair.
    const bright=pair[diff>0?0:1];
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)for(let k=0;k<9;k++){
      const cx=bright.cx+i*r*.14,cy=bright.cy+j*r*.14, radius=r*(.68+k*.08);
      if(cx<radius*1.14||cy<radius*1.14||cx+radius*1.14>=w-1||cy+radius*1.14>=h-1)continue;
      let support=0;
      for(let q=0;q<oval.length && support+oval.length-q>=38;q++){
        const u=oval[q][0],v=oval[q][1];
        const inner=field[index(cx+u*radius*.88,cy+v*radius*.88)];
        const outer=field[index(cx+u*radius*1.12,cy+v*radius*1.12)];
        if(inner-outer>64)support++;
      }
      if(support>=38)return null;
    }
    const out=[];
    let cast=null;
    for(const [i,{cx,cy,angle,border}] of pair.entries()) {
      if(border*Math.sign(i?-diff:diff)<24)return null;
      const pixels=[],ca=cos(angle),sa=sin(angle);
      let spread=0,detail=0,light=0;
      const d=max(1,round(r*.09));
      for(const [u,v] of outline)for(let t=.18;t<=.95;t+=.13){
        const p=index(cx+t*r*(u*ca+v*ratio*sa),cy+t*r*(u*sa-v*ratio*ca));
        if(data[p*4+3]<128)return null;
        pixels.push(p);
        light+=luma[p];
        spread+=luma[p]**2;
        detail+=min(80,abs(luma[p+d]-luma[p-d]),abs(luma[p+d*w]-luma[p-d*w]));
      }
      const n=pixels.length, dev=sqrt(max(0,spread/n-(light/n)**2));
      // A single smooth reflection has little detail in both directions.
      if(!(dev>=22 && detail/n>=9))return null;
      // Sample lit facets, omitting the darkest internal reflections and
      // the brightest specular highlights so clear stones do not turn grey.
      pixels.sort((a,b)=>luma[a]-luma[b]);
      const lit=pixels.slice(Math.floor(.58*n),Math.floor(.92*n));
      lit.sort((a,b)=>chroma[b]-chroma[a]);
      let color;
      if(light/n>125 && chroma[lit[lit.length>>1]]<16){
        // A clear stone takes on the lighting and metal around it. Remove
        // the measured warm/cool cast before the renderer lights both faces.
        const rgb=[0,1,2].map(k=>lit.reduce((sum,p)=>sum+data[4*p+k],0)/lit.length);
        cast=rgb.map(v=>v-min(...rgb));
        color='#f8f8fe';
      }else{
        color=window.PhotoRegions.colorOf(src,{pixels:lit.slice(0,Math.ceil(lit.length*.34))});
      }
      out.push({cx,cy,rx:r,ry:r*ratio,angle,shape:'pear',color,faceRatio:ratio,confidence:.85});
    }
    if(cast)for(const gem of out)if(gem.color!=='#f8f8fe'){
      const rgb=gem.color.slice(1).match(/../g);
      gem.color='#'+rgb.map((v,k)=>max(0,round(parseInt(v,16)-cast[k])).toString(16).padStart(2,'0')).join('');
    }
    return out;
  };
})();
