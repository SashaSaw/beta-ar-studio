import * as T from 'three'
const systems=new WeakMap(),limit=2800,V=()=>new T.Vector3()
let seed=413
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function create(model,items,surface){
 const g=new T.SphereGeometry(1,8,6)
 g.setAttribute('onHood',new T.InstancedBufferAttribute(new Float32Array(limit),1))
 const beads=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0x283945,roughness:.085,metalness:.12,transparent:true,opacity:.68,depthWrite:false}),limit)
 beads.frustumCulled=false;beads.userData.offset=V();beads.name='Beads'
 surface(beads)
 beads.count=0;model.add(beads)
 const candidates=[]
 for(const item of items){
  const geo=item.o.geometry,w=Math.max(...geo.index.array.slice(0,3))
  item.w=w;item.h=geo.attributes.position.count/w
  for(let i=0;i<item.exposure.length;i+=2)candidates.push([item,i])
 }
 const sys={beads,candidates,pool:[],credit:0,merges:0}
 systems.set(model,sys);return sys
}
export function resetWater(model){
 const s=systems.get(model);if(s){s.pool=[];s.beads.count=0;s.credit=0}
}
const a=V(),b=V(),c=V(),e=V(),du=V(),dv=V(),n=V(),mat=new T.Matrix4(),rot=new T.Quaternion(),scale=V(),axis=V().set(0,0,1)
export function runoff(model,items,rate,dt,surface){
 if(!rate&&!systems.has(model))return
 const s=systems.get(model)||create(model,items,surface)
 s.credit+=dt*rate*5500
 while(s.credit>=1){
  s.credit--
  const [item,i]=s.candidates[Math.floor(rand()*s.candidates.length)]
  if(rand()>item.exposure[i]||s.pool.length>=limit)continue
  s.pool.push({item,u:i%item.w+rand(),v:Math.floor(i/item.w)+rand(),p:V(),r:.00038+rand()*.00106,speed:0})
 }
 const bins=new Map()
 let count=0
 for(const d of s.pool){
  const {o,w,h,saturation,exposure}=d.item,x=Math.floor(d.u),y=Math.floor(d.v)
  if(x<0||x>=w-1||y<0||y>=h-1){d.r=0;continue}
  const pos=o.geometry.attributes.position,i=y*w+x,f=d.u-x,t=d.v-y
  if(o.geometry.attributes.slit?.getX(i)<0){d.r=0;continue}
  a.fromBufferAttribute(pos,i);b.fromBufferAttribute(pos,i+1);c.fromBufferAttribute(pos,i+w);e.fromBufferAttribute(pos,i+w+1)
  du.subVectors(b,a).multiplyScalar(1-t).addScaledVector(e,t).addScaledVector(c,-t)
  dv.subVectors(c,a).multiplyScalar(1-f).addScaledVector(e,f).addScaledVector(b,-f)
  d.p.copy(a).lerp(b,f).lerp(c.lerp(e,f),t)
  n.crossVectors(du,dv).normalize()
  if(n.dot(a.fromBufferAttribute(o.geometry.attributes.normal,i))<0)n.negate()
  d.r=Math.min(.0034,d.r+dt*(rate*exposure[i]*.00082-.00014))
  if(d.r<.00018){d.r=0;continue}
  const X=Math.floor(d.p.x*150),Y=Math.floor(d.p.y*150),Z=Math.floor(d.p.z*150)
  const key=X+256*Y+65536*Z
  for(let j=-1;j<=1&&d.r;j++)for(let k=-256;k<=256&&d.r;k+=256)for(let l=-65536;l<=65536&&d.r;l+=65536){
   const other=bins.get(key+j+k+l)
   if(other&&d.p.distanceToSquared(other.p)<(d.r+other.r)**2){
    other.r=Math.cbrt(other.r**3+d.r**3);d.r=0;s.merges++
   }
  }
  if(!d.r)continue
  bins.set(key,d)
  // Solve the surface metric for gravity in the two local grid directions.
  const A=du.lengthSq(),B=du.dot(dv),C=dv.lengthSq(),det=A*C-B*B
  if(det<1e-16){d.r=0;continue}
  const slope=Math.sqrt(Math.max(0,1-n.y*n.y))
  d.speed=Math.max(0,d.speed+dt*(Math.max(0,d.r*1000*slope-1.14)*.68-5*d.speed))
  d.u+=dt*d.speed*(B*dv.y-C*du.y)/det;d.v+=dt*d.speed*(B*du.y-A*dv.y)/det
  saturation.array[i]=Math.min(1,saturation.array[i]+dt*.85);saturation.needsUpdate=true
  rot.setFromUnitVectors(axis,n);scale.set(d.r,d.r,d.r*.72)
  mat.compose(d.p.addScaledVector(n,.00018),rot,scale)
  s.beads.geometry.attributes.onHood.setX(count,+/hood|crown|peak/i.test(o.name))
  s.beads.setMatrixAt(count++,mat)
 }
 s.pool=s.pool.filter(d=>d.r);s.beads.geometry.attributes.onHood.needsUpdate=true;s.beads.count=count;s.beads.instanceMatrix.needsUpdate=true
 return {count,merges:s.merges}
}
