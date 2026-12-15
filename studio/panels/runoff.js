import * as T from 'three'
const systems=new WeakMap(),limit=3200,V=()=>new T.Vector3()
let seed=413
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function create(model,items,surface){
 const levels=[[9,6],[13,9],[24,16],[44,28]].map(([w,h])=>{
  const g=new T.SphereGeometry(1,w,h)
  for(const k of ['triA','triB','triC','waterInfo'])
   g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(limit*4),4).setUsage(T.DynamicDrawUsage))
  return g
 })
 const beads=new T.InstancedMesh(levels[0],new T.MeshPhysicalMaterial({
   color:0xe9f4fa,roughness:.072,ior:1.333,metalness:0,transparent:true,depthWrite:false,
   transmission:0,thickness:.001,attenuationColor:0xd2e5ee,attenuationDistance:.04
 }),limit)
 beads.frustumCulled=false;beads.userData.offset=V();beads.name='Beads';beads.raycast=()=>{}
 beads.instanceMatrix.setUsage(T.DynamicDrawUsage)
 surface(beads)
 beads.count=0;model.add(beads)
 const candidates=[]
 for(const item of items){
  const geo=item.o.geometry,w=Math.max(...geo.index.array.slice(0,3))
  item.w=w;item.h=geo.attributes.position.count/w
  item.hood=+/hood|crown|peak/i.test(item.o.name)
  for(let i=0;i<item.exposure.length;i++)if(i%w<w-1&&i+w<item.exposure.length)candidates.push([item,i])
 }
 const sys={beads,levels,candidates,pool:[],credit:0,merges:0,impacts:0,shed:0,bins:new Map()}
 systems.set(model,sys);return sys
}
export function resetWater(model){
 const s=systems.get(model);if(s){
  s.pool=[];s.beads.count=0;s.credit=0;s.impacts=s.merges=s.shed=0;s.beads.material.transmission=0
 }
}
const a=V(),b=V(),c=V(),du=V(),dv=V(),n=V(),mat=new T.Matrix4(),rot=new T.Quaternion(),scale=V(),axis=V().set(0,0,1)
const tangent=V(),cross=V(),basis=new T.Matrix4(),flow=V(),offset=V()
export function runoff(model,items,rate,dt,surface,rain,zoom,wind,cam){
 if(!rate&&!systems.get(model)?.pool.length)return {count:0,rendered:0,airborne:0,merges:0,impacts:0,shed:0,hoodRadiusMM:0}
 const s=systems.get(model)||create(model,items,surface)
 // Stratify by a prospective contact on the rain-facing, unoccluded cloth.
 // A drop and its eventual bead share one identity and the same moving triangle.
 s.credit+=dt*rate*6500
 while(s.credit>=1){
  s.credit--
  const [item,i]=s.candidates[Math.floor(rand()*s.candidates.length)]
  if(rand()>item.exposure[i]||s.pool.length>=limit)continue
  s.pool.push({item,u:i%item.w+rand(),v:Math.floor(i/item.w)+rand(),p:V(),r:.00031+rand()**1.44*(item.hood?.00079:.00106),
   speed:0,air:.27+rand()*.56,fall:2.5+rand()*2.1,age:0,retention:.58+rand()*.48})
 }
 // Keep the full simulation running. Only compact the render list once all
 // wind has settled at macro magnification. Allow extra travel for the hood.
 const clip=cam&&zoom>=4?new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse,model.matrixWorld):null
 const projected=V(),towardEye=axis.clone().applyQuaternion(model.quaternion.clone().invert())
 const bins=s.bins;bins.clear()
 let count=0,airborne=0,hoodMax=0
 s.beads.geometry=s.levels[zoom>80?3:zoom>22?2:zoom>3?1:0]
 const attr=s.beads.geometry.attributes
 for(const d of s.pool){
  const {o,w,h,saturation,exposure}=d.item,x=Math.floor(d.u),y=Math.floor(d.v)
  if(x<0||x>=w-1||y<0||y>=h-1){d.r=0;continue}
  // Match the two actual indexed triangles, including after a zip opens.
  const pos=o.geometry.attributes.position,i=y*w+x,f=d.u-x,t=d.v-y,flip=f+t>1
  const A=flip?i+w+1:i,B=flip?i+w:i+1,C=flip?i+1:i+w
  const v=flip?1-f:f,z=flip?1-t:t,u=1-v-z,slit=o.geometry.attributes.slit
  if(slit&&u*slit.getX(A)+v*slit.getX(B)+z*slit.getX(C)<0){d.r=0;continue}
  a.fromBufferAttribute(pos,A);b.fromBufferAttribute(pos,B);c.fromBufferAttribute(pos,C)
  du.subVectors(b,a);dv.subVectors(c,a);n.crossVectors(du,dv)
  if(n.lengthSq()<1e-17){d.r=0;continue}
  n.normalize()
  if(n.dot(tangent.fromBufferAttribute(o.geometry.attributes.normal,A))<0)n.negate()
  d.p.copy(a).addScaledVector(du,v).addScaledVector(dv,z)
  if(d.air>0){
   d.fall=Math.min(5.4,d.fall+dt*3.2)
   d.air=Math.max(0,d.air-dt*d.fall)
   if(!d.air){s.impacts++;d.age=0}
  }
  if(d.air>0){
   airborne++
   rot.setFromUnitVectors(axis,rain)
   scale.set(d.r*.8,d.r*.8,d.r+Math.min(.006,d.fall*.0013))
   offset.copy(d.p).addScaledVector(rain,-d.air)
  }else{
   d.age+=dt
   // The upper surface is prone to pooling. Once a bead breaks pinning,
   // shed volume as runoff instead of allowing an ever-larger sphere.
   const cap=d.item.hood?.00129:.00193
   d.r+=dt*(rate*exposure[i]*.00018-.000093)
   if(d.r>cap){d.r=cap;d.running=true}
   if(d.r<.00013||(d.running&&d.age>2.1)){d.r=0;s.shed++;continue}
   if(d.item.hood)hoodMax=Math.max(hoodMax,d.r)
   const X=Math.floor(d.p.x*248),Y=Math.floor(d.p.y*248),Z=Math.floor(d.p.z*248)
   const key=X+256*Y+65536*Z
   contact:for(let j=-1;j<=1;j++)for(let k=-256;k<=256;k+=256)for(let l=-65536;l<=65536;l+=65536){
    for(let other=bins.get(key+j+k+l);other;other=other.next){
     if(other.p.distanceToSquared(d.p)<(d.r+other.r)**2){
      const volume=other.r**3+d.r**3
      other.speed=(other.speed*other.r**3+d.speed*d.r**3)/volume
      const radius=Math.cbrt(volume),bound=other.item.hood?.00129:.00193
      other.r=Math.min(radius,bound)
      if(radius>bound){other.running=true;other.speed=Math.max(.079,other.speed)}
      d.r=0;s.merges++;break contact
     }
    }
   }
   if(!d.r)continue
   d.next=bins.get(key);bins.set(key,d)
   // Local metric converts downhill acceleration and wind shear into panel coordinates.
   if(flip){du.negate();dv.negate()}
   const L=du.lengthSq(),M=du.dot(dv),N=dv.lengthSq(),det=L*N-M*M
   if(det<1e-17){d.r=0;continue}
   flow.set(0,-1,0).add(wind);flow.addScaledVector(n,-n.dot(flow))
   if(d.item.hood&&d.r>.00109)d.running=true
   // Bias the water off shallow crown panels towards the brow.
   if(d.item.hood&&d.running&&Math.abs(n.y)>.74){
    flow.z+=.29;flow.x+=d.p.x*2.2;flow.addScaledVector(n,-n.dot(flow))
   }
   const drive=d.r*1000*flow.length()-d.retention*(1-.21*saturation.array[i])*(d.running?.13:1)
   d.speed=Math.min(.31,Math.max(0,d.speed+dt*(Math.max(0,drive)*.83-5.3*d.speed)))
   const step=dt*d.speed/det,fu=flow.dot(du),fv=flow.dot(dv)
   d.u+=step*(N*fu-M*fv);d.v+=step*(L*fv-M*fu)
   const wet=saturation.array,amount=dt*1.6+(d.age===dt?.18:0)
   wet[A]=Math.min(1,wet[A]+amount*u);wet[B]=Math.min(1,wet[B]+amount*v);wet[C]=Math.min(1,wet[C]+amount*z)
   saturation.needsUpdate=true
   // Water on the outside must not protrude through a thin shell lining.
   // Keep runoff active on the far side even when the bead is hidden.
   if(n.dot(towardEye)<-.06)continue
   tangent.copy(flow.lengthSq()>.00001?flow:du).normalize()
   cross.crossVectors(n,tangent).normalize()
   rot.setFromRotationMatrix(basis.makeBasis(tangent,cross,n))
   const squash=.27*Math.exp(-d.age*27)*Math.sin(d.age*75),stretch=1+Math.min(.48,d.speed*1.7)
   const height=Math.max(.6,1.01-86*d.r-squash),width=Math.sqrt(.8/(height*stretch))
   scale.set(d.r*width*stretch,d.r*width,d.r*height)
   offset.copy(d.p).addScaledVector(n,d.r*.23)
  }
  if(clip){
   projected.copy(offset).applyMatrix4(clip)
   const pad=d.item.hood?.15:.012
   if(projected.x<cam.left-pad||projected.x>cam.right+pad||projected.y<cam.bottom-pad||projected.y>cam.top+pad)continue
  }
  mat.compose(offset,rot,scale)
  attr.triA.setXYZW(count,a.x,a.y,a.z,u)
  attr.triB.setXYZW(count,b.x,b.y,b.z,v)
  attr.triC.setXYZW(count,c.x,c.y,c.z,z)
  attr.waterInfo.setXYZW(count,d.item.hood,d.air,d.r,d.speed)
  s.beads.setMatrixAt(count++,mat)
 }
 s.pool=s.pool.filter(d=>d.r)
 for(const k of ['triA','triB','triC','waterInfo']){
  attr[k].clearUpdateRanges();attr[k].addUpdateRange(0,count*4);attr[k].needsUpdate=true
 }
 s.beads.instanceMatrix.clearUpdateRanges();s.beads.instanceMatrix.addUpdateRange(0,count*16)
 s.beads.count=count;s.beads.instanceMatrix.needsUpdate=true

 return {count:s.pool.length-airborne,rendered:count,airborne,impacts:s.impacts,merges:s.merges,shed:s.shed,hoodRadiusMM:hoodMax*1000}
}
