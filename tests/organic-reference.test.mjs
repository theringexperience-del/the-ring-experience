// Analytic reference masks let these checks run without a canvas or photo files.
import test from 'node:test'
import assert from 'node:assert/strict'
globalThis.window = globalThis
for (const script of ['facets','render','photo','band-contour']) {
  await import('../public-studio/designer/' + script + '.js')
}
const {sin,cos,abs} = Math
function exposure(colorAt, angle=0) {
  const w=192, h=192, n=w*h, data=new Uint8ClampedArray(4*n)
  const fg=new Uint8Array(n), luma=fg.slice(), diff=fg.slice()
  for (let i=0; i<n; i++) {
    const x=i%w+.5-w/2, y=Math.floor(i/w)+.5-h/2
    fg[i]=+colorAt(x*cos(angle)+y*sin(angle), y*cos(angle)-x*sin(angle))
    luma[i]=fg[i]?98:245
    diff[i]=245-luma[i]
    data.set([luma[i],luma[i],luma[i],255],i*4)
  }
  return {w,h,n,data,luma,diff,fg,chroma:new Uint8Array(n),hue:new Uint8Array(n),noise:0}
}
test('The opening determines the ring angle when the broad shoulders dominate the photograph',()=>{
  const angle=.4
  const photo=exposure((x,y)=> (x/70)**2+(y/73)**2<1 && (x/59)**2+(y/48)**2>1, angle)
  const surface=BandContour.readSurface(photo,'silver')
  assert.ok(surface?.bore)
  assert.ok(abs(sin(surface.axis-angle))<.03)
})
test('A low view with a hidden bore still recovers a broad organic shoulder as editable controls',()=>{
  const photo=exposure((x,y)=>{
    if (abs(x)>76) return false
    const t=x/76, sweep=6*sin(4*t), half=(26+7*cos(t*5+.7))*Math.min(1,Math.sqrt(9*(1-abs(t))))
    return abs(y-sweep)<half
  },.13)
  const first=BandContour.fit(photo,17.3,{metal:'silver',stones:[]})
  assert.ok(first?.detected && first.checkBand)
  const result=BandContour.polish(photo,17.3,first)
  assert.equal(result.curve.length,128)
  assert.equal(result.widthCurve.length,32)
  assert.equal(result.thickness,first.thickness)
  assert.ok(abs(result.tilt-first.tilt)<1e-5)
  assert.equal(result.stones.length,0)
  assert.ok(Math.max(...result.curve)-Math.min(...result.curve)>.8)
})
test('A rectangular strip is not enough evidence to wrap a band',()=>{
  const photo=exposure((x,y)=>abs(x)<76&&abs(y)<31)
  assert.equal(BandContour.fit(photo,17.3,{metal:'silver',stones:[]}),undefined)
})
test('A single curved band can displace a weak twist suggestion, never a confident one',()=>{
  const photo=exposure((x,y)=>{
    if (abs(x)>76) return false
    const t=x/76, arc=Math.sqrt(Math.max(0,1-t*t))
    const face=16*arc, half=(9+1.8*sin(4*t))*Math.min(1,Math.sqrt(13*(1-abs(t))))
    return abs(abs(y-5*sin(4*t))-face)<half
  },.2)
  const hint={metal:'silver',style:'twist',checkBand:true,stones:[]}
  assert.equal(BandContour.fit(photo,17.3,{...hint,fitError:.006}),undefined)
  const fit=BandContour.fit(photo,17.3,{...hint,fitError:.044})
  assert.ok(fit?.detected && fit.style!=='twist' && fit.curve.length===128)
})
