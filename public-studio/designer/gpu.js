// The interactive preview uses the same millimetre mesh, finish response,
// facet atlases and camera fit as the offline renderer. Its transient buffers
// never modify project data. All final-quality renders remain CPU compatible.
(()=>{
'use strict';
const vertex=`#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 surface;
layout(location=3) in float part;
layout(location=4) in float side;
out float rail;
uniform mat3 camera;
uniform vec4 fit;
out vec3 n;
out vec3 uv;
out float depth;
out vec2 projected;
flat out int material;
void main(){
 vec3 p=camera*point;
 vec2 q=p.xy/(1.0-p.z/90.0);
 gl_Position=vec4(q*fit.xy+fit.zw,-p.z/100.0,1.0);
 rail=side;
 n=camera*normal;
 uv=surface;
 depth=p.z;
 projected=q;
 material=int(part);
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 n;
in vec3 uv;
in float depth;
in vec2 projected;
uniform vec4 shank;
uniform float foot;
flat in int material;
uniform sampler2D panels;
uniform sampler2D gems;
uniform sampler2D lettering;
uniform vec2 engraving;
uniform float sides[7];
uniform mat2 lighting;
uniform vec3 lightTint;
uniform vec2 levels;
uniform vec4 keyLight;
uniform float radius;
uniform vec3 tint;
uniform vec4 trim;
uniform vec3 inlayTint;
in float rail;
uniform int textureType;
uniform bool coolMetal;
out vec4 colour;
vec2 hammered(vec2 uv){
 vec2 c=floor(uv);
 vec2 best=vec2(2.);float second=10.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 q=c+vec2(float(i),float(j));
  vec2 d=uv-q-0.5-.415*vec2(
   sin(dot(q,vec2(18.31,4.45))+13.*sin(dot(q,vec2(4.73,-21.2)))),
   cos(dot(q,vec2(10.3,-42.7))+13.*cos(dot(q,vec2(21.2,4.73)))));
  if(dot(d,d)<dot(best,best)){second=dot(best,best);best=d;}else second=min(second,dot(d,d));
 }
 return best*.31*(.32+.68*clamp((second-dot(best,best))*6.,0.,1.));
}
// Sample the same octahedral, roughness-prefiltered light tent as CPU.
vec2 ringPanel(vec3 ray){
 ray.xy=lighting*ray.xy;
 vec3 l=ray/max(.0001,dot(abs(ray),vec3(1.)));
 vec2 pos=l.xy;
 if(l.z<0.)pos+=mix(vec2(l.z),vec2(-l.z),greaterThanEqual(l.xy,vec2(0.)));
 return texture(panels,(pos*95.999+96.5)/193.).rg*1.12;
}
void main(){
 vec3 N=n;
 float ao=uv.z;
 if(material>=2){
  int tile=material-2;
  vec2 atlas=(clamp(uv.xy,0.,1.)*(sides[tile]-1.)+vec2(.5+float(tile)*128.,.5))/vec2(textureSize(gems,0));
  vec2 normal=lighting*N.xy;
  vec2 spec=normal*N.z;
  vec2 a=spec+vec2(.23,-.135),b=spec+vec2(-.085,.28);
  float glint=.085/(1.+pow(dot(a*a,vec2(490.,145.)),2.))+.058/(1.+pow(dot(b*b,vec2(145.,680.)),2.));
  float alignment=2.*N.z*dot(vec3(normal,N.z),keyLight.xyz)-keyLight.z;
  float peak=clamp((alignment-.96)*25.,0.,1.);
  glint+=8.*keyLight.w*peak*peak;
  colour=vec4(lightTint*mix(texture(gems,atlas).rgb*ao*(1.012+.054*normal.y+levels.y),vec3(1.),glint*ao),1.);
  return;
 }
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 float soft=0.,grain=0.;
 if(abs(material)==1){
  vec2 mark=vec2(0.);
  if(textureType==1){mark=hammered(uv.xy*.86);soft=.26;}
  if(textureType==2){
   float line=sin(uv.y*61.+2.4*sin(19.*uv.y+.24*sin(uv.x))+.26*sin(uv.x*2.3));
   mark.y=line*.038+jitter*.056;
   grain=line*7.+jitter*12.;soft=.64;
  }
  if(textureType==1||textureType==2){
   vec3 T=cross(shank.xyz,N);
   N+=(T*mark.x+cross(N,T)*mark.y)*inversesqrt(dot(T,T)+.035);
  }
  if(textureType==3){N.xy+=jitter*vec2(.052,.047);grain=jitter*17.;soft=.97;}
 }
 N=normalize(N);
 vec3 V=vec3(projected/90.,-1.);
 vec3 R=reflect(V,N);
 vec3 p=vec3(projected*(1.-depth/90.),depth);
 float bounce=0.,reach=0.,reflected=0.;
 if(abs(material)==1){
  float along=dot(R,shank.xyz);
  float inward=dot(p,shank.xyz)*along-dot(p,R);
  float t=2.*max(0.,inward)/max(.001,dot(V,V)-along*along);
  reach=abs(uv.y+t*along)/(.5*shank.w+.12);
  bounce=clamp(t*.27,0.,1.)*clamp(1.65-1.25*reach,0.,1.)*(1.-soft*.64);
  if(bounce>0.){
   vec3 wall=p+t*R;
   wall-=dot(wall,shank.xyz)*shank.xyz;
   if(dot(wall,wall)>.001)reflected=ringPanel(reflect(R,normalize(wall))).g;
  }
 }
 float gap=projected.y-foot;
 if(gap<.7)ao*=1.-.39*clamp(.53-R.y,0.,1.)/(1.+17.*gap*gap);
 ao*=1.-.17*clamp((1.6+foot-projected.y)*.625,0.,1.)*clamp(.5-R.y,0.,1.);
 float rim=pow(max(0.,1.-abs(dot(V,N))),4.);
 float pDot=dot(p,R);
 float toLight=1./max(9.,sqrt(max(0.,pDot*pDot+radius*radius-dot(p,p)))-pDot);
 vec2 panel=ringPanel(R+p*toLight);
 R.xy=lighting*R.xy;
 N.xy=lighting*N.xy;
 float val=abs(material)==1?panel.g:panel.r;
 val+=bounce*(.109+.18*min(1.,reach*reach)+.67*reflected-.86*val);
 val=mix(val,.64+.19*sign(N.z)*N.y,soft*.54);
 val=(val-.58)*levels.x+.58+levels.y;
 float k=clamp((dot(R,keyLight.xyz)-.979)*48.,0.,1.);
 val+=(.78-val)*.36*rim+7.*keyLight.w*k*k*(1.-soft);
 if(val>.87)val=.87+.228*(val-.87)/(val-.642);
 float shine=clamp((val-.713)*2.57+.41*rim,0.,1.);
 float back=clamp(-depth*.1,0.,1.)*.055*(1.-shine);
 float energy=clamp(val*ao*(1.-back)+.055*rim,0.,1.12);
 float low=1.-clamp((val-.1)*1.2,0.,1.);
 vec3 base=tint;
 bool chill=coolMetal;
 if(trim.x>=0.&&material==1){
  float width=trim.y;
  float d=abs(rail)-width;
  if(trim.x==1.)d=abs(abs(rail)-.54)-width*.45;
  if(trim.x==2.)d=abs(rail-(.91-width*.57))-width*.57;
  if(trim.x==3.)d=abs(rail-(.84-width)*sin(uv.x*trim.z))-width;
  float edge=clamp(fwidth(d),.004,.075);
  float inside=1.-smoothstep(-edge,edge,d);
  base=mix(base,inlayTint,inside);
  if(inside>.5)chill=trim.w>.5;
  energy*=.84+.16*clamp(abs(d)/edge,0.,1.);
 }
 float cool=chill?(.48+.52*R.y)*low:0.;
 vec3 albedo=vec3(1.+.016*low-.102*cool,mix(base.gb,vec2(1.),shine-vec2(.37)*bounce));
 albedo.b+=chill?.22*cool-.083*low:-.065*low;
 float sky=(keyLight.w+.017)*(1.-.6*shine)*(R.y-.28*R.x);
 albedo+=sky*vec3(-1.,0.,1.33);
 float polish=abs(material)==1&&soft==0.?sin(uv.y*17.3+.15*uv.x)*sin(1.67*uv.x-2.7*uv.y):0.;
 vec3 rgb=lightTint*energy*albedo+(grain+jitter*4.3+polish*1.6)/255.;
 if(engraving.x>0.&&material==1){
  vec2 size=vec2(textureSize(lettering,0));
  float u=uv.x-(uv.x>0.?1.:-1.)*engraving.y;
  vec2 st=vec2(u,-uv.y)/engraving.x/size+.5;
  if(all(greaterThanEqual(st,vec2(0.)))&&all(lessThan(st,vec2(1.)))){
   vec2 offset=vec2(1./size.x,0.);
   float bevel=texture(lettering,st-offset).a-texture(lettering,st+offset).a;
   rgb=rgb*(1.-.72*texture(lettering,st).a)+bevel*.19;
  }
 }
 colour=vec4(rgb,1.);
}`;
function create(){
 const plane=document.createElement('canvas');
 const gl=plane.getContext('webgl2',{alpha:true,depth:true,antialias:true,failIfMajorPerformanceCaveat:true});
 if(!gl)return null;
 // A restored context has no shaders, buffers, textures or binding state.
 // Keep software frames running during the loss and rebuild on the same
 // canvas rather than consuming an extra mobile WebGL context.
 let render=initialize(gl,plane);
 if(!render)return null;
 plane.addEventListener('webglcontextlost',event=>{event.preventDefault();render=null});
 plane.addEventListener('webglcontextrestored',()=>{
  try{render=initialize(gl,plane)}catch{render=null}
 });
 return (...args)=>render?.(...args)||false
}
function initialize(gl,plane){
 const program=gl.createProgram();
 for(const [mode,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(mode);
  gl.shaderSource(shader,source);gl.compileShader(shader);
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return null}
 gl.useProgram(program);
 const loc=name=>gl.getUniformLocation(program,name);
 const shank=loc('shank'),foot=loc('foot'),radius=loc('radius'),keyLight=loc('keyLight');
 const trimLoc=loc('trim'),inlayTint=loc('inlayTint');
 const engraving=loc('engraving'),lightTint=loc('lightTint'),levels=loc('levels'),lighting=loc('lighting');
 const sides=loc('sides[0]'),sizes=new Float32Array(7);
 const camera=loc('camera'),fit=loc('fit'),tint=loc('tint'),textureType=loc('textureType'),coolMetal=loc('coolMetal');
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 for(let i=0;i<5;i++){
  gl.enableVertexAttribArray(i);
  gl.vertexAttribPointer(i,i>=3?1:3,gl.FLOAT,false,44,i===4?40:12*i)
 }
 for(const [unit,name] of ['panels','gems','lettering'].entries()){
  gl.activeTexture(gl.TEXTURE0+unit);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const param of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
  gl.uniform1i(loc(name),unit);
  if(unit===1)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,7*128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  if(unit===2)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 }
 gl.activeTexture(gl.TEXTURE1);
 const bytes=data=>new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
 let uploadedMark;
 let owner,layout,verts,faces,count,lastFinish,topology;
 function prepare(design,token){
  const c=design.cfg,meshes=window.ringMeshData(c,design.v,false);
  let size=0;count=0;
  for(const {p,n,m} of meshes){size+=p.length;count+=n*m*6}
  // Reshaping a rail moves its vertices, but usually leaves the triangle
  // connections intact. Reuse the upload buffer and static index map.
  const shape=meshes.map(m=>m.n+'x'+m.m).join(',');
  if(verts?.length!==size*11)verts=new Float32Array(size*11);
  const indices=topology===shape?null:new Uint32Array(count);
  let i=0,k=0;faces=[];
  for(const {p,n,m,mat} of meshes){
   const code=mat.gem?faces.push({mat})+1:mat;
   const start=i/11;
   let j=0;
   for(const a of p){
    for(let j=0;j<9;j++)verts[i++]=a[j];
    // The last vertex of a primitive supplies the flat material ID.
    const k=j++%(m+1);
    verts[i++]=code===1&&k>m/4&&k<=3*m/4?-1:code;
    verts[i++]=a[9]||0
   }
   if(indices)for(let x=0;x<n;x++)for(let y=0;y<m;y++){
    const a=start+x*(m+1)+y,b=a+m+1;
    indices[k++]=a;indices[k++]=b;indices[k++]=a+1;
    indices[k++]=b;indices[k++]=b+1;indices[k++]=a+1
   }
  }
  gl.bufferData(gl.ARRAY_BUFFER,verts,gl.DYNAMIC_DRAW);
  if(indices){
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
   topology=shape
  }
  const colour=window.ringTint(c);
  gl.uniform3fv(tint,colour);
  const trim=window.ringTrim(c);
  if(trim){
   gl.uniform4f(trimLoc,trim.kind,trim.width,trim.freq,+trim.cool);
   gl.uniform3fv(inlayTint,trim.tint)
  }else gl.uniform4f(trimLoc,-1,0,0,0);
  gl.uniform1i(coolMetal,c.metal==='silver'||c.metal==='white'?1:0);
  const mask=c.engraving&&window.engravingMask?.(c);
  if(mask){
   if(mask!==uploadedMark){
    gl.activeTexture(gl.TEXTURE2);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,mask.w,mask.h,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes(mask.data));
    gl.activeTexture(gl.TEXTURE1);
    uploadedMark=mask
   }
   const arc=Math.PI*(c.diameter+window.bandGauge(c,0).thickness);
   gl.uniform2f(engraving,Math.min(c.width*.89/mask.h,arc*.34/mask.span),!c.bare&&c.gems?.length?arc/2:0)
  }else gl.uniform2f(engraving,0,0);
  owner=token
 }
 // Lighting changes independently of geometry. Reuse the uploaded mesh.
 function uploadPanels(c,rig){
  const mapKey=rig+':'+c.finish;
  if(mapKey!==lastFinish){
   const id=['polished','hammered','brushed','satin'].indexOf(c.finish);
   gl.uniform1i(textureType,id);
   const gloss=window.ringPanels(0,rig),diffuse=window.ringPanels([0,.26,.64,.97][id]||0,rig);
   const map=new Uint8Array(2*gloss.length);
   for(let i=0;i<gloss.length;i++){
    map[2*i]=Math.round(gloss[i]*255/1.12);
    map[2*i+1]=Math.round(diffuse[i]*255/1.12)
   }
   gl.activeTexture(gl.TEXTURE0);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,193,193,0,gl.RG,gl.UNSIGNED_BYTE,map);
   gl.activeTexture(gl.TEXTURE1);lastFinish=mapKey
  }
 }
 // Use measured frame cost for motion only. Keep final renders and
 // downloadable artwork at full resolution even on memory-limited phones.
 const constrained=navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4;
 const ceiling=constrained?960:1440;
 let budget=ceiling,slow=0,fast=0;
 function draw(t,design,angle,token,width,ratio){
  if(gl.isContextLost())return false;
  const key=window.ringLayoutKey(design.cfg,design.v);
  if(owner!==token||key!==layout){prepare(design,token);layout=key}
  const start=performance.now();
  const {az=.46,elev=.59,roll=-.13,zoom=1}=angle;
  const {cos,sin}=Math;
  const z=[sin(az)*cos(elev),-sin(elev),cos(az)*cos(elev)];
  const x=[cos(az),0,-sin(az)],y=[sin(elev)*sin(az),cos(elev),sin(elev)*cos(az)];
  const r=x.map((a,i)=>a*cos(roll)+y[i]*sin(roll)),u=y.map((a,i)=>a*cos(roll)-x[i]*sin(roll));
  let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity,footX=0;
  const floorLine=window.ringFloor();
  // Match the fitted silhouette even on asymmetric shoulder profiles.
  for(let i=0;i<verts.length;i+=11){
   const a=verts[i],b=verts[i+1],c=verts[i+2];
   const q=1/(1-(a*z[0]+b*z[1]+c*z[2])/90);
   const sx=(a*r[0]+b*r[1]+c*r[2])*q,sy=(a*u[0]+b*u[1]+c*u[2])*q;
   const bin=32+Math.round(sx);
   if(-sy<floorLine[bin])floorLine[bin]=-sy;
   if(sy<bottom)footX=sx;
   left=Math.min(left,sx);right=Math.max(right,sx);bottom=Math.min(bottom,sy);top=Math.max(top,sy)
  }
  // A slow swipe or a gap between events is never a signal to pixelate.
  const floor=Math.min(ceiling,Math.max(650,Math.round(width*1.85)));
  const dpi=Math.max(2,Math.min(3,window.devicePixelRatio||1));
  const w=Math.max(floor,Math.min(budget,Math.round(width*dpi))),h=Math.round(w*ratio);
  const frame=angle.camera;
  const scale=frame?frame.scale*w:Math.min(.91*w/(right-left),.90*h/(top-bottom))*zoom;
  const dx=frame?frame.x*w:(w-scale*(left+right))/2,dy=frame?frame.y*h:(h+scale*(bottom+top))/2;
  token.view={camera:{x:dx/w,y:dy/h,scale:scale/w},
   clipped:left*scale+dx<0||right*scale+dx>w||dy-top*scale<0||dy-bottom*scale>h};
  if(!Number.isFinite(scale)||!count)return false;
  if(plane.width!==w||plane.height!==h){plane.width=w;plane.height=h}
  if(gl.drawingBufferWidth!==w||gl.drawingBufferHeight!==h)return false;
  gl.viewport(0,0,w,h);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform4f(shank,r[1],u[1],z[1],design.cfg.width);
  gl.uniform1f(foot,bottom);
  gl.uniformMatrix3fv(camera,false,[r[0],u[0],z[0],r[1],u[1],z[1],r[2],u[2],z[2]]);
  gl.uniform4f(fit,2*scale/w,2*scale/h,2*dx/w-1,1-2*dy/h);
  const profile=window.ringLightProfile(angle.light);
  const {cs,sn}=profile;
  uploadPanels(design.cfg,profile.rig);
  gl.uniform1f(radius,profile.radius);
  gl.uniform4f(keyLight,...profile.key,profile.bias);
  gl.uniformMatrix2fv(lighting,false,[cs,-sn,sn,cs]);
  gl.uniform3fv(lightTint,profile.tint);
  gl.uniform2f(levels,profile.contrast,profile.exposure);
  // Upload directly into the matching tile. Small accents keep a smaller
  // ray field; sampling from texel centres avoids bleeding between stones.
  for(const [i,f] of faces.entries()){
   const face=window.ringFace(f.mat.gem,az-(f.mat.angle||0)+profile.angle,elev,profile.rig,window.ringFacetView(f.mat,az,elev));
   if(f.face===face)continue;
   gl.texSubImage2D(gl.TEXTURE_2D,0,i*128,0,face.width,face.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes(face.data));
   sizes[i]=face.width;f.face=face
  }
  gl.uniform1fv(sides,sizes);
  gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
  if(gl.isContextLost())return false;
  const ctx=t.getContext('2d');
  if(t.width!==w||t.height!==h){t.width=w;t.height=h}else ctx.clearRect(0,0,w,h);
  ctx.drawImage(plane,0,0);
  window.ringShadow(ctx,profile,dx+(left+right)*.5*scale,dy-bottom*scale,(right-left)*scale,scale,footX*scale+dx,floorLine,dx,dy);
  const time=performance.now()-start;
  slow=time>18?slow+1:0;
  fast=time<9?fast+1:0;
  if(slow>=4){budget=Math.max(floor,w-96);slow=0}
  if(fast>=10){budget=Math.min(ceiling,budget+64);fast=0}
  return true
 }
 return draw
}
// Prewarm once on opening an interactive view, never for a static card.
let start=false,draw;
function warm(){
 if(start)return;
 start=true;
 const init=()=>{try{draw=create()}catch{draw=null}};
 if(window.requestIdleCallback)requestIdleCallback(init,{timeout:650});
 else setTimeout(init,80)
}
window.studioGPU={warm,draw(t,d,pose,token,width,ratio){
 if(pose.explode||pose.stack||d.cfg.gems?.length>7)return false;
 warm();
 if(!draw)return false;
 try{return draw(t,d,pose,token,width,ratio)}
 catch{draw=null;return false}
}};
})();
