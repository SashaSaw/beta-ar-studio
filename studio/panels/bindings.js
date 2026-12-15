import * as T from 'three'
import {cloth} from './weave'

// Reuse the loom shader at the binding's own thread count. These are finish
// pieces, not independent cloth panels or additional catchments for rain.
export function wovenTrim(o,surface,loom){
 const g=o.geometry
 g.setAttribute('uv1',new T.Float32BufferAttribute(loom,2));cloth(o)
 const weave=o.userData.weave
 delete o.userData.weave;g.deleteAttribute('uv1')
 surface(o)
 const m=o.material,base=m.onBeforeCompile
 m.onBeforeCompile=s=>{
  base(s);weave(s)
  // Fade the geometric optics before the yarn spacing reaches one pixel.
  s.fragmentShader=s.fragmentShader.replace('smoothstep(.28,1.62,footprint)','smoothstep(.23,.67,footprint)')
 }
 m.customProgramCacheKey=()=>'wovenTrim'
}
const rings=24,step=rings+1
const systems=new WeakMap(),V=()=>new T.Vector3()
function rolledEdge(owner,surface){
 const src=owner.geometry.attributes
 const n=src.position.count/7
 const uv=[],loom=[],idx=[]
 const g=new T.BufferGeometry()
 const a=V(),b=V()
 const r=a.fromBufferAttribute(src.position,0).distanceTo(b.fromBufferAttribute(src.position,3))*.5
 const scale=/_seam|armhole|underarm/.test(owner.name)?.60:.84
 // Integer repeat around a closed edge, with warp parallel to its length.
 const count=Math.max(6,2*Math.round(r*scale*Math.PI/.000182))
 let distance=0
 for(let j=0;j<n;j++){
  if(j)distance+=a.fromBufferAttribute(src.position,j*7).distanceTo(b.fromBufferAttribute(src.position,(j-1)*7))
  for(let k=0;k<=rings;k++){
   const i=j*step+k
   uv.push(k/rings,distance/.018)
   loom.push(count*k/rings/4100,distance*1.23)
   if(k!==rings&&j!==n-1)idx.push(i,i+1,i+step,i+1,i+step+1,i+step)
  }
 }
 g.setIndex(idx);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*step*3),3))
 g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*step*3),3))
 const trim=new T.Mesh(g,new T.MeshStandardMaterial({map:owner.material.map,roughness:.65,side:T.DoubleSide}))
 trim.name=owner.name+'_woven'
 trim.userData.skipHardware=true;trim.frustumCulled=false;trim.raycast=()=>{}
 wovenTrim(trim,surface,loom)
 owner.material.visible=false;owner.castShadow=false;owner.add(trim)
 return {g,src,n,scale,version:-1}
}
export function setupBindings(model,surface){
 const rows=model.children.filter(o=>o.material?.name==='binding'&&o.geometry.attributes.position.count%7===0&&!/grip|^Main/.test(o.name))
 systems.set(model,rows.map(o=>rolledEdge(o,surface)))
}
const origin=V(),x=V(),y=V(),r=V(),a=V()
export function updateBindings(model){
 for(const row of systems.get(model)||[]){
  const {g,src,n,scale}=row,p=src.position
  if(row.version===p.version)continue
  row.version=p.version
  const {position,normal}=g.attributes
  for(let j=0;j<n;j++){
   // Reconstruct the first Fourier mode of the moving six-sided guide.
   origin.set(0,0,0);x.set(0,0,0);y.set(0,0,0)
   for(let l=0;l<6;l++){
    a.fromBufferAttribute(p,j*7+l)
    origin.add(a);x.addScaledVector(a,Math.cos(l*Math.PI/3));y.addScaledVector(a,Math.sin(l*Math.PI/3))
   }
   origin.multiplyScalar(1/6);x.multiplyScalar(scale/3);y.multiplyScalar(scale/3)
   for(let k=0;k<=rings;k++){
    const phase=k*2*Math.PI/rings,i=j*step+k
    r.copy(x).multiplyScalar(Math.cos(phase)).addScaledVector(y,Math.sin(phase))
    a.copy(origin).add(r).toArray(position.array,3*i)
    r.normalize().toArray(normal.array,3*i)
   }
  }
  position.needsUpdate=normal.needsUpdate=true
 }
}
