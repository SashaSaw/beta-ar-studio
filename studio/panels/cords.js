// Local units are millimetres. Fit each assembly to its moving anchor before
// weather deformation so the hardware and its supporting fabric sample one field.
import * as T from 'three'
import {fit,travelMM} from './fit'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const V=(...a)=>new T.Vector3(...a),PI=Math.PI,TAU=2*PI,cache=new WeakMap()
const tube=(points,r,s=18,k=8)=>new T.TubeGeometry(new T.CatmullRomCurve3(points),s,r,k,false)
const torus=(r,t,y)=>new T.TorusGeometry(r,t,10,44).rotateX(PI/2).translate(0,y,0)
function turned(profile){
 return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),48)
}
function merge(list){
 return mergeGeometries(list.map(g=>{
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  return g
 }))
}
// Two opposed yarn families weave around a flexible cylindrical core.
// Alternating radial excursions switch the over/under order at intersections.
function braid(points,r,pitch){
 const curve=new T.CatmullRomCurve3(points),len=curve.getLength(),count=8
 const steps=Math.ceil(len/pitch*count*6),frames=curve.computeFrenetFrames(steps,false)
 const layers=[[],[]]
 for(let hand=0;hand<2;hand++)for(let j=0;j<count;j++){
  const path=[]
  for(let i=0;i<=steps;i++){
   const turn=TAU*i/steps*len/pitch,angle=TAU*j/count+(hand?-turn:turn)
   const lift=1+(hand?-1:1)*.093*Math.cos(count*turn+j*PI)
   path.push(curve.getPointAt(i/steps).addScaledVector(frames.normals[i],r*.86*lift*Math.cos(angle))
    .addScaledVector(frames.binormals[i],r*.86*lift*Math.sin(angle)))
  }
  layers[hand].push(tube(path,r*.157,steps,6))
 }
 return layers.map(merge)
}
function pull(){
 const shape=new T.Shape()
 shape.moveTo(-2.1,14.7);shape.quadraticCurveTo(-2.55,14.7,-2.65,15.7)
 shape.lineTo(-4.22,37.9);shape.bezierCurveTo(-4.55,44.1,4.55,44.1,4.22,37.9)
 shape.lineTo(2.65,15.7);shape.quadraticCurveTo(2.55,14.7,2.1,14.7);shape.closePath()
 const eye=new T.Path();eye.absarc(0,38,1.92,0,TAU,false);shape.holes.push(eye)
 const grip=new T.ExtrudeGeometry(shape,{depth:1.62,curveSegments:20,bevelThickness:.42,bevelSize:.34,bevelSegments:5})
 grip.translate(0,0,-.81)
 const ribs=[]
 for(const side of [-1,1]){
  for(let i=0;i<12;i++){
   const y=18.6+1.33*i,w=1.7+.094*i,z=1.19*side
   ribs.push(tube([V(-w,y,z),V(0,y+.72,z),V(w,y,z)],.225,18,12))
   for(const x of [-w,w])ribs.push(new T.SphereGeometry(.225,12,8).translate(x,y,z))
  }
  ribs.push(new T.TorusGeometry(2.57,.21,10,40).translate(0,38,1.23*side))
 }
 // Thread the two tails through the ring, returning into the grip throat.
 const loop=[V(-1.08,16,0),V(-1.15,12,-.85),V(-.58,6.2,-2.14),V(0,3.86,-.4),
             V(.36,4.6,1.72),V(.68,7,2.16),V(1.17,12,.7),V(1.12,16,0)]
 const geometry=[
  ['grip',grip],['tread',merge(ribs)],['core',tube(loop,.79,50,14)],
  ...braid(loop,1.04,7.4).map((g,i)=>['strand'+i,g,true])
 ]
 for(const [,g] of geometry){
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const k=Math.max(0,p.getY(i)-7)/36
   p.setZ(i,p.getZ(i)+k*7.4)
   p.setX(i,p.getX(i)+k*.86)
  }
  g.computeVertexNormals()
 }
 return geometry
}
function barrel(){
 const casing=turned([[1.59,-5.3],[2.74,-5.3],[3.23,-5.16],[3.45,-4.87],[3.5,-4.4],[3.5,4.35],
  [3.38,4.85],[3.01,5.16],[2.35,5.36],[1.6,5.36],[1.59,-5.3]])
 const bands=[torus(3.43,.17,-4.26),torus(3.43,.17,4.26),torus(1.66,.15,5.32),torus(1.66,.15,-5.26)]
 const flutes=[]
 for(let i=0;i<32;i++){
  const a=i*TAU/32
  if(Math.cos(a)>.64)continue
  flutes.push(new T.CapsuleGeometry(.125,6.54,3,7).translate(3.47*Math.sin(a),0,3.47*Math.cos(a)))
 }
 const button=turned([[0,-.88],[2.49,-.88],[2.49,-.17],[2.41,.12],[2.14,.32],[0,.32]])
 button.rotateX(PI/2).translate(0,0,4.08)
 const thumb=[new T.TorusGeometry(2.57,.2,12,48).translate(0,0,3.51),
  turned([[0,-1.4],[2.65,-1.4],[2.65,.13],[2.56,.39],[0,.39]]).rotateX(PI/2).translate(0,0,3.13)]
 for(let i=-2;i<=2;i++){
  const w=Math.sqrt(3.6-.49*i*i)
  thumb.push(new T.CapsuleGeometry(.116,2*w,3,7).rotateZ(PI/2).translate(0,.7*i,4.42))
 }
 return [['lock',casing],['edge',merge(bands)],['tread',merge(flutes)],['button',button],['rubber',merge(thumb)],
 ['core',new T.CylinderGeometry(1.54,1.49,11.14,24).translate(0,.15,0)]]
}
function eyelet(){
 // Flanged ferrule with a 3.7 mm bore, rolled lip and reverse washer.
 return [['rubber',turned([[1.85,-1.37],[4.45,-1.37],[4.9,-1.06],[4.9,.08],[4.36,.48],[2.51,.78],[1.85,.78],[1.85,-1.37]])],
  ['edge',merge([torus(2.15,.32,.84),torus(3.8,.16,.53),torus(2.09,.24,-1.31)])],
  ['liner',new T.CylinderGeometry(2.23,2.23,.31,32).translate(0,-1.42,0)]]
}
function centre(attr,row){
 const p=V()
 for(let i=0;i<8;i++)p.add(V().fromBufferAttribute(attr,row*9+i))
 return p.multiplyScalar(.125)
}
function basis(y,z){
 const x=V().crossVectors(y,z).normalize()
 return new T.Matrix4().makeBasis(x,y,V().crossVectors(x,y).normalize())
}
const tones={liner:[0x0b0b0c,.93],grip:[0x24262a,.52],tread:[0x48494b,.64],core:[0x101115,.8],
 strand0:[0x353535,.71],strand1:[0x1f2020,.63],lock:[0x242426,.48],edge:[0x5b5a57,.37],
 rubber:[0x171717,.71],button:[0x3f403e,.57]}
let shapes
// Fixed part-local coordinates keep the grain steady during hinge motion.
function finish(o,shape,braid){
 o.geometry.setAttribute('toolPoint',shape.attributes.position)
 const m=o.material,weather=m.onBeforeCompile
 m.customProgramCacheKey=()=>braid?'nylonCord':'mouldedGrip'
 m.onBeforeCompile=s=>{
  weather(s)
  s.vertexShader='attribute vec3 toolPoint; varying vec3 grainPoint; varying vec2 fibre;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ngrainPoint=toolPoint;fibre=uv;')
  s.fragmentShader=`
   varying vec3 grainPoint;
   varying vec2 fibre;
   float seedGrain(vec3 k){
    vec3 p=fract(k*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yxz+33.33);
    return fract((p.x+p.y)*p.z);
   }
   float toolGrain(vec3 p){
    vec3 k=floor(p),v=fract(p);v=v*v*(3.-2.*v);
    vec3 x=vec3(1.,0.,0.),y=x.zxy,z=x.yzx;
    return mix(mix(mix(seedGrain(k),seedGrain(k+x),v.x),mix(seedGrain(k+y),seedGrain(k+y+x),v.x),v.y),
               mix(mix(seedGrain(k+z),seedGrain(k+z+x),v.x),mix(seedGrain(k+y+z),seedGrain(k+vec3(1.)),v.x),v.y),v.z)-.5;
   }
   `+s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   float footprint=max(length(dFdx(grainPoint)),length(dFdy(grainPoint)));
   float pebble=toolGrain(grainPoint*15.)*(1.-smoothstep(.032,.14,footprint));
   float dust=toolGrain(grainPoint*48.)*(1.-smoothstep(.008,.045,footprint));
   float grain=.76*pebble+.54*dust;
   ${braid?`
    float twist=(fibre.y*19.+fibre.x*55.)*6.2831853;
    grain+=.38*sin(twist)*(1.-smoothstep(.6,3.,fwidth(twist)));
   `:''}
   diffuseColor.rgb*=1.+.64*grain;
   roughnessFactor=clamp(roughnessFactor+.22*grain,.2,.94);
   vec3 ddx=normalize(dFdx(vViewPosition)),ddy=normalize(dFdy(vViewPosition));
   normal=normalize(normal+.24*(ddx*pebble+ddy*dust));
   `)
 }
}
// Cut the opening inside the flange in both visible and shadow passes.
// Position is in the posed yoke before the shared wind displacement.
function bore(host,anchor){
 const depth=host.customDepthMaterial
 if(!depth)return
 const m=host.material,shade=m.onBeforeCompile,shadow=depth.onBeforeCompile
 const hole=s=>{
  s.uniforms.eyeCentre={value:anchor}
  s.fragmentShader='varying vec3 eyeOffset;\n'+s.fragmentShader.replace('void main() {',
    'void main() { if(dot(eyeOffset,eyeOffset)<4.84e-6)discard;')
 }
 m.onBeforeCompile=s=>{
  shade(s)
  s.vertexShader='varying vec3 eyeOffset; uniform vec3 eyeCentre;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n eyeOffset=position-eyeCentre;')
  hole(s)
 }
 depth.onBeforeCompile=s=>{shadow(s);hole(s)}
 for(const mat of [m,depth]){
  const key=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>key+'-eyelet'
  mat.needsUpdate=true
 }
}
// Slide a fixed-length braided stock through the bore. Each cross section
// is located by its distance back from the moving lock, not a normalised
// spline coordinate, so the yarn pitch stays constant during pull.
const stock=98
function route(normal,delta,axis,tension){
 const throat=normal.clone().multiplyScalar(1.55)
 const span=new T.CubicBezierCurve3(throat,throat.clone().addScaledVector(normal,8+6*tension),
  delta.clone().addScaledVector(axis,-12-10*tension),delta)
 const length=span.getLength()+1.55
 // Short arc-length table shared by the core and all sixteen filaments.
 const frames=new Float32Array(12*(stock*5+2))
 const x=V().crossVectors(normal,axis).normalize(),y=V(),z=V(),centre=V()
 for(let k=0;k<frames.length;k+=12){
  const s=k/60+length-stock
  if(s<=1.55){
   y.copy(normal);centre.copy(normal).multiplyScalar(Math.max(-1.45,s))
  }else{
   const t=Math.min(1,(s-1.55)/(length-1.55))
   span.getPointAt(t,centre);span.getTangentAt(t,y)
  }
  z.crossVectors(x,y).normalize()
  x.toArray(frames,k);y.toArray(frames,k+3);z.toArray(frames,k+6);centre.toArray(frames,k+9)
 }
 return (p,n)=>{
  for(let i=0;i<p.count;i++){
   const d=Math.max(0,Math.min(stock,p.getY(i)))*5,j=Math.floor(d)*12,t=d%1
   const a=p.getX(i),b=p.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i)
   for(let c=0;c<3;c++){
    const k=j+c,h=3*i+c
    const X=frames[k]*(1-t)+frames[k+12]*t,Y=frames[k+3]*(1-t)+frames[k+15]*t,Z=frames[k+6]*(1-t)+frames[k+18]*t
    p.array[h]=frames[k+9]*(1-t)+frames[k+21]*t+X*a+Z*b
    n.array[h]=X*nx+Y*ny+Z*nz
   }
  }
 }
}
function build(model,rig,surface){
 if(!shapes)shapes={pull:pull(),barrel:barrel(),eyelet:eyelet()}
 const tasks=[]
 function assembly(source,defs){
  const list=defs.map(([name,geo,detail])=>{
   const [color,roughness]=tones[name],mat=new T.MeshStandardMaterial({color,roughness,metalness:name==='edge'?.47:.04})
   const o=new T.Mesh(geo.clone(),mat)
   o.name=source.name+'_'+name
   o.userData.offset=source.userData.offset.clone();o.userData.skipHardware=true
   o.frustumCulled=false;model.add(o);surface(o);finish(o,geo,detail)
   if(detail)o.castShadow=false
   return {o,geo,detail}
  })
  const previous=new T.Matrix4()
  let braided=false
  return (matrix,zoom,bend)=>{
   if(!bend&&previous.equals(matrix)&&braided===(zoom>5))return
   previous.copy(matrix);braided=zoom>5
   const rotation=new T.Matrix3().getNormalMatrix(matrix)
   for(const {o,geo,detail} of list){
    o.visible=!detail||zoom>5
    if(!o.visible)continue
    const {position:p,normal:n}=o.geometry.attributes
    p.copyArray(geo.attributes.position.array)
    n.copyArray(geo.attributes.normal.array)
    if(bend)bend(p,n)
    p.applyMatrix4(matrix);p.needsUpdate=true
    n.applyNormalMatrix(rotation);n.needsUpdate=true
    o.geometry.boundingSphere=null
   }
  }
 }
 for(const track of rig.tracks){
  const ring=model.getObjectByName(track.name+'_pull_ring'),p=ring.geometry.attributes.position
  for(const suffix of ['braided_pull','pull_tab','grip_edge']){
   const o=model.getObjectByName(track.name+'_'+suffix)
   o.visible=false;o.raycast=()=>{}
  }
  const attach=assembly(ring,shapes.pull)
  tasks.push(zoom=>{
   const left=centre(p,13).lerp(centre(p,14),.5),right=centre(p,0),top=centre(p,20),bottom=centre(p,7)
   const y=bottom.sub(top).normalize(),front=V().crossVectors(y,right.clone().sub(left)).normalize()
   attach(basis(y,front).scale(V(.001,.001,.001)).setPosition(right.lerp(left,.5)),zoom)
  })
 }
 for(const side of ['L','R']){
  const rope=model.getObjectByName(side+'_elastic'),lock=model.getObjectByName(side+'_lock')
  const host=model.getObjectByName(side+'_front_yoke'),yoke=host.geometry.attributes
  for(const o of [rope,lock]){
   o.visible=false;o.raycast=()=>{}
   o.userData.offset.copy(host.userData.offset)
  }
  const snap=assembly(lock,shapes.barrel),eye=assembly(rope,shapes.eyelet)
  if(!shapes.tail){
   const points=[V(),V(0,stock/2,0),V(0,stock,0)]
   shapes.tail=[['core',tube(points,1.06,196,14)],...braid(points,1.38,9.8).map((g,i)=>['strand'+i,g,true])]
  }
  const join=assembly(rope,shapes.tail),anchor=V()
  bore(host,anchor)
  let revision,previous,braided
  tasks.push(zoom=>{
   if(revision===rig.revision&&previous===fit.cinch&&braided===(zoom>5))return
   revision=rig.revision;previous=fit.cinch;braided=zoom>5
   const i=3*49+15,normal=V().fromBufferAttribute(yoke.normal,i).normalize()
   anchor.fromBufferAttribute(yoke.position,i)
   const sign=side==='L'?-1:1
   const delta=V(sign*(7+6*fit.cinch),-29-travelMM*fit.cinch,21+3*fit.cinch)
   const end=anchor.clone().addScaledVector(delta,.001)
   const axis=V(sign*.18,-1,.08).normalize(),scale=V(.001,.001,.001)
   eye(basis(normal,V(0,1,0)).scale(scale).setPosition(anchor),zoom)
   join(new T.Matrix4().makeScale(.001,.001,.001).setPosition(anchor),zoom,route(normal,delta,axis,fit.cinch))
   snap(basis(axis,normal).scale(scale).setPosition(end),zoom)
  })
 }
 return tasks
}
export function updateCords(model,rig,zoom,spread,surface,elapsed){
 if(!cache.has(model))cache.set(model,build(model,rig,surface))
 for(const task of cache.get(model))task(zoom)
}
