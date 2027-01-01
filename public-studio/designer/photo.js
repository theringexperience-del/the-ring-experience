// Browser-only photo hints. Works best for one item on a contrasting background.
// Crop and bounds are {x,y,w,h} in fractions of the original, after EXIF rotation.
// Width is a visual proportion assuming an average ring, never a measurement.
(() => {
  'use strict';
  const clip = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const sourceSize = img => [img.naturalWidth || img.width, img.naturalHeight || img.height];
  const orientation = new WeakMap();
  function rect(box) {
    if (!box || ![box.x, box.y, box.w, box.h].every(Number.isFinite) || box.w <= 0 || box.h <= 0)
      return {x: 0, y: 0, w: 1, h: 1};
    const x = clip(box.x, 0, 0.9999), y = clip(box.y, 0, 0.9999);
    return {x, y, w: clip(box.w, 0.0001, 1-x), h: clip(box.h, 0.0001, 1-y)};
  }
  function context(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    if (!ctx) throw Error('Cannot process this photo in the current browser.');
    ctx.imageSmoothingQuality = 'high';
    return ctx;
  }
  const q = (sorted, p) => sorted[Math.floor((sorted.length-1)*p)] || 0;
  const median = list => q(list.sort((a,b)=>a-b), 0.5);
  const hueDelta = (a,b) => Math.min(Math.abs(a-b), 360-Math.abs(a-b));
  // Fill tiny gaps between facets without filling the ring's central opening.
  function close(mask, w, h, radius) {
    // Sliding windows keep a large specular gap repair linear in image size.
    let a=mask.slice(),b=new Uint8Array(w*h);
    for(const dilate of [true,false]) for(const step of [1,w]) {
      const length=step===1?w:h,rows=step===1?h:w,stride=step===1?w:1;
      for(let row=0;row<rows;row++) {
        let i=row*stride,sum=0;
        for(let k=0;k<Math.min(radius,length);k++)sum+=a[i+k*step];
        for(let j=0;j<length;j++,i+=step) {
          if(j+radius<length)sum+=a[i+radius*step];
          if(j>radius)sum-=a[i-(radius+1)*step];
          b[i]=dilate?+(sum>0):+(sum===1+Math.min(j,radius)+Math.min(length-j-1,radius));
        }
      }
      [a,b]=[b,a];
    }
    return a;
  }
  function components(mask, w, h, minSize) {
    const seen = new Uint8Array(w*h), found = [], queue = new Int32Array(w*h);
    for (let i=0; i<mask.length; i++) {
      if (!mask[i] || seen[i]) continue;
      let a=0, b=1, left=w, right=0, top=h, bottom=0;
      queue[0]=i; seen[i]=1;
      while (a<b) {
        const p=queue[a++], x=p%w, y=Math.floor(p/w);
        left=Math.min(left,x); top=Math.min(top,y); right=Math.max(right,x); bottom=Math.max(bottom,y);
        for (let yy=Math.max(0,y-1); yy<=Math.min(h-1,y+1); yy++) {
          for(let xx=Math.max(0,x-1); xx<=Math.min(w-1,x+1); xx++) {
            const k=yy*w+xx;
            if (mask[k] && !seen[k]) { seen[k]=1; queue[b++]=k; }
          }
        }
      }
      if (b<minSize) continue;
      const width=right-left+1, height=bottom-top+1, x=(right+left+1)/2, y=(top+bottom+1)/2;
      const edge=+(left===0) + +(right===w-1) + +(top===0) + +(bottom===h-1);
      const central=1-0.95*Math.hypot(x/w-0.5,y/h-0.5);
      const density=b/(width*height);
      const weight=Math.sqrt(b)*central*(1-0.18*edge);
      found.push({pixels:queue.slice(0,b), size:b, left, top, width, height, x, y, edge, central, density, weight});
    }
    return found.sort((a,b)=>b.weight-a.weight);
  }

  // Recover a gemstone outline from its convex hull. Estimate the cut from
  // widths at both tips, shoulders and waist in an oriented bounding rectangle.
  function geometry(obj, w, axis, checkTip=false) {
    const lo=new Int32Array(obj.height).fill(w), hi=new Int32Array(obj.height).fill(-1);
    for (const p of obj.pixels) {
      const x=p%w, y=Math.floor(p/w)-obj.top;
      lo[y]=Math.min(lo[y],x); hi[y]=Math.max(hi[y],x);
    }
    const pts=[];
    for(let y=0;y<obj.height;y++) if (hi[y]>=0) {
      for(const x of [lo[y],hi[y]+1]) pts.push([x,y+obj.top],[x,y+obj.top+1]);
    }
    pts.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
    function half(points) {
      const out=[];
      for(const c of points){
        while(out.length>1) {
          const a=out[out.length-2], b=out[out.length-1];
          if ((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0) break;
          out.pop();
        }
        out.push(c);
      }
      out.pop();
      return out;
    }
    const hull=half(pts).concat(half(pts.reverse()));
    let best=Infinity, angle=0;
    function project(t) {
      const c=Math.cos(t), s=Math.sin(t);
      const poly=hull.map(([x,y])=>[x*c+y*s, y*c-x*s]);
      const us=poly.map(p=>p[0]), vs=poly.map(p=>p[1]);
      const u=Math.min(...us), v=Math.min(...vs);
      return {poly,u,v,width:Math.max(...us)-u,length:Math.max(...vs)-v};
    }
    for(let i=0;i<hull.length;i++){
      const a=hull[i], b=hull[(i+1)%hull.length];
      const t=Math.atan2(b[1]-a[1], b[0]-a[0]);
      const box=project(t), area=box.width*box.length;
      if(area<best-0.001) {best=area; angle=t+(box.width>box.length ? Math.PI/2 : 0);}
    }
    if(axis!==undefined) angle=axis;
    if(Math.cos(angle)<0) angle+=Math.PI;
    const measured=project(angle),{poly,u,v,width,length}=measured;
    const ratio=length/width;
    function section(t,{poly,v,width,length}=measured) {
      const z=v+t*length;
      let left=Infinity, right=-Infinity;
      for(let j=0;j<poly.length;j++) {
        const [ax,ay]=poly[j], [bx,by]=poly[(j+1)%poly.length];
        if ((ay<=z)===(by<=z)) continue;
        const x=ax+(bx-ax)*(z-ay)/(by-ay);
        left=Math.min(x,left); right=Math.max(x,right);
      }
      return (right-left)/width;
    }
    const [a,b,c,d]=[0.10,0.25,0.75,0.90].map(t=>section(t));
    let shape=ratio<1.115?'round':'oval';
    if (Math.max(a,d)<0.51 && ratio>1.3 && Math.max(b,c)<0.85) shape='marquise';
    else if (Math.min(a,d)<0.53 && (Math.abs(a-d)>0.16 || Math.abs(b-c)>0.15) && ratio>1.1) shape='pear';
    else if ((a+d)/2>0.74 && (b+c)/2>0.925) {
      shape=(section(0.015)+section(0.985)>1.22 && (b+c)/2>0.965)?'emerald':'cushion';
    }
    // With an oblique view the tightest rectangle can run diagonally
    // across a pear, turning its tip into a corner of an apparent oval.
    // Look for one narrowing end and a rounded base on the measured hull.
    // Leave small, partly segmented accents and band outlines alone.
    if(checkTip&&axis===undefined&&width>=18&&(shape==='oval'||shape==='round')){
      let score=Infinity,aligned;
      for(let i=0;i<18;i++){
        const t=i*Math.PI/18,box=project(t);
        if(box.length<1.105*box.width||box.length>2.9*box.width)continue;
        const tip=section(.1,box),base=section(.9,box);
        if(Math.min(tip,base)>.44||Math.max(tip,base)<.55||Math.abs(tip-base)<.19)continue;
        const sample=q=>section(tip<base?q:1-q,box);
        if(sample(.2)>.69||sample(.8)<.79||sample(.5)<.87)continue;
        // The outline model uses a sine taper and an elliptical base.
        let loss=0;
        for(const q of [.05,.1,.2,.35,.5,.65,.8,.9,.95]){
          const r=q<.63?Math.sin(2*q*Math.PI/2.52):Math.sqrt(1-((q-.63)/.37)**2);
          loss+=(sample(q)-r)**2;
        }
        if(loss<score){score=loss;aligned=t}
      }
      if(score<.068){
        const pear=geometry(obj,w,aligned);
        if(pear.shape==='pear')return pear;
      }
    }
    // A pear's smallest enclosing rectangle can lean against one shoulder.
    // Its principal axis usually aligns the tip better than the rectangle.
    if(shape==='pear' && axis===undefined) {
      let sx=0,sy=0,xx=0,yy=0,xy=0;
      for(const p of obj.pixels) {
        const x=p%w, y=Math.floor(p/w);
        sx+=x; sy+=y; xx+=x*x; yy+=y*y; xy+=x*y;
      }
      const principal=0.5*Math.atan2(2*(xy-sx*sy/obj.size),xx-yy-(sx*sx-sy*sy)/obj.size)-Math.PI/2;
      const aligned=geometry(obj,w,principal);
      if(aligned.shape==='pear') return aligned;
    }
    const x=(u+width/2)*Math.cos(angle)-(v+length/2)*Math.sin(angle);
    const y=(u+width/2)*Math.sin(angle)+(v+length/2)*Math.cos(angle);
    if(shape==='pear' && a>d) angle+=Math.PI;
    // Carry the visible gemstone boundary through to the seat, rather than
    // throwing away the hull once we have a tentative cut name. Intersect
    // unit rays with its convex edges after undoing the camera rotation.
    let edge;
    if(width>=12&&length>=12&&!obj.edge&&obj.size/(width*length)>.43){
      const ca=Math.cos(angle),sa=Math.sin(angle);
      const pts=hull.map(([a,b])=>[2*((a-x)*ca+(b-y)*sa)/width,2*((a-x)*sa-(b-y)*ca)/length]);
      edge=Array.from({length:64},(_,i)=>{
        const t=i*Math.PI/32,dx=Math.sin(t),dy=Math.cos(t);
        let best=Infinity;
        for(let k=0;k<pts.length;k++){
          const [u,v]=pts[k],[m,n]=pts[(k+1)%pts.length],ax=m-u,ay=n-v;
          const det=dx*ay-dy*ax;
          if(Math.abs(det)<1e-9)continue;
          const q=(u*dy-v*dx)/det,r=(u*ay-v*ax)/det;
          if(q>=-1e-6&&q<=1.000001&&r>0)best=Math.min(best,r)
        }
        return Math.round(best*1000)/1000
      });
      if(edge.some(z=>!Number.isFinite(z)||z<.52||z>1.415))edge=undefined;
      else if(shape!=='emerald'){
        // A short circular smoothing kernel suppresses pixel stair-steps
        // along the traced bezel while keeping the measured major axes.
        edge=edge.map((z,i)=>Math.round((z*6+4*(edge[(i+1)%64]+edge[(i+63)%64])+edge[(i+2)%64]+edge[(i+62)%64])*62.5)/1000);
      }
    }
    return {shape,angle,x,y,width,length,edge};
  }

  function pixelsFrom(image, crop, resolution=256) {
    const [iw,ih]=sourceSize(image);
    if(!iw || !ih) throw Error('This photo has not finished loading.');
    const cw=crop.w*iw, ch=crop.h*ih, scale=resolution/Math.max(cw,ch);
    const w=Math.max(4,Math.round(cw*scale)), h=Math.max(4,Math.round(ch*scale));
    const ctx=context(w,h);
    ctx.drawImage(image,iw*crop.x,ih*crop.y,cw,ch,0,0,w,h);
    const data=ctx.getImageData(0,0,w,h).data;
    const n=w*h, luma=new Float32Array(n), chroma=new Uint8Array(n), hue=new Float32Array(n), fg=new Uint8Array(n);
    for(let i=0;i<n;i++) {
      const r=data[i*4], g=data[i*4+1], b=data[i*4+2], mx=Math.max(r,g,b), c=mx-Math.min(r,g,b);
      luma[i]=0.25*r+0.625*g+0.125*b;
      chroma[i]=c;
      hue[i]=c===0?0:((mx===r?(g-b)/c:mx===g?2+(b-r)/c:4+(r-g)/c)*60+360)%360;
    }
    const corners=[];
    const side=Math.max(1,Math.floor(0.07*Math.min(w,h)));
    for(const sy of [0,h-side]) for(const sx of [0,w-side]) {
      const rgb=[[],[],[],[]];
      for(let y=sy;y<sy+side;y++) for(let x=sx;x<sx+side;x++) {
        for(let k=0;k<4;k++) rgb[k].push(data[4*(y*w+x)+k]);
      }
      corners.push(rgb.map(median));
    }
    // A soft gradient background is common in studio photographs.
    const edgeDiff=[], diff=new Float32Array(n);
    for(let i=0;i<n;i++){
      const x=(i%w)/(w-1), y=Math.floor(i/w)/(h-1);
      const delta=k=>data[i*4+k]-((1-x)*(corners[0][k]*(1-y)+corners[2][k]*y)+x*(corners[1][k]*(1-y)+corners[3][k]*y));
      const r=delta(0), g=delta(1), b=delta(2);
      const d=Math.sqrt(0.15*(r*r+g*g+b*b)+0.6*((r-g)**2+(b-g)**2)+delta(3)**2);
      diff[i]=d;
      if(x<0.04 || x>0.96 || y<0.04 || y>0.96) edgeDiff.push(d);
    }
    const noise=median(edgeDiff),threshold=clip(2.3*noise+12,16,64);
    for(let i=0;i<n;i++) fg[i]=+(diff[i]>threshold && data[4*i+3]>96);
    return {data,w,h,n,luma,chroma,hue,fg,diff,noise};
  }

  function findStone(src,obj,ring,candidates) {
    const {n,w,h,fg,hue,chroma,luma}=src;
    const hist=new Float32Array(24);
    for(let i=0;i<n;i++){
      if (!fg[i] || chroma[i]<(ring && luma[i]<65?12:22)) continue;
      const bin=Math.round(hue[i]/15)%24;
      hist[bin]+=chroma[i];
      hist[(bin+1)%24]+=chroma[i]*0.4;
      hist[(bin+23)%24]+=chroma[i]*0.4;
    }
    let pick=null, best=0;
    for(let pass=0;pass<5;pass++) {
      const bin=hist.indexOf(Math.max(...hist));
      if(hist[bin]<240) break;
      const tone=bin*15;
      for(let off=-2;off<=2;off++) hist[(bin+off+24)%24]=0;
      const mask=new Uint8Array(n);
      for(let i=0;i<n;i++) {
        // Red stones on a gold shank can otherwise merge into a warm
        // reflection across the entire ring at thumbnail resolution.
        const glare=ring && (tone===0 || tone===345) && hue[i]>14 && hue[i]<60;
        mask[i]=+(!glare && fg[i] && chroma[i]>(ring && luma[i]<65?9:14)+luma[i]*0.052 && hueDelta(hue[i],tone)<35);
      }
      const groups=components(close(mask,w,h,ring?1:2),w,h,Math.max(12,n*0.00045));
      for(const group of groups.slice(0,8)) {
        const {size,width,height,density,edge}=group;
        if (density<0.28 || Math.min(width,height)<4 || Math.max(width/height,height/width)>3.25) continue;
        const warm=tone>=15 && tone<=75;
        if (ring && obj) {
          const extent=Math.max(width,height)/Math.max(obj.width,obj.height);
          if (extent>0.69 || size>obj.size*0.85 || edge>1 || (warm && (density<0.5 || extent>0.5))) continue;
          if (group.x<obj.left-5 || group.x>obj.left+obj.width+5 || group.y<obj.top-5 || group.y>obj.top+obj.height+5) continue;
        }
        let c=0, outside=0, overlap=0, gold=0;
        for(const p of group.pixels) if(mask[p]) {
          c+=chroma[p];
          if(hue[p]>=14 && hue[p]<=72) gold++;
        }
        if (ring && obj) {
          for(const p of obj.pixels) {
            if (mask[p]) overlap++;
            if (mask[p] && (Math.abs(p%w-group.x)>width*0.55 || Math.abs(Math.floor(p/w)-group.y)>height*0.55)) outside++;
          }
          if((warm || gold>size*.45) && (outside>size*0.35 || overlap>0.50*obj.size)) continue;
          if(gold>size*.45) {
            let reflection=0;
            for(const p of obj.pixels) if(hue[p]>=14 && hue[p]<=72 && chroma[p]>21)reflection++;
            if(reflection-size>obj.size*.15)continue;
          }
          if(outside>size*18 || overlap>obj.size*0.72) continue;
        }
        const intensity=c/size;
        const muted=ring && tone>=92 && tone<=267 && size>obj.size*.018 && density>.52;
        if(intensity<(ring && !muted?29:16)) continue;
        const score=group.weight*Math.min(1,density/0.7)*(0.25+Math.min(1,intensity/120))*(ring&&warm?0.55:1);
        if (candidates && obj && !edge && density>0.43 && intensity>(muted?17:32) && size>Math.max(25,obj.size*0.004)) {
          let geo=geometry(group,w,undefined,ring);
          if(geo.shape==='oval') {
            const axis=principalAxis(group,w)-Math.PI/2;
            const aligned=geometry(group,w,axis);
            if(aligned.width*aligned.length<1.05*geo.width*geo.length && aligned.length>aligned.width) geo=aligned;
          }
          const solidity=size/(geo.width*geo.length);
          if (geo.length/geo.width<3.1 && solidity>0.45 && geo.width>5) {
            const confidence=clip(.15+.30*Math.min(1,intensity/110)+.30*solidity+
              .2*Math.min(1,geo.width/18)-(warm ? .17:0),0,.95);
            candidates.push({group,geo,score:score*confidence,confidence});
          }
        }
        if(score>best) {best=score; pick=group;}
      }
    }
    // Recover neutral facets as part of a loose stone on a plain background.
    if(!ring && obj && obj.density>0.40 && obj.edge<2 && (!pick ||
      (pick.size>0.44*obj.size && pick.size<obj.size && Math.abs(obj.x-pick.x)<obj.width*0.18 &&
       Math.abs(obj.y-pick.y)<obj.height*0.18 && obj.width<1.24*pick.width && obj.height<1.24*pick.height))) {
      pick=obj;
    }
    return pick;
  }

  function colorOf(src,stone) {
    const {w,h,data,chroma,luma}=src;
    const channels=Array.from({length:3},()=>new Uint32Array(256));
    let total=0;
    function sample(p) {
      if(data[4*p+3]<96) return;
      const votes=1+Math.round(4*Math.min(1,chroma[p]/120))+(luma[p]>28 && luma[p]<235 ? 1 : 0);
      for(let k=0;k<3;k++) channels[k][data[4*p+k]]+=votes;
      total+=votes;
    }
    if(stone) for (const p of stone.pixels) sample(p);
    else for(let y=Math.floor(h*0.33);y<h*0.67;y++) for(let x=Math.floor(w*0.33);x<w*0.67;x++) sample(y*w+x);
    return total?'#'+channels.map(c=>{
      let i=0,s=c[0];
      while(s<total/2) s+=c[++i];
      return i.toString(16).padStart(2,'0');
    }).join(''):'#b9bcc1';
  }

  // Chamfer distance gives a local half-width at the band centreline.
  function distance(mask,w) {
    const field=new Float32Array(mask.length);
    for(let i=0;i<field.length;i++){
      if(!mask[i]) continue;
      const x=i%w;
      field[i]=(x===0 || x===w-1 || i<w || i>=field.length-w) ? 1 :
        Math.min(field[i-1]+1,field[i-w]+1,field[i-w-1]+1.414,field[i-w+1]+1.414);
    }
    for(let i=field.length-w-2;i>w;i--){
      if(field[i]>1) field[i]=Math.min(field[i],field[i+1]+1,field[i+w]+1,field[i+w-1]+1.414,field[i+w+1]+1.414);
    }
    return field;
  }

  function bandHints(src,obj,stones) {
    const {w,h,n,luma,chroma,data,hue}=src;
    const fallback={metal:'silver',width:2.4,profile:'round',finish:'polished',detected:false};
    if(!obj || obj.width<10 || obj.height<10 || obj.edge>2 || obj.size<120 || obj.size>n*0.76) return fallback;
    const mask=new Uint8Array(n);
    for(const p of obj.pixels) mask[p]=1;
    const field=distance(mask,w);
    let warm=0, reds=0, samples=0, xx=0, xy=0, yy=0, ridges=0;
    const d=[], luminances=[], detail=[], gradients=[];
    for(const p of obj.pixels) {
      const x=p%w, y=Math.floor(p/w), light=luma[p];
      if(stones.some(stone=>Math.abs(x-stone.x)<stone.width*0.66+1 && Math.abs(y-stone.y)<stone.height*0.66+1)) continue;
      d.push(field[p]);
      if (light>27 && light<242 && data[4*p+3]>128) {
        samples++;
        if(hue[p]<63 && chroma[p]>Math.max(18,0.105*light)) {
          const weight=Math.min(1,chroma[p]/46);
          warm+=weight;
          if(hue[p]<26) reds+=weight;
        }
      }
      if(field[p]<2.5) continue;
      const dx=luma[p+1]-luma[p-1], dy=luma[p+w]-luma[p-w];
      xx+=dx*dx; xy+=dx*dy; yy+=dy*dy;
      luminances.push(light);
      gradients.push(Math.hypot(dx,dy));
      detail.push(Math.abs(light-(luma[p+1]+luma[p-1]+luma[p+w]+luma[p-w])*0.25));
      if(light>164 && (light-Math.max(luma[p+2],luma[p-2])>23 || light-Math.max(luma[p+w*2],luma[p-w*2])>23)) ridges++;
    }
    if(!d.length) return fallback;
    const metal=warm>samples*0.26 && warm>12 ? (reds/warm>0.6 ? 'rose':'yellow') : 'silver';
    d.sort((a,b)=>a-b); luminances.sort((a,b)=>a-b); detail.sort((a,b)=>a-b); gradients.sort((a,b)=>a-b);
    const span=Math.max(obj.width,obj.height);
    const width=clip(Math.round((2.5*q(d,0.8)-1)*21.2/span*10)/10,1.5,5.5);
    const contrast=q(luminances,0.9)-q(luminances,0.1);
    const rough=q(detail,0.72), gradient=q(gradients,0.6);
    const alignment=Math.hypot(xx-yy,2*xy)/Math.max(1,xx+yy);
    // A polished band can reflect very sharp dark/light stripes. A high
    // gradient alone should not turn those stripes into hammer impressions.
    const irregular=rough>7.5 && gradient>25 && alignment<0.34
      && q(detail,0.40)>0.34*rough && q(gradients,0.40)>0.58*gradient;
    const finish=irregular?'hammered':
      rough>3 && (alignment>0.55 || (rough>8 && gradient>20 && contrast<96))?'brushed':
      rough>1.1 && contrast<84 && gradient<23?'satin':'polished';
    const profile=ridges>luminances.length*0.065 && contrast>108 && alignment>0.4 && finish==='polished'?'knife':
      width>3.2 && (contrast<102 || alignment>0.5 || gradient<9)?'flat':'round';
    return {metal,width,profile,finish,detected:true};
  }

  function mounting(src,obj,stone,geo) {
    const {w,h,fg,luma}=src;
    if(!obj) return 0;
    const holes=components(close(fg,w,h,1).map(v=>1-v),w,h,Math.max(18,obj.size*0.007))
      .filter(c=>!c.edge && c.x>obj.left && c.x<obj.left+obj.width && c.y>obj.top && c.y<obj.top+obj.height &&
        !(stone && Math.abs(c.x-stone.x)<stone.width*0.55 && Math.abs(c.y-stone.y)<stone.height*0.55))
      .sort((a,b)=>b.size-a.size);
    const slits=holes.slice(1).filter(c=>c.size<holes[0].size*0.48 && Math.max(c.width/c.height,c.height/c.width)>1.35);
    const arms=slits.filter(c=>c.size>obj.size*.018 && c.density>.29);
    if(arms.length===2 && Math.hypot(arms[0].x-arms[1].x,arms[0].y-arms[1].y)>Math.max(obj.width,obj.height)*.14) return 2;
    if(!stone || Math.min(geo.width,geo.length)<10) return 0;
    // Repeated highlights at the girdle suggest claws or a metal bead border.
    const ct=Math.cos(geo.angle), st=Math.sin(geo.angle);
    function peaks(r) {
      const values=[];
      for(let k=0;k<48;k++) {
        const a=k*Math.PI/24;
        let value=0;
        for (const f of [r-0.07,r,r+0.07]) {
          const u=Math.cos(a)*f*geo.width/2, v=Math.sin(a)*f*geo.length/2;
          const x=Math.floor(geo.x+ct*u-st*v), y=Math.floor(geo.y+st*u+ct*v);
          if(x>=0 && x<w && y>=0 && y<h && fg[y*w+x]) value=Math.max(value,luma[y*w+x]);
        }
        values.push(value);
      }
      let count=0;
      for(let k=0;k<48;k++) if(values[k]>132 && values[k]>values[(k+47)%48] && values[k]>=values[(k+1)%48] &&
        values[k]-(values[(k+46)%48]+values[(k+2)%48])*0.5>32) count++;
      return count;
    }
    const outer=[1.30,1.37,1.45,1.53].map(peaks);
    if(Math.max(...outer)>=8 || outer[1]+outer[2]>=14) return 3;
    const rim=peaks(1.04), edge=peaks(1.23);
    return rim>=3 && rim>edge && rim>=peaks(1.17)-1 ? 1 : 0;
  }

  // Facets show contrasting gradients in several directions within the same
  // patch. Metal reflections usually have a single dominant direction.
  function facetCandidates(src,obj,candidates) {
    const {w,h,n,fg,luma,chroma,data}=src;
    const marks=new Uint8Array(n);
    const span=Math.max(obj.width,obj.height);
    for (const i of obj.pixels) {
      const x=i%w,y=Math.floor(i/w);
      if (x<3 || y<3 || x>=w-3 || y>=h-3 || chroma[i]>46) continue;
      let xx=0,yy=0,xy=0,near=0,neutral=0,hi=0,lo=255;
      for(let k=i-2*w;k<=i+2*w;k+=w) for(let p=k-2;p<=k+2;p++){
        if(data[4*p+3]<96) continue;
        const dx=luma[p+1]-luma[p-1],dy=luma[p+w]-luma[p-w];
        xx+=dx*dx; yy+=dy*dy; xy+=dx*dy; near+=fg[p];
        if(chroma[p]<40) neutral++;
        hi=Math.max(hi,luma[p]);lo=Math.min(lo,luma[p]);
      }
      if(near<9 || hi-lo<66 || neutral<20 || hi<152) continue;
      const weak=(xx+yy-Math.hypot(xx-yy,2*xy))/2;
      marks[i]=+(weak>13000 && weak>.09*(xx+yy));
    }
    // Pavé shoulders can touch the centre stone. A local area average
    // thins out narrow branches before measuring the principal face.
    const density=new Uint32Array(n),centres=new Uint8Array(n),radius=Math.max(4,Math.round(span*.078));
    let marked=0;
    for(let i=0;i<n;i++){
      marked+=marks[i];
      density[i]=marks[i]+(i>=w?density[i-w]:0)+(i%w?density[i-1]:0)-(i>=w && i%w?density[i-w-1]:0);
    }
    if(marked<55) return;
    for(let y=radius;y<h-radius;y++) for(let x=radius;x<w-radius;x++) {
      const a=(y-radius)*w+x-radius,b=(y+radius)*w+x-radius;
      centres[y*w+x]=+(density[b+2*radius]-density[b]-density[a+2*radius]+density[a]>4*radius*radius*.43);
    }
    const minCount=Math.max(60,span**2*.0017);
    const broad=components(centres,w,h,minCount*1.6);
    const clusters=components(close(marks,w,h,2),w,h,minCount);
    candidates.ambiguous=clusters.some(c=>c.size>span**2*.011);
    const joined=clusters.some(g=>Math.max(g.width,g.height)>.55*span);
    if(joined){
      // On a continuous pavé shank, find the largest dense patch between
      // the narrow rows of accents. Do not stretch the face across the rows.
      const field=distance(centres,w);
      let peak=0;
      for(let i=1;i<n;i++) if(field[i]>field[peak]) peak=i;
      const r=field[peak]*1.12,x=peak%w,y=Math.floor(peak/w);
      if(r>span*.082 && r<span*.285 && x>r && x+r<w && y>r && y+r<h) {
        const pixels=[];
        let white=0,black=0;
        for(let i=Math.ceil(-r);i<=r;i++)for(let j=Math.ceil(-r);j<=r;j++)if(i*i+j*j<=r*r){
          const p=peak+w*i+j;
          pixels.push(p);
          white+=+(luma[p]>190);
          black+=+(luma[p]<115);
        }
        const size=pixels.length,left=Math.ceil(x-r),top=Math.ceil(y-r),width=2*(x-left)+1;
        if(white>size*.12 && black>size*.055) {
          const group={x:x+.5,y:y+.5,left,top,width,height:width,size,pixels};
          const geo={x:x+.5,y:y+.5,width,length:width,angle:0,shape:'round'};
          candidates.push({group,geo,score:Math.sqrt(size)*.55,confidence:.64,neutral:true});
        }
      }
    }
    for(const group of (joined?clusters.slice(0,8):broad.slice(0,4).concat(clusters.slice(0,8)))){
      if(joined && group.size<span**2*.014)continue;
      const {size,edge,density,pixels}=group;
      if(edge || density<.31 || size>obj.size*.68) continue;
      const geo=geometry(group,w),extent=geo.length/span;
      if(extent<.09 || extent>.54 || geo.length>2.25*geo.width || geo.width<8) continue;
      const solidity=size/(geo.width*geo.length);
      let votes=0, light=0, dark=0;
      for(const p of pixels) {
        votes+=marks[p]; light+=+(luma[p]>195); dark+=+(luma[p]<107);
      }
      if(solidity<.34 || votes<size*.33 || light<size*.065 || dark<size*.03) continue;
      // Rounded facet clusters typically become near-square after the
      // neighbourhood filter. Avoid reporting the filter box as a step cut.
      if(geo.length/geo.width<1.20) geo.shape='round';
      else if(geo.shape==='emerald') geo.shape='cushion';
      const confidence=clip(.22+.26*solidity+.28*votes/size+.12*Math.min(1,extent/.18),.30,.81);
      candidates.push({group,geo,score:group.weight*.6*confidence,confidence,neutral:true});
    }
  }

  function principalAxis(obj,w) {
    let xx=0,yy=0,xy=0;
    for(const p of obj.pixels){
      const x=p%w+.5-obj.x,y=Math.floor(p/w)+.5-obj.y;
      xx+=x*x; yy+=y*y; xy+=x*y;
    }
    return .5*Math.atan2(2*xy,xx-yy);
  }
  function isInside(geo,x,y,scale=1) {
    const dx=x-geo.x,dy=y-geo.y,ca=Math.cos(geo.angle),sa=Math.sin(geo.angle);
    const u=Math.abs((dx*ca+dy*sa)*2/geo.width),v=Math.abs((dy*ca-dx*sa)*2/geo.length);
    const power=geo.shape==='emerald'?6:geo.shape==='cushion'?3:2;
    return u**power+v**power<=scale**power;
  }

  // Suppress repeated observations of a single gem across adjacent hue bins.
  // A second or third face needs spatial and size support from the main stone.
  function ringStones(src,obj,maxStones) {
    if(!obj || obj.edge>2 || obj.size>src.n*.76 || obj.size<120) return [];
    const candidates=[];
    findStone(src,obj,true,candidates);
    if(candidates.length<3) facetCandidates(src,obj,candidates);
    const span=Math.max(obj.width,obj.height);
    const found=[];
    found.ambiguous=candidates.ambiguous;
    const queue=candidates.sort((a,b)=>b.score-a.score);
    const firstPass=queue.length;
    for(let i=0;i<queue.length;i++){
      const c=queue[i];
      const {geo,group,neutral}=c;
      const main=found[0];
      if (found.some(({geo:g})=>isInside(g,geo.x,geo.y,1.16) || isInside(geo,g.x,g.y,1.16))) continue;
      if (main) {
        const d=Math.hypot(geo.x-main.geo.x,geo.y-main.geo.y);
        // A dark centre may be weaker than a bright outer stone. Check the
        // nearest detected face so the opposite accent can still be included.
        const adjacent=found.some(({geo:g})=>Math.hypot(g.x-geo.x,g.y-geo.y)<=span*.51);
        if(!adjacent){
          if(i<firstPass)queue.push(c);
          continue;
        }
        if (group.size<main.group.size*(neutral ? .16:.035) ||
          d<(geo.width+main.geo.width)*.41 || (neutral && d>main.geo.length*1.7)) continue;
      }
      found.push(c);
      if(found.length===maxStones) break;
    }
    if(found.length>=3){
      // For a trilogy with similarly sized stones, the geometric middle is
      // the centre even when a brighter accent has a higher colour score.
      const dist=(a,b)=>Math.hypot(a.geo.x-b.geo.x,a.geo.y-b.geo.y);
      const middle=found.map(a=>({a,d:found.reduce((v,b)=>v+dist(a,b),0)})).sort((a,b)=>a.d-b.d)[0].a;
      if(middle.group.size>found[0].group.size*.49) found.unshift(found.splice(found.indexOf(middle),1)[0]);
      if(found.length===3&&found[1].geo.x>found[2].geo.x) [found[1],found[2]]=[found[2],found[1]];
    }
    return found;
  }

  function bandGeometry(src,obj,candidates,band,variant) {
    const {w,h,n}=src;
    const mask=new Uint8Array(n);
    for(const p of obj.pixels) mask[p]=255;
    // Reject reflected stripes and pinholes as a finger opening. Many frontal
    // crops have no visible opening, in which case we omit the width curve.
    const holes=components(mask.map(v=>+!v),w,h,Math.max(24,.02*obj.size))
      .filter(c=>!c.edge && c.density>.26 && c.width>obj.width*.24 && c.height>obj.height*.21)
      .sort((a,b)=>b.size-a.size);
    const bore=holes[0],axis=principalAxis(bore||obj,w),cs=Math.cos(axis),sn=Math.sin(axis);
    const major=(x,y)=>x*cs+y*sn, minor=(x,y)=>y*cs-x*sn;
    let left=Infinity,right=-Infinity;
    for(const p of obj.pixels) {
      const x=major(p%w,Math.floor(p/w));
      left=Math.min(left,x);right=Math.max(right,x);
    }
    const span=Math.max(obj.width,obj.height,right-left+1);
    // An alpha plane keeps recolouring in the source camera view. Protect
    // actual facet pixels as well as highlights enclosed by the stone face.
    for(const {group,geo} of candidates){
      for(const p of group.pixels) mask[p]=0;
      for(let y=group.top;y<group.top+group.height;y++) for(let x=group.left;x<group.left+group.width;x++)
        if(isInside(geo,x+.5,y+.5,1.035)) mask[y*w+x]=0;
    }
    let style=band.profile==='knife'?'ridge':'classic',outline=null;
    const main=candidates[0]?.geo;
    let bandAngle=axis, reliable=false,tilt=0;
    if(bore) {
      const x=bore.x,y=bore.y;
      let ra=0,rb=0;
      for(const p of bore.pixels) {
        const dx=p%w+.5-x,dy=Math.floor(p/w)+.5-y;
        ra=Math.max(ra,Math.abs(major(dx,dy))); rb=Math.max(rb,Math.abs(minor(dx,dy)));
      }
      const aspect=rb/ra;
      // Radial scans in the projected ellipse compensate for moderate tilt.
      // Stop at the first clear gap. A second continuous rail is counted
      // separately instead of filling the gap with metal.
      let rails=0;
      function ray(a) {
        const u=ra*Math.sin(a),v=-rb*Math.cos(a),r=Math.hypot(u,v);
        const dx=(cs*u-sn*v)/r,dy=(sn*u+cs*v)/r;
        let entry=0,last=0,again=0;
        for(let t=Math.max(1,Math.round(r*.45));t<span*.76;t++){
          const px=Math.floor(x+dx*t),py=Math.floor(y+dy*t);
          if(px<0||px>=w||py<0||py>=h) break;
          const i=py*w+px;
          if(!mask[i]){
            if(candidates.some(c=>isInside(c.geo,px+.5,py+.5,1.25)))return null;
            continue;
          }
          if(!entry) entry=t;
          if(!last || t-last<=2)last=t;
          else if(++again===3) {rails++;break;}
        }
        return entry>0 ? (last-entry+1)/Math.sqrt(Math.max(.67,r/ra)):null;
      }
      let head=main?Math.atan2(major(main.x-x,main.y-y)/ra,-minor(main.x-x,main.y-y)/rb):0;
      const scans=Array.from({length:72},(_,i)=>ray(i*Math.PI/36+head));
      const values=scans.filter(Boolean),typical=median(values);
      reliable=aspect>.23 && bore.size>span*span*.064 && values.length>=42;
      if(reliable)tilt=Math.asin(clip(aspect,0,.707));
      if(reliable && !main && aspect>.71) {
        const means=scans.map((_,i)=>median([-2,-1,0,1,2].map(j=>scans[(i+j+72)%72]).filter(Boolean)));
        const peak=means.indexOf(Math.max(...means));
        if(means[peak]>typical*1.36){
          scans.push(...scans.splice(0,peak));head=peak*Math.PI/36;
        }
      }
      bandAngle=axis+Math.atan2(ra*Math.sin(head),rb*Math.cos(head));
      const double=rails>values.length*.59 && rails>32 && !main && reliable;
      if (double) style='double';
      else if(variant!==2 && reliable && aspect>.52 && values.length>=48 && holes.length===1) {
        // Exclude the mount. Interpolate hidden centre sections between
        // their nearest visible neighbours; do not infer a broad signet
        // shoulder from the silhouette of a gem or its bezel.
        const samples=Array.from({length:9},(_,i)=>{
          const index=(i-4)*4.5;
          if(main && Math.abs(index)<2) return null;
          const local=[-2,-1,0,1,2].map(j=>scans[(72+Math.round(index)+j)%72]).filter(Boolean);
          if(local.length<2) return null;
          return clip(median(local)/typical,.55,2.2);
        });
        if(samples.filter(Boolean).length>=5 && samples[0] && samples[8]){
          outline=samples.map((v,i)=>{
            if(v) return v;
            let a=i-1,b=i+1;
            while(!samples[a])a--;
            while(!samples[b])b++;
            return samples[a]+(samples[b]-samples[a])*(i-a)/(b-a);
          }).map(v=>Math.round(v*100)/100);
          const shoulders=(outline[2]+outline[6])/2,ends=(outline[0]+outline[8])/2;
          if (!main && outline[4]>1.55 && outline[4]>1.62*ends && shoulders>1.05*ends) style='signet';
          else if (shoulders<ends*.73 || shoulders>ends*1.41 && shoulders>1.18) style='taper';
          else if (!main && band.profile==='round' && band.width>=4 && aspect>.76)style='dome';
        }
      }
    }
    if(outline && (outline.filter(v=>v>=2.19 || v<=.56).length>2 || Math.abs(outline[0]-outline[8])>.6))outline=null;
    // An asymmetric or lobed contour can suggest a flowing band only if
    // the full bore is visible. An ellipse alone is often camera tilt.
    if(outline&&bore&&!main&&style!=='double'&&style!=='signet'&&holes.length===1&&reliable){
      const span=Math.max(...outline)-Math.min(...outline);
      const asym=outline.slice(0,4).reduce((n,v,i)=>n+Math.abs(v-outline[8-i]),0)/4;
      const peaks=outline.slice(1,8).filter((v,i)=>v>outline[i]+.10&&v>outline[i+2]+.10).length;
      if(peaks>=3&&span>.48)style='pebble';
      else if(span>.6&&asym>.25)style=peaks>=2?'melt':'flow';
    }
    const clean=!!bore && reliable && obj.edge<=1 && holes.length===1 && !candidates.ambiguous;
    const bandOnly=!main && clean;
    const confidence=main?candidates[0].confidence*(obj.edge ? .79:1):bandOnly ? .75:.23;
    return {mask,style,outline,bandOnly,bandAngle,span,confidence,tilt};
  }

  // Orthographic fit to a cylindrical band. The near and far lips cover
  // some of the opening, so its apparent short/long ratio is *not* sin(tilt).
  // Estimate the unseen radius from both edges. Measurements are conditional
  // on the supplied finger diameter, never inferred from the photo alone.
  function fitBand({fg,w,h},diameter) {
    if(!fg||fg.length!==w*h||!Number.isFinite(diameter)||diameter<10||diameter>35)return null;
    // Use the prepared silhouette directly. Closing its narrow tips again
    // would shrink the visible radius, especially for shallow photographs.
    const mask=Uint8Array.from(fg,x=>+(x>0));
    const [outer,other]=components(mask,w,h,w*h*.008);
    if(!outer||outer.edge||other?.size>outer.size*.22)return null;
    const [hole,second]=components(mask.map(x=>1-x),w,h,Math.max(45,.02*outer.size))
      .filter(g=>!g.edge&&g.density>.28).sort((a,b)=>b.size-a.size);
    if(!hole||second?.size>hole.size*.22)return null;
    const axis=principalAxis(hole,w),c=Math.cos(axis),s=Math.sin(axis);
    function bounds(g){
      let l=Infinity,r=-l;
      const rows=[];
      for(const i of g.pixels){
        const x=i%w+.5,y=Math.floor(i/w)+.5;
        const u=Math.floor(x*c+y*s),v=y*c-x*s;
        l=Math.min(l,u);r=Math.max(r,u);
        const row=rows[u]??=[Infinity,-Infinity];
        row[0]=Math.min(row[0],v-.5);row[1]=Math.max(row[1],v+.5)
      }
      return {rows,x:(l+r+1)/2,r:(r-l+1)/2}
    }
    const {rows:out,x,r:R}=bounds(outer),{rows:inside,x:mid,r:b}=bounds(hole);
    if(b<14||b<R*.4||b>R*.96||Math.abs(x-mid)>R*.09)return null;
    const samples=[],sqrt=Math.sqrt;
    // For each chord, projected outer and inner half-heights equal
    // k*(U+t) and k*(V-t), with k=sin(tilt), t=width/(2*tan(tilt)).
    // V²=b²+t²-x², where b is the visible half-span of the opening.
    for(let i=Math.ceil(x-.92*b);i<x+.92*b;i++){
      if(!out[i]||!inside[i])continue;
      const [top,bottom]=out[i],[a,d]=inside[i];
      const u=i+.5-x,U=sqrt(R*R-u*u),v=b*b-u*u;
      const H=(bottom-top)/2,h=(d-a)/2;
      let lo=0,hi=R;
      for(let j=0;j<12;j++){
        const t=(lo+hi)/2,V=sqrt(v+t*t);
        if((V-t)*H>(U+t)*h)lo=t;else hi=t
      }
      samples.push({u,U,H,h,t:lo,y:(top+bottom+a+d)/4,front:a-top})
    }
    if(samples.length<b*1.6||hole.size>3.65*b*Math.max(...samples.map(p=>p.h)))return null;
    const med=f=>median(samples.map(f));
    const t=med(p=>p.t),r=Math.hypot(b,t),scale=diameter/(2*r),y=med(p=>p.y);
    const k=med(p=>p.H/(p.U+t)),thickness=(R-r)*scale;
    if(k<.14||k>.997||thickness<.55||thickness>8.5||t<.5||
       med(p=>Math.abs(p.h-k*(sqrt(r*r-p.u*p.u)-t)))>.047*R)return null;
    const round=v=>Math.round(v*100)/100;
    const width=2*k*t*scale/sqrt(1-k*k);
    if(width<.6||width>32)return null;
    const result={width:round(clip(width,1.2,30)),thickness:round(clip(thickness,.9,8)),
      tilt:Math.asin(k),axis,cx:(x*c-y*s)/w,cy:(x*s+y*c)/h,span:R*2};
    // Read the near half at the editor's nine angular stations. Remove
    // projected wall thickness before treating any variation as extra width.
    const outline=Array.from({length:9},(_,i)=>{
      const target=.9*b*Math.sin((i-4)*Math.PI/8);
      return round(median(samples.filter(p=>Math.abs(p.u-target)<b*.065)
        .map(p=>(p.front-k*(p.U-sqrt(r*r-p.u*p.u)))/(2*k*t))))
    });
    if(Math.max(...outline)-Math.min(...outline)>.26&&
       outline.every((v,i)=>v>.54&&v<=2.2&&(!i||Math.abs(v-outline[i-1])<.68)))result.outline=outline;
    return result
  }

  window.PhotoRegions={pixelsFrom,components,geometry,close,colorOf,principalAxis,fitBand};

  window.photoAnalysis=function(image,kind,crop,maxStones=3) {
    // Keep a narrow metal gap visible between adjacent same-colour stones.
    // At 256 px a two-pixel closing operation could combine an entire trio.
    const ring=kind==='ring',bandOnly=ring&&maxStones===0, box=rect(crop), src=pixelsFrom(image,box,bandOnly||ring&&maxStones===7?512:256);
    const {fg,n,w,h}=src;
    const minSize=Math.max(18,n*.001);
    const items=components(close(fg,w,h,1),w,h,minSize);
    let obj=items[0];
    if(ring && obj && items[1]?.size>obj.size*.08){
      // Mirror-polished silver against white may vanish across a highlight.
      const other=items[1],span=Math.max(obj.width,obj.height);
      const concentric=Math.hypot(obj.x-other.x,obj.y-other.y)<span*.04 && Math.min(obj.width/other.width,other.width/obj.width,obj.height/other.height,other.height/obj.height)>.56;
      if(concentric) {
        if(other.width>obj.width)obj=other;
        obj={...obj,pixels:new Int32Array([...items[0].pixels,...other.pixels]),size:items[0].size+other.size};
      } else {
        const weak=src.diff.map((value,p)=>+(value>(src.noise<.7?2.2:7) && src.data[4*p+3]>96));
        const linked=components(close(weak,w,h,Math.max(3,Math.round(.038*Math.min(w,h)))),w,h,minSize)[0];
        if(linked && linked.size>obj.size*1.15 && linked.edge<=1 && linked.size<n*.7) obj=linked;
      }
    }
    const region=group=>({x:box.x+group.left*box.w/w,y:box.y+group.top*box.h/h,w:group.width*box.w/w,h:group.height*box.h/h});
    const candidates=ring&&!bandOnly?ringStones(src,obj,maxStones===7?7:3):[];
    if(!ring){
      const group=findStone(src,obj,false);
      if(group) candidates.push({group,geo:geometry(group,w),confidence:.8});
    }
    const stones=candidates.map(({group,geo,confidence,neutral})=>{
      const bounds=region(group);
      orientation.set(bounds,{image,box,w,h,geo,original:{...bounds}});
      return {bounds,cx:box.x+geo.x*box.w/w,cy:box.y+geo.y*box.h/h,
        rx:geo.width*box.w/(2*w),ry:geo.length*box.h/(2*h),angle:Math.atan2(Math.sin(geo.angle),Math.cos(geo.angle)),
        edge:neutral?undefined:geo.edge,color:colorOf(src,group),shape:geo.shape,faceRatio:clip(geo.length/geo.width,1,6),confidence};
    });
    const band=bandHints(src,ring?obj:null,candidates.map(c=>c.group));
    const main=candidates[0], first=stones[0], active=ring && band.detected;
    const variant=active&&!bandOnly?mounting(src,obj,main?.group,main?.geo):0;
    const metadata=active?bandGeometry(src,obj,candidates,band,variant):{};
    const {mask,span,...details}=metadata;
    const out={
      ...band,stones,gemFound:!!first,bounds:first?.bounds || box,
      color:first?.color || colorOf(src,null),shape:first?.shape || 'oval',faceRatio:first?.faceRatio || null,
      detected:ring?band.detected:!!first,ringBounds:active?region(obj):null,
      relativeSize:main && span && !obj.edge ? main.geo.length/span:null,
      variant,confidence:main?.confidence || 0,style:'classic',outline:null,bandAngle:0,bandOnly:false,...details
    };
    if(bandOnly){
      out.bandOnly=active;
      if(!['ridge','double'].includes(out.style))out.style='classic'
    }
    // The alpha plane is temporary input to registration, never persisted as a numeric array.
    if(mask) Object.defineProperty(out,'bandMask',{value:{w,h,data:mask,box}});
    return out;
  };

  // Keep the actual uploaded facets. Passing analysis.bounds directly restores
  // the detected long axis and places a pear's tip at the top. Manually supplied
  // crops rotate by 90° when the rectangle is horizontal.
  window.gemTexture=function(image,bounds) {
    const [iw,ih]=sourceSize(image);
    const b=rect(bounds), match=orientation.get(bounds);
    let x=(b.x+b.w/2)*iw, y=(b.y+b.h/2)*ih, sw=b.w*iw, sh=b.h*ih, angle=0;
    if(match && match.image===image && Object.keys(b).every(k=>Math.abs(match.original[k]-b[k])<1e-6)) {
      const {box,w,h,geo}=match;
      x=(box.x+geo.x*box.w/w)*iw; y=(box.y+geo.y*box.h/h)*ih;
      sw=geo.width*box.w*iw/w; sh=geo.length*box.h*ih/h;
      angle=geo.angle;
    } else if(sw>sh) { [sw,sh]=[sh,sw]; angle=Math.PI/2; }
    const height=192,width=clip(Math.round(height*sw/sh),32,192);
    const ctx=context(width,height);
    ctx.translate(width/2,height/2);
    ctx.scale(width/(0.977*sw),height/(0.977*sh));
    ctx.rotate(-angle);
    ctx.drawImage(image,-x,-y);
    const {data}=ctx.getImageData(0,0,width,height);
    return {width,height,data};
  };
})();
