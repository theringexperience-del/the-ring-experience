// CPU texture generator. Rays enter a convex crown, reflect off a cut
// pavilion and sample an analytic studio light field. No WebGL required.
(function () {
  "use strict";
  const PI=Math.PI;
  const clip=x=>x<0?0:x>1?1:x;
  window.ringCuts=Object.freeze('oval round emerald cushion pear marquise triangle trillion prism crystal hexagon octagon pentagon trapezoid kite heart halfmoon shield princess radiant baguette freeform rough cabochon'.split(' '));
  const labels={prism:'Triangular prism',crystal:'Crystal prism',halfmoon:'Half moon',trillion:'Curved trillion'};
  window.cutName=id=>window.ringCuts.includes(id)?labels[id]||id[0].toUpperCase()+id.slice(1):'Custom';
  function cut(step,poly,shape) {
    const planes=[];
    function add(x,y,z,h) {
      const inv=1/Math.hypot(x,y,z);
      planes.push([x*inv,y*inv,z*inv,h*inv]);
    }
    if(poly){
      const ridge=shape==='prism'||shape==='crystal';
      // For every girdle edge use its supporting line n·p=1. Crown and
      // pavilion planes then converge on the actual outline, including tips.
      add(0,0,1,ridge?.76:step?.21:.31);
      for(let i=0;i<poly.length;i++){
        const [a,b]=poly[i],[c,d]=poly[(i+1)%poly.length];
        const det=a*d-b*c,x=(d-b)/det,y=(c-a)/det;
        // Texture space is vertically inverted relative to the model.
        if(ridge){
          const slope=Math.abs(x)>.1?.76:3;
          add(x*slope,y*slope,1,slope);
          if(shape==='crystal'&&Math.abs(x)>.1)add(x*.96,y*.96,1,.92)
        }else{
          add(x*.87,y*.87,1,.87);
          add(x*.54,y*.54,1,.59);
          if(step)add(x*.32,y*.32,1,.42)
        }
        add(x*.89,y*.89,-1,.93);
        add(x*.62,y*.62,-1,.76);
        if(!step&&!ridge){
          // Split the brilliance at each corner, preserving the measured rim.
          const r=.84/(a*a+b*b);
          add(a*r,-b*r,-1,.91)
        }
      }
    }else if(step) {
      add(0,0,1,.209);
      for(let k=0;k<8;k++) {
        const a=k*PI/4, f=k%2 ? Math.SQRT2/1.66 : 1;
        const x=Math.cos(a)*f, y=Math.sin(a)*f;
        for(const [m,h] of [[.83,.83],[.55,.585],[.32,.41]]) add(x*m,y*m,1,h);
        for(const [m,h] of [[1,1.054],[.84,.921],[.69,.815],[.48,.719]]) add(x*m,y*m,-1,h);
      }
    } else {
      add(0,0,1,.316);
      // Ten crown mains on an oval, eight on round brilliants.
      const count=shape==='oval'?10:8,sector=2*PI/count;
      for(let k=0;k<count;k++) {
        const a=(k+.16)*sector;
        function plane(angle,m,z,h) {
          add(m*Math.cos(angle),m*Math.sin(angle),z,h);
        }
        plane(a,.687,1,.687);
        plane(a+sector/2,.439,1,.535);
        plane(a,.869,-1,.907);
        for (const b of [a+sector/4,a+3*sector/4]) {
          plane(b,.88,1,.88*Math.cos(sector/4));
          plane(b,.906,-1,.906*Math.cos(sector/4)+.038);
        }
      }
    }
    return new Float64Array(planes.flat());
  }
  const cuts=[cut(false),cut(true),cut(false,null,'oval')];
  // The crown reflections and the refracted rays use one sight line.
  const ix=-.125,iy=-.154,iz=-Math.sqrt(1-ix*ix-iy*iy);
  // A tall key, a low strip and a ceiling card. Fade their edges so
  // tilting the piece never switches a whole facet on in one frame.
  // Reflect the surround through the same pavilion paths as the studio.
  // Keep the distant sun and the room window at different angular scales.
  function sunlight(x,y,z,px,py){
    const h=.022*px+x,v=.022*py-y;
    const sun=clip(-.52*h+.78*v+.347*z);
    const sky=clip(.6+1.7*v);
    const wall=clip(.5+2*z)/(1+38*(h-.38)**2);
    const horizon=clip(.7+z)/(1+270*(v+.11)**2);
    return .07+.79*sky+.22*clip(-v)+.72*wall-.45*horizon+
      3.9/(1+390*(1-sun))+.68/(1+33*(v+.31)**2)*clip(h+.35)
  }
  function indoor(x,y,z,px,py){
    const u=x+.24*px,v=-y-.24*py;
    const window=clip(.52+z)/(1+(16*(u+.51)**2)**2+(2.43*(v-.12)**2)**2);
    const panes=1-.72/(1+750*(u+.51)**2)-.61/(1+750*(v-.16)**2);
    const lamp=clip(.423*u+.808*v+.41*z),ceiling=clip(.25*u+.727*v-.64*z);
    const shelf=clip(.67+z)/(1+215*(v+.35)**2);
    return .056+.14*Math.abs(u-.45*v)+1.89*window*clip(panes)+1.47*shelf+
      3.3/(1+83*(1-lamp))+2.7/(1+106*(1-ceiling))+.63*clip(-v-.12)
  }
  function studio(x,y,z,px,py) {
    const u=x+.66*px, v=.85*y+.53*z+.63*py, w=.85*z-.53*y;
    const left=25*(u+.14*v+.55)**2,right=32*(v-.15*u-.23)**2;
    const front=clip(.6+w);
    const key=front*Math.max(0,1.12-.57*v*v)/(1+left*left);
    const strip=front*clip(u+.55)/(1+right*right);
    const rim=(1-front)*(1.03-.26*u)/(1+11*(v+.5)**2);
    const fill=Math.max(0,.72*w-.97*v,.98*u-.54*w-.44);
    // Narrow diffusers give a cut stone crisp scintillation next to
    // the larger gradient windows. Tiny sources stay below clipping.
    const pin=front/(1+96*((u-.33)**2+(v+.35)**2));
    const edge=front*clip(.87-.86*v*v)/(1+610*(u+.27*v-.71)**2);
    const slit=clip(.7+.55*u)/(1+360*(v-.28*u+.67)**2);
    return .025+.12*Math.abs(.58*u-.33*v+.71*w)+1.75*key+1.38*strip+rim+.28*fill
      +2.48*pin+2.1*edge+1.67*slit;
  }
  // The ray field stays fixed when rotating. Keep the working set bounded
  // even while browsing every cut, and reuse it across colours and seats.
  const maps=new Map(), side=252, stride=13;
  // Representative material presets for the rendering model. Names
  // control optics, while the measured crop determines inclusion colour.
  function indexFor(gem,clear){
    if(/diamond/i.test(gem.name))return 2.42;
    if(/emerald|aquamarine|beryl/i.test(gem.name))return 1.58;
    if(/quartz|amethyst|citrine/i.test(gem.name))return 1.55;
    if(/topaz/i.test(gem.name))return 1.62;
    if(/sapphire|ruby|corundum/i.test(gem.name))return 1.76;
    return clear>.75?2.42:1.76
  }
  function field(shape,ior){
    const emerald=shape==='emerald';
    const poly=shape!=='rough'&&shape!=='trillion'&&window.cutPolygon?.(shape);
    const key=(poly?shape:emerald?'emerald':shape==='oval'?shape:'brilliant')+ior;
    if(!maps.has(key)){
      const P=poly?cut(['octagon','baguette','trapezoid'].includes(shape),poly,shape):cuts[shape==='oval'?2:+emerald];
      if(maps.size>=5)maps.delete(maps.keys().next().value);
      maps.set(key,{P,map:trace(P,emerald,poly,ior),poly})
    }
    return maps.get(key)
  }
  // Remap curved and non-convex shapes to a brilliant field. Interpolate
  // radii once per cut, rather than solving a ray intersection per pixel.
  const contours=new Map();
  function radii(shape){
    if(contours.has(shape))return contours.get(shape);
    const a=new Float32Array(1024);
    let first,prev;
    for(let i=0;i<=512;i++){
      const [x,y]=window.stoneOutline(shape,i*PI/256);
      let angle=Math.atan2(x,y)*512/PI;
      if(!i)first=angle;
      if(angle<first-.00001||i===512)angle+=1024;
      const r=Math.hypot(x,y);
      if(i&&angle>prev.angle){
        for(let j=Math.ceil(prev.angle);j<angle;j++)
          a[j&1023]=prev.r+(r-prev.r)*(j-prev.angle)/(angle-prev.angle)
      }
      prev={angle,r}
    }
    contours.set(shape,a);
    return a
  }
  function trace(P,emerald,poly,ior) {
    const map=new Float32Array(side*side*stride);
    const inv=1/ior;
    const entry=new Float64Array(P.length/4*6);
    for(let j=0,k=0;j<P.length;j+=4,k+=6) {
      const nx=P[j],ny=P[j+1],nz=P[j+2];
      if(nz<=0) continue;
      const nd=ix*nx+iy*ny+iz*nz, bend=inv*nd+Math.sqrt(1-(1-nd*nd)*inv*inv);
      entry[k]=inv*ix-bend*nx;
      entry[k+1]=inv*iy-bend*ny;
      entry[k+2]=inv*iz-bend*nz;
      // Trace the wavelength derivative alongside the central ray. At
      // entry only the tangential component scales by 1 / refractive index.
      const coeff=nd*inv*inv-(1-nd*nd)*inv*inv*inv/(bend-inv*nd);
      entry[k+3]=coeff*nx-ix*inv*inv;
      entry[k+4]=coeff*ny-iy*inv*inv;
      entry[k+5]=coeff*nz-iz*inv*inv;
    }
    for(let j=0,p=0;j<side;j++) {
      const sy=(j+.5)*2/side-1;
      for(let i=0;i<side;i++,p+=stride) {
        let x=(i+.5)*2/side-1,y=sy;
        if(!poly&&(emerald ? Math.abs(x)+Math.abs(y)>1.69 : x*x+y*y>.997)) continue;
        let z=P[3],next=100,top=0;
        for(let k=4;k<P.length;k+=4) {
          if(P[k+2]>0) {
            const t=(P[k+3]-P[k]*x-P[k+1]*y)/P[k+2];
            if(t<z){next=z;z=t;top=k;} else if(t<next)next=t;
          }
        }
        if(poly&&z<-.028)continue;
        const e=top/4*6;
        let dx=entry[e+3],dy=entry[e+4],dz=entry[e+5],ox=0,oy=0,oz=0;
        let vx=entry[e],vy=entry[e+1],vz=entry[e+2],dist=0;
        map[p]=top/4;
        map[p+1]=clip(1-218*(next-z));
        for(let bounce=0,last=top;bounce<5;bounce++) {
          let t=100,face=0,incidence=0;
          for(let k=0;k<P.length;k+=4) {
            const nd=vx*P[k]+vy*P[k+1]+vz*P[k+2];
            if(nd<=0||k===last) continue;
            const dt=(P[k+3]-P[k]*x-P[k+1]*y-P[k+2]*z)/nd;
            if(dt<t){t=dt;face=k;incidence=nd;}
          }
          x+=vx*t;y+=vy*t;z+=vz*t;dist+=t;
          const nx=P[face],ny=P[face+1],nz=P[face+2];
          const refr=1-ior*ior*(1-incidence*incidence),slope=nx*dx+ny*dy+nz*dz;
          // Different wavelengths also meet a different point of the
          // diffuser. Carry that offset through the same facet sequence.
          const dt=-(ox*nx+oy*ny+oz*nz+t*slope)/Math.max(.001,incidence);
          ox+=t*dx+dt*vx;oy+=t*dy+dt*vy;oz+=t*dz+dt*vz;
          if(refr>0) {
            const bend=Math.sqrt(refr)-ior*incidence;
            map[p+2]=ior*vx+bend*nx;
            map[p+3]=ior*vy+bend*ny;
            map[p+4]=ior*vz+bend*nz;
            map[p+5]=x;
            map[p+6]=y;
            // At exit, constrain the derivative to the transmitted
            // unit sphere. A cap softens the critical-angle singularity.
            const spread=ior>2?.022:ior>1.7?.009:.006;
            const dn=ior*((incidence*incidence-1)+ior*incidence*slope)/Math.sqrt(refr+.001)-incidence-ior*slope;
            map[p+8]=(vx+ior*dx+dn*nx)*spread;
            map[p+9]=(vy+ior*dy+dn*ny)*spread;
            map[p+10]=(vz+ior*dz+dn*nz)*spread;
            map[p+11]=ox*spread;map[p+12]=oy*spread;
            break;
          }
          vx-=2*nx*incidence;vy-=2*ny*incidence;vz-=2*nz*incidence;
          dx-=2*nx*slope;dy-=2*ny*slope;dz-=2*nz*slope;
          last=face;
        }
        map[p+7]=dist;
      }
    }
    return map;
  }
  // Preserve detail in bright and colourless stones.
  function channel(v) {
    return v<.73 ? 255*v : 255*(1-.0729/(v-.46));
  }
  // A rough stone has no brilliant-cut table. Keep its cloudy body,
  // fine growth lines and fractured planes fixed as the light moves.
  let roughMap;
  function crystal(){
    const field=new Float32Array(160*160*3);
    const {sin,cos,abs,floor,sqrt}=Math;
    for(let j=0,p=0;j<160;j++)for(let i=0;i<160;i++){
      const x=(i-80)/80,y=(j-80)/80;
      const seed=sin(134.1*i+297.2*j)*676.427;
      const dust=seed-floor(seed)-.5;
      const u=x+.073*cos(7*y)+.026*sin(8*x+12*y);
      const v=y+.12*sin(4*x)+.012*sin(31*x-11*y);
      const f=sin(3*u+2*v)+.52*cos(11*u-5*v)+.27*sin(16*v+4*u);
      const line=sin(20*u-11*v+1.8*sin(8*v)+.65*sin(31*u+22*v)+dust*.7);
      const fold=abs(sin(5*u+8*v+sin(7*u+2*v))-.63);
      const cut=(floor(4*u-v)+.64*floor(5*v+1.3*u))*.31;
      const edge=sqrt(x*x+y*y);
      field[p++]=.41+.13*f+.11*cut+.09*dust+.18*sin(4*cut+.43)+.067*line+.08*cos(17*v-4*u);
      field[p++]=.027+.27*clip(1-14*fold)+.12*clip(8*line-7)+.044*dust+.12*clip(2*edge-1);
      field[p++]=u+.61*v+.56*cut+.046*line+.057*dust
    }
    return field
  }
  // Premultiply before interpolation. A transparent pixel in a cutout
  // must never paint a black fringe onto an otherwise clear gemstone.
  function photograph(data,p,tex,x,y,coverage,light,glint){
    const tx=x*(tex.width-1),ty=y*(tex.height-1);
    const u=tx|0,v=ty|0,fx=tx-u,fy=ty-v;
    const a=4*(u+v*tex.width),b=a+(u+1<tex.width?4:0);
    const c=a+(v+1<tex.height?tex.width*4:0),d=c+b-a;
    const px=tex.data;
    const A=(1-fy)*(1-fx)*px[a+3],B=(1-fy)*fx*px[b+3];
    const C=fy*(1-fx)*px[c+3],D=fy*fx*px[d+3];
    const amount=coverage/255,alpha=amount*(A+B+C+D);
    for(let j=0;j<3;j++){
      const colour=A*px[a+j]+B*px[b+j]+C*px[c+j]+D*px[d+j];
      data[p+j]+=amount*light*colour+alpha*(glint-data[p+j])
    }
  }
  window.gemFace=function gemFace(gem,size=320,angle=0,elev=0,rig='softbox',viewX=Math.sin(angle)*Math.cos(elev),viewY=-Math.sin(elev)) {
    const environment=rig==='sunlight'?sunlight:rig==='indoor'?indoor:studio;
    const body=rig==='sunlight'?.38:rig==='indoor'?.52:0;
    const data=new Uint8ClampedArray(size*size*4);
    const shape=gem.shape, emerald=shape==='emerald', E=Math.cos(elev),D=Math.sin(elev);
    const tex=gem.texture?.data?.length ? gem.texture : null;
    const tilt=tex?clip(Math.abs(Math.sin(angle))+.86*Math.abs(D)):0;
    const raw=parseInt((gem.color||'#1546a1').slice(1),16);
    const R=(raw>>16)/255,G=(raw>>8&255)/255,B=(raw&255)/255, peak=Math.max(.04,R,G,B);
    if(gem.rough||shape==='rough'){
      const map=roughMap||(roughMap=crystal()),light=.61*Math.sin(angle)-.42+.32*D;
      for(let j=0,p=0;j<size;j++)for(let i=0;i<size;i++,p+=4){
        const k=3*(Math.floor(160*i/size)+160*Math.floor(160*j/size));
        const level=clip(map[k]),d=map[k+2]-light,shine=map[k+1]+.51/(1+4100*d**4);
        const intensity=(.18+level)*(.62+.36/peak);
        data[p]=channel(R*intensity+shine);
        data[p+1]=channel(G*intensity+shine);
        data[p+2]=channel(B*intensity+shine);
        if(tex)photograph(data,p,tex,(i+.5)/size,(j+.5)/size,1-.08*tilt,1-.04*tilt,shine*tilt*56);
        data[p+3]=255
      }
      return {width:size,height:size,data}
    }
    if(gem.dome||shape==='cabochon'){
      // A polished dome has a broad moving highlight and diffuse body
      // colour. Do not introduce a faceted table on a cabochon.
      const photo=tex,lightX=-.32+.16*Math.sin(angle);
      // Apply named sample effects only to their presets. An actual
      // uploaded stone retains the photographed inclusions and sheen.
      const eyeX=.15*Math.sin(angle),eye=!photo&&/^cat[’']s eye$/i.test(gem.name);
      const moon=!photo&&/^moonstone$/i.test(gem.name);
      const rgb=[R,G,B];
      for(let j=0,p=0;j<size;j++)for(let i=0;i<size;i++,p+=4){
        const x=(i+.5)*2/size-1,y=(j+.5)*2/size-1;
        const z=Math.sqrt(Math.max(0,1-x*x-y*y));
        // The large rectangular diffuser and a thin strip reflect in the
        // convex cap. A pool of transmitted light lies on the opposite edge.
        const u=x-lightX,v=y+.38+.25*D,dx=u+.52*v,dy=v-.52*u;
        const shine=1/(1+(dx*dx/.074)**3+(dy*dy/.014)**3);
        const edge=1/(1+((z-.49)/.047)**4)*clip(1.1*x-.8*y);
        const gleam=Math.exp(-((x-.19)**2/.29+(y-.49)**2/.105));
        const base=.26+.57*z+.39*gleam;
        const band=eye?.86*z/(1+((x-eyeX*z)/.052)**2):0;
        const haze=moon?.32*Math.exp(-((x-lightX*.6)**2/.32+(y+.04)**2/.13)):0;
        const glow=clip(.89*shine+.42*edge+.12*(1-z)**3+.15*gleam+.12*clip(.29-y)+band);
        for(let k=0;k<3;k++){
          const pigment=255*rgb[k]*base;
          data[p+k]=pigment+(255-pigment)*glow+haze*(k===2?220:k===1?98:25);
        }
        if(photo)photograph(data,p,tex,(i+.5)/size,(j+.5)/size,1-.08*tilt,1-.1*tilt*(1-z),glow*tilt*90);
        data[p+3]=255;
      }
      return {width:size,height:size,data}
    }
    // Strongly blue corundum absorbs green and red on longer paths.
    // Scale smoothly across nearby hues. Keep clear highlights and imported
    // stone photographs independent of this material response.
    const blueBody=tex?0:clip((B-G)*3.5)*clip((G-R)*5.5)*clip((B-.28)*3.2);
    const albedo=.34+.68*peak;
    const clear=clip((Math.min(R,G,B)-.52)*2.4);
    const A=Math.cos(angle), S=Math.sin(angle);
    // When looking straight down the table the front panel returns a
    // little coloured fill. Fade it out before the side lights take over.
    const fill=.115*(1-clear)*clip(1-6.5*D*D)**2;
    const ior=indexFor(gem,clear),{P,map,poly}=field(shape,ior);
    // The crown is fixed on the setting. The pavilion appears to move
    // behind its table as the viewing ray refracts. Constrain its offset
    // by the refractive index and fade it at the edge of the stone.
    // Use the offset from the ray field's reference incidence. Uploaded
    // tables retain the measured colour at their original coordinates.
    const lateral=tex?0:-.41*(viewX+ix)/ior,vertical=tex?0:.41*(viewY-iy)/ior;
    const contour=window.stoneOutline&&(poly||['trillion','halfmoon','heart','freeform'].includes(shape))?radii(shape):null;
    const entry=new Float64Array(P.length/4*2);
    for(let j=0,k=0;j<P.length;j+=4,k+=2) {
      const nx=P[j],ny=P[j+1],nz=P[j+2];
      if(nz<=0) continue;
      const nd=ix*nx+iy*ny+iz*nz;
      const rx=ix-2*nd*nx, ry=iy-2*nd*ny, rz=iz-2*nd*nz;
      const u=rx*A-ry*S,t=rx*S+ry*A,v=t*E-rz*D,w=t*D+rz*E;
      // Fresnel return rises at grazing angles. Keep the photographed
      // inclusions independent of the synthetic crown material.
      const f0=((ior-1)/(ior+1))**2;
      const fresnel=f0+(1-f0)*(1-clip(-nd))**5;
      const gloss=studio(u,v,w,0,0);
      entry[k]=(gloss+body*(environment(u,v,w,0,0)-gloss))*(tex?1:clip(.65+fresnel*5.1));
      entry[k+1]=.74*Math.pow(Math.max(0,-u*.528-v*.84+w*.12),88)
        +.47*Math.pow(Math.max(0,u*.79-v*.39+w*.47),48)
        +.43*Math.pow(Math.max(0,-u*.44-v*.58+w*.69),62)
        +.42*Math.pow(Math.max(0,-u*.18+v*.9+w*.39),55);
      if(!tex){
        const pin=rig==='sunlight'?clip(-.52*u-.78*v+.347*w):
          rig==='indoor'?clip(.423*u-.808*v+.41*w):clip(-.44*u-.58*v+.69*w);
        // The low fill card projects a cool highlight onto the crown
        // mains that face the bench. Grazing facets receive less fill.
        const low=clip(.8+w)*clip(2.8*w-1.25)*
          (.63/(1+20*(v+.025+.17*u)**2)+.39/(1+110*(v-.34-.17*u)**2));
        entry[k+1]=entry[k+1]*(1-.65*body)+blueBody*low*(.84-.40*body)+Math.pow(pin,rig==='sunlight'?162:98)*
          (rig==='sunlight'?.85:rig==='indoor'?.54:.12)
      }
    }
    // Retain a little fill from the workshop so inset stones keep their
    // body colour. Light directions and dispersion follow one environment
    // at both motion and settled resolutions.
    const radiance=body?(x,y,z,a,b)=>{
      const old=studio(x,y,z,a,b);
      return old+body*(environment(x,y,z,a,b)-old)
    }:studio;
    const rgb=new Float32Array(193*3);
    for(let k=0;k<=192;k++) {
      const power=.79+.156*k/32+blueBody*(.15+.054*k/32);
      rgb[3*k]=Math.pow(R/peak,power);
      rgb[3*k+1]=Math.pow(G/peak,power);
      rgb[3*k+2]=Math.pow(B/peak,power);
    }
    for(let j=0,p=0;j<size;j++) {
      const sy=(j+.5)*2/size-1;
      // Invert the outline used by stoneOutline() so that facets reach
      // the entire pear tip and remain centred through the curved base.
      const xf=shape==='pear'?Math.sqrt(1-sy*sy)/(sy<.26?Math.sin((1+sy)*PI/2.52):Math.sqrt(1-((sy-.26)/.74)**2)):
        shape==='marquise'?Math.pow(1-sy*sy,-.275):1;
      for(let i=0;i<size;i++,p+=4) {
        const sx=(i+.5)*2/size-1;
        let x=xf*sx,y=sy;
        const ax=Math.abs(x),ay=Math.abs(y);
        const r=contour?Math.sqrt(x*x+y*y)/(contour[(Math.round(Math.atan2(x,-y)*512/PI))&1023]||1):
                emerald?Math.max(ax,ay,(ax+ay)/1.66):
                shape==='cushion'?Math.cbrt(ax*ax*ax+ay*ay*ay):Math.sqrt(x*x+y*y);
        if(!emerald&&!poly) {
          const m=Math.min(.982,r)/Math.sqrt(x*x+y*y+1e-16);
          x*=m; y*=m;
        } else if(r>.998) {x*=.998/r;y*=.998/r;}
        const crown=(((x+1)*.5*side|0)+((y+1)*.5*side|0)*side)*stride;
        const e=map[crown]*2;
        const pathDepth=clip(1-r*r);
        const tx=Math.min(side-1,Math.max(0,(x+1+pathDepth*lateral)*(.5*side)|0));
        const ty=Math.min(side-1,Math.max(0,(y+1+pathDepth*vertical)*(.5*side)|0));
        const q=(tx+ty*side)*stride;
        const ux=map[q+2],uy=map[q+3],uz=map[q+4],px=map[q+5],py=map[q+6],dist=map[q+7];
        const v0=ux*S+uy*A;
        const lx=ux*A-uy*S,ly=v0*E-uz*D,lz=v0*D+uz*E;
        const x0=px*A-py*S,y0=px*S+py*A,weight=uz<0?.48:1;
        const intensity=uz===0?.095:radiance(lx,ly,lz,x0,y0)*weight;
        // Split the reflected light around the green ray. The angular
        // separation results from the actual sequence of pavilion hits.
        // Inclusions in uploaded crops should not pick up synthetic fire.
        let red=0,blue=0;
        if(!tex&&uz!==0){
          const dx=map[q+8],dy=map[q+9],dz=map[q+10];
          const u=dx*A-dy*S,t=dx*S+dy*A,v=t*E-dz*D,w=t*D+dz*E;
          const a=map[q+11]*A-map[q+12]*S,b=map[q+11]*S+map[q+12]*A;
          red=.91*(weight*radiance(lx-u,ly-v,lz-w,x0-a,y0-b)-intensity);
          blue=.91*(weight*radiance(lx+u,ly+v,lz+w,x0+a,y0+b)-intensity)
        }
        // Light returning from the pavilion carries the body colour.
        // A longer path absorbs more light, especially near the girdle.
        const focus=pathDepth;
        const gain=albedo*(1.22+.17*clear-.103*Math.min(7,dist))*(.67+.33*focus);
        const m=gain*intensity+albedo*(.058*focus+fill)+blueBody*(.097*focus+.031);
        const path=3*Math.min(192,(dist*32+.5)|0);
        // White reflections lie above the coloured interior. A graduated
        // edge across the table and a narrow rim follow the key light.
        const gleam=clip(1-3.6*Math.abs(sy-.43*sx+.31+.19*S+.19*D));
        const glint=clip(1-3*Math.abs(sy+.10*sx+.65+.37*D))*clip(1-2*Math.abs(sx+.32));
        const line=sy-.5*sx+.21+.22*S+.27*D;
        const flash=clip(1-9*Math.abs(line))*clip(1.35-3.7*Math.abs(sx+.4));
        // The narrow return from a polished crown moves across a much
        // broader reflector. Use the environment seen by each facet,
        // so even very small accents catch light as the camera moves.
        const flare=tex?0:.41*clip((entry[e]-1.43)*1.93)**2*clip(1.24-r);
        const white=flare+.051*entry[e]*(1.26-.42*sx-.48*sy)+entry[e+1]*(1.22-.52*sx-.39*sy)
          +.95*(1-clear)*Math.max(0,m-1.08)+1.04*flash*flash*clip(entry[e]+.19)
          +.164*map[crown+1]*(1-.42*sy)+.33*clip(1-65*Math.abs(r-.985))
          +.18*gleam**2*clip(1.13-r)+.62*glint*clip(entry[e]*.98)
          // Diffuse studio fill transmitted through clear facets keeps
          // a colourless stone bright beside a dark one.
          +clear*(.031+.013*focus)+(tex?0:clear*clear*(.015+.031*focus));
        // A warm sweep and a cool overhead strip are most apparent
        // through clear facets and remain fixed to the light rig.
        const cast=clear*(.14*ly-.18*lx+.012);
        const deep=blueBody*clip(.40-.8*sy);
        // Deep corundum attenuates the red end of the spectrum on long
        // paths. The short crown reflection returns white at high energy.
        const pigment=white*(1+.075*blueBody-.39*deep);
        data[p]=channel(pigment+(m+gain*red)*rgb[path]*(1+cast-.59*deep)-.078*blueBody*(1-clip(white*3.15)));
        data[p+1]=channel(pigment*(1+.05*blueBody)+m*rgb[path+1]*(1-.09*blueBody)-.045*blueBody);
        data[p+2]=channel(white+(m+gain*blue)*rgb[path+2]*(1-cast-.21*blueBody-.15*deep)-.086*blueBody*(1-clip(m*1.12)));
        data[p+3]=255;

        // Keep the actual crop in the table and blend towards the cut
        // at the girdle to hide a small amount of background in the photo.
        if(tex&&r<.985){
          const weight=clip((.985-r)*7.4)*(1-.11*tilt);
          photograph(data,p,tex,(sx+1)*.5,(sy+1)*.5,weight,1+tilt*(.08*clip(m)-.04),tilt*clip(white)*58)
        }
      }
    }
    return {width:size,height:size,data};
  }
})();
