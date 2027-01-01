// Fit a warm-metal shank independently of the foreground segmentation. A
// reflected shadow can easily connect an entire tabletop to the front setting.
window.referenceRim = function referenceRim({w,h,n,luma,chroma,hue,data,diff,noise}, threshold=38) {
  // Subtract the colour of a quiet surface before fitting the shoulders.
  // Beige paper and gold can have the same hue across most of the frame.
  const surface=diff&&noise<9?Math.max(12,noise*2.4):0;
  const warm=i=>hue[i]>=12&&hue[i]<=59&&(!surface||diff[i]>surface);
  const gold=[], detail=new Uint8Array(n);
  let x=0,y=0,xx=0,yy=0,xy=0;
  for(let i=0;i<n;i++){
    if(data[i*4+3]<128)continue;
    const u=i%w,v=Math.floor(i/w);
    if(u && u<w-1 && v && v<h-1)detail[i]=Math.min(255,
      Math.abs(luma[i+1]-luma[i-1])+Math.abs(luma[i+w]-luma[i-w]));
    if(chroma[i]<threshold || !warm(i))continue;
    gold.push(i);
    x+=u;y+=v;xx+=u*u;yy+=v*v;xy+=u*v;
  }
  const m=gold.length;
  if(m<0.012*n || m>0.45*n)return null;
  const quant=(a,q=.5)=>a.sort((a,b)=>a-b)[Math.floor((a.length-1)*q)];
  let axis=.5*Math.atan2(2*(xy-x*y/m),xx-yy-(x*x-y*y)/m);
  let c,s,R,H,X,Y;
  // Opposing sections along both shoulders reject the central protrusion
  // and allow the tilt and centre to be estimated without the setting.
  for(let pass=0;pass<2;pass++){
    c=Math.cos(axis); s=Math.sin(axis);
    const u=gold.map(i=>(i%w)*c+Math.floor(i/w)*s);
    const left=quant(u,.001),right=quant(u,.999);
    X=(left+right)/2;R=(right-left)/2+1;
    if(R<Math.max(32,Math.max(w,h)*.16))return null;
    const lo=[],hi=[],mid=[[],[]],radii=[];
    for(const i of gold){
      const a=i%w,b=Math.floor(i/w),k=Math.round(a*c+b*s-X),v=b*c-a*s;
      if(Math.abs(k)<R*.56 || Math.abs(k)>R*.86)continue;
      lo[k]=Math.min(lo[k]??Infinity,v);hi[k]=Math.max(hi[k]??-Infinity,v);
    }
    for(const k of Object.keys(lo)){
      mid[+(k>0)].push((lo[k]+hi[k])/2);
      radii.push((hi[k]-lo[k])/(2*Math.sqrt(1-(k/R)**2)));
    }
    if(mid.some(a=>a.length<R*.22))return null;
    const a=quant(mid[0]),b=quant(mid[1]);
    if(!pass)axis+=Math.atan2(b-a,1.42*R);
    Y=(a+b)/2;H=quant(radii)+1;
  }
  if(H<R*.22 || H>R*.76)return null;
  const cx=X*c-Y*s,cy=X*s+Y*c;
  const at=(u,v)=>{
    const a=Math.round(cx+u*c-v*s),b=Math.round(cy+u*s+v*c);
    return a>=0&&a<w&&b>=0&&b<h?a+w*b:-1;
  };
  // Require actual gold on both arcs and an open centre.
  const widths=[],support=[0,0],extra=[[],[]];
  let hole=0;
  for(let j=0;j<2;j++)for(let k=-40;k<=40;k++){
    const u=k*R/45,v=H*Math.sqrt(1-(u/R)**2);
    let min=Infinity,max=-Infinity;
    for(let t=1;t<H*2.6;t++){
      const i=at(u,t*(2*j-1));
      if(i<0)break;
      const metal=chroma[i]>=threshold-3&&warm(i);
      if(t<H*.16 && Math.abs(u)<R*.61 && metal)hole++;
      if(t>v+R*.085 && Math.abs(u)<R*.7 && (metal||detail[i]>84&&luma[i]<145))extra[j].push(t);
      if(!metal||t<v-H*.54||t>v+R*.04)continue;
      min=Math.min(t,min);max=Math.max(t,max);
    }
    if(max-min>R*.035 && max>v-H*.23){
      support[j]++;
      if(Math.abs(u)<R*.75) widths.push(max-min+1);
    }
  }
  if(Math.min(...support)<39||support[0]+support[1]<110||hole>H*3.8)return null;
  const thick=quant(widths,.48);
  if(!(thick>R*.045&&thick<R*.26&&thick<H*.71))return null;
  const front=extra[1].length>extra[0].length?1:-1;
  const ext=extra[(front+1)/2],limit=ext.length>R*.32?quant(ext,.993)+2:0;
  const hasHead=limit>H+R*.12;
  const outer=[],inner=[],ir=R-thick*.86,ih=H-thick;
  const N=Math.ceil(R);
  // Follow the edges in aligned columns. Prefer gradient peaks near
  // the fitted rim, allowing a connected textured setting on the front.
  const edge=(u,v,d)=>{
    let best=0,out=v;
    for(let t=-d;t<=d;t++){
      const i=at(u,v+t),score=detail[i]-7*Math.abs(t);
      if(score>best){best=score;out=v+t;}
    }
    return out;
  };
  const headU=[],headV=[],tops=[],bottoms=[];
  for(let k=-N;k<=N;k++){
    const u=k*R/N,v=H*Math.sqrt(Math.max(0,1-(u/R)**2));
    const holeV=ih*Math.sqrt(Math.max(0,1-(u/ir)**2));
    const a=.55*v+.45*front*edge(u,front*v,Math.ceil(thick*.14));
    const b=holeV ? .6*holeV+.4*front*edge(u,front*holeV,Math.ceil(thick*.16)):0;
    if(hasHead && Math.abs(u)<R*.72){
      let low=b,high=a;
      for(let t=Math.ceil(H*.12);t<=limit;t++){
        const i=at(u,front*t);
        if(i<0||data[i*4+3]<128)continue;
        if(detail[i]>45&&(luma[i]<151||detail[i]>117)||
           chroma[i]>threshold&&warm(i)||
           luma[i]<34){
          low=Math.min(low,t);
          if(t<high+thick*.93)high=Math.max(high,t);
        }
      }
      tops[k+N]=low; bottoms[k+N]=high;
      if(high>v+thick*.66){
        headU.push(u);headV.push(low,high);
      }
    }
    outer.push(a);inner.push(b);
  }
  const smooth=(a,q)=>a.map((_,i)=>quant(a.slice(Math.max(0,i-4),i+5),q));
  let head=null;
  if(hasHead && headU.length>R*.14){
    const l=quant(headU,.045)-thick*.46,r=quant(headU,.955)+thick*.46;
    const top=quant(headV,.045),bottom=quant(headV,.94);
    // Isolated glints and shadow edges must not create spikes or holes
    // through a stone. Fit a robust local envelope before feathering.
    const spread=Math.max(3,Math.round(thick*.32));
    const peak=bottom-thick*.06;
    const centre=(l+r)/2,half=(r-l)/2;
    for(let j=0;j<=2*N;j++){
      const u=(j-N)*R/N;
      if(u<l || u>r || !tops[j])continue;
      const local=quant(bottoms.slice(j-spread,j+spread+1).filter(Number.isFinite),.51);
      const distance=Math.abs(u-centre)/half;
      const cap=peak-(peak-H)*Math.max(0,distance-.18);
      outer[j]=Math.max(outer[j],Math.min(local,cap));
      inner[j]=Math.min(inner[j],tops[j]);
    }
    for(const dir of [1,-1]){
      for(let j=1;j<2*N;j++){
        const k=dir>0?j:2*N-j;
        if(Math.abs((k-N)*R/N-centre)<half*.84)outer[k]=Math.max(outer[k],outer[k-dir]-1);
      }
    }
    const u=centre,v=front*(top+bottom)/2;
    head={x:cx+u*c-v*s,y:cy+u*s+v*c,width:r-l,height:bottom-top};
  }
  const blur=a=>a.map((x,i)=>((a[i-2]??x)+2*(a[i-1]??x)+3*x+2*(a[i+1]??x)+(a[i+2]??x))/9);
  const out=blur(blur(smooth(outer,.5))),ins=blur(blur(smooth(inner,.375)));
  const mask=new Uint8Array(n);
  for(let i=0;i<n;i++){
    const a=i%w-cx,b=Math.floor(i/w)-cy,u=a*c+b*s,v=front*(b*c-a*s);
    if(Math.abs(u)>R)continue;
    const j=Math.round(N*(1+u/R));
    const high=v>0?out[j]:H*Math.sqrt(Math.max(0,1-(u/R)**2));
    const low=v>0?ins[j]:ih*Math.sqrt(Math.max(0,1-(u/ir)**2));
    const d=Math.min(high-Math.abs(v),low?Math.abs(v)-low:Infinity);
    mask[i]=Math.min(data[i*4+3],Math.max(0,128+128*d));
  }
  return {cx,cy,axis,rx:(R+ir)/2,ry:(H+ih)/2,thick,mask,head};
};
