import {frontJoin,seatFront,seatSlider} from './placket'
import {settleJoin} from './silhouette'
import {createVents,openVents,fitVents} from './vents'
import {changedArms,poseArms} from './arms'
import {openFront,seamGroups,joinNormals} from './seam'
import * as T from 'three'
import {fit,control} from './fit'
const V=()=>new T.Vector3(),names=['Main','L_pocket','R_pocket','L_vent','R_vent','Internal','R_bicep']
for(const key of names){fit[key]=0;control(key,key.replace('_',' ')+' open')}
const rigs=new WeakMap()
function build(model){
 settleJoin(model)
 const tracks=names.map(name=>{
  const p=model.getObjectByName(name+'_tape').geometry.attributes.position,path=[]
  for(let i=3;i<p.count;i+=7){
   const x=V().fromBufferAttribute(p,i+3).sub(V().fromBufferAttribute(p,i-3)).normalize()
   path.push({p:V().fromBufferAttribute(p,i),x})
  }
  for(let i=0;i<path.length;i++){
   let f=path[i],y=path[Math.min(i+1,path.length-1)].p.clone().sub(path[Math.max(0,i-1)].p).normalize()
   f.z=V().crossVectors(f.x,y).normalize()
   f.q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f.x,y,f.z))
  }
  // Leave enough track beyond the slider nose for both plates and end stop.
  let length=0
  for(let i=1;i<path.length;i++)length+=path[i].p.distanceTo(path[i-1].p)
  return {name,path,limit:Math.max(.5,1-.013/length),angle:0,speed:0,last:0}
 })
 const parts=[]
 for(const o of model.children){
  if(!o.isMesh||o.isInstancedMesh||o.userData.skipHardware)continue
  const name=o.name,k=names.findIndex(n=>name.startsWith(n+'_')),main=k===0
  const internal=name==='Internal_chest_pocket',move=k>=0&&/slider|bridge|pull|grip/.test(name)
  const side=/^L_|^Left|^Zip/.test(name)?-1:/^R_|^Right|^Chest|^Internal/.test(name)?1:0
  const cut=internal?[5]:/front_shell|front_flank/.test(name)?[side<0?1:2]:/^R_outer_upper_sleeve$/.test(name)?[6]:[]
  const g=o.geometry
  if(/_(tape|channel)$/.test(name)){
   // Duplicate the centre column so the two lips have independent edges.
   const a=Array.from(g.index.array),count=g.attributes.position.count
   for(const [key,attr] of Object.entries(g.attributes)){
    const n=attr.itemSize,b=new Float32Array((count+count/7)*n);b.set(attr.array)
    for(let j=0;j<count/7;j++)b.set(attr.array.subarray((7*j+3)*n,(7*j+4)*n),(count+j)*n)
    g.setAttribute(key,new T.BufferAttribute(b,n))
   }
   for(let j=0;j<a.length;j+=3)if(a.slice(j,j+3).some(i=>i%7===4))for(let l=j;l<j+3;l++)if(a[l]%7===3)a[l]=count+Math.floor(a[l]/7)
   g.setIndex(a)
  }
  const p=g.attributes.position,rest=p.clone(),pt=V(),diff=V(),delta=V(),meta=[]
  for(let i=0;cut.length&&i<p.count;i++){
   pt.fromBufferAttribute(p,i)
   let best=.026**2,m
   for(const id of cut){
    const path=tracks[id].path
    // Record the closest point on the actual centreline. Sampling every
    // other row made the opening jump past the slider as it passed a fold.
    for(let j=0;j<path.length-1;j++){
     const f=path[j],b=path[j+1]
     if(pt.distanceToSquared(f.p)>best+.0004)continue
     diff.subVectors(pt,f.p);delta.subVectors(b.p,f.p)
     const u=T.MathUtils.clamp(diff.dot(delta)/Math.max(1e-12,delta.lengthSq()),0,1)
     diff.addScaledVector(delta,-u)
     const d=diff.lengthSq()
     if(d<best){
      best=d
      const lateral=Math.abs(diff.dot(delta.copy(f.x).lerp(b.x,u).normalize()))
      const depth=Math.abs(diff.dot(delta.copy(f.z).lerp(b.z,u).normalize()))
      // Bound the slit to this layer, including near sharply turning rails.
      m={id,t:(j+u)/(path.length-1),w:Math.max(lateral,Math.sqrt(Math.max(0,d-depth*depth)))+Math.max(0,depth-.006)}
     }
    }
   }
   if(m)meta.push([i,m])
  }
  const slit=new T.BufferAttribute(new Float32Array(p.count).fill(.04),1)
  g.setAttribute('slit',slit)
  parts.push({o,p,rest,side,k,main,move,meta,slit})
  o.frustumCulled=false
 }
 // Cache candidate host triangles along each pocket before deformation.
 // The front surface is curved enough to hide a straight ribbon at full travel.
 for(const {o,rest,side} of parts){
  const bicep=/^R_outer_upper_sleeve$/.test(o.name)
  if(!/^[LR]_front_(shell|flank|yoke)$/.test(o.name)&&!bicep)continue
  const path=tracks[bicep?6:(side<0?1:2)].path,idx=o.geometry.index.array
  for(let j=0;j<idx.length;j+=3){
   const a=V().fromBufferAttribute(rest,idx[j]),b=V().fromBufferAttribute(rest,idx[j+1]),c=V().fromBufferAttribute(rest,idx[j+2])
   for(const f of path)if(a.distanceToSquared(f.p)<.029**2)(f.contact??=[]).push({a,b,c})
  }
 }
 const rig={tracks,parts,seams:seamGroups(parts)};frontJoin(rig);createVents(rig);rigs.set(model,rig);return rig
}
const ray=new T.Ray(),hit=V()
function fitLip(pt,f,gap,rise){
 // GLB flips the pattern vertical axis. In the right-handed frame used to
 // orient the slider the third axis points into the garment.
 if(!f.contact){pt.addScaledVector(f.z,-gap*.11);return}
 ray.origin.copy(pt).addScaledVector(f.z,-.017)
 ray.direction.copy(f.z)
 let distance=.015
 for(const {a,b,c} of f.contact){
  if(!ray.intersectTriangle(a,b,c,false,hit))continue
  const delta=hit.sub(pt).dot(f.z)
  if(Math.abs(delta)<Math.abs(distance))distance=delta
 }
 if(distance!==.015)pt.addScaledVector(f.z,T.MathUtils.clamp(distance-rise,-.009,.009))
 else pt.addScaledVector(f.z,-gap*.12)
}
function width(t,q){return t<=0||t>=q?0:.012*Math.sin(Math.PI*t/q)*q}
export function hardware(model,dt,wind,from,time){
 const rig=rigs.get(model)||build(model),{tracks,parts}=rig
 let changed=changedArms(model,rig)||!rig.ready;rig.ready=true
 for(const [k,r] of tracks.entries()){
  const q=fit[r.name],h=Math.min(.04,dt)
  if(q!==r.last)changed=true
  r.speed+=h*(wind*13*Math.sin(time*5+k+from*.017)-36*r.angle-5*r.speed)+2*(q-r.last)
  r.angle=T.MathUtils.clamp(r.angle+h*r.speed,-.63,.63);r.last=q
  r.open=q*r.limit
  const a=r.open*(r.path.length-1),f=r.path[Math.floor(a)],b=r.path[Math.ceil(a)]
  r.p=f.p.clone().lerp(b.p,a%1)
  r.q=f.q.clone().slerp(b.q,a%1).multiply(r.path[0].q.clone().invert())
  r.swing=new T.Quaternion().setFromAxisAngle(f.z,r.angle).multiply(r.q)
 }
 const centre=tracks[0].p.y,pt=V(),amount=fit.Main**.3
 for(const {o,p,rest,side,k,main,move,meta,slit} of parts){
  if(k===3||k===4||(!changed&&!move))continue
  const r=tracks[k],name=o.name,sleeve=/^[LR]_(outer|rear)_/.test(name),strip=/_(channel|tape)$/.test(name)
  for(let i=0;i<p.count;i++){
   pt.fromBufferAttribute(rest,i)
   let sign=side
   if(move)pt.sub(r.path[0].p).applyQuaternion(/pull|grip/.test(name)?r.swing:r.q).add(r.p)
   else if(strip){
    const count=r.path.length*7,j=i>=count?i-count:Math.floor(i/7)
    const edge=i>=count?1:i%7<=3?-1:1
    if(main)sign=edge*Math.sign(r.path[j].x.x)
    if(!main){
     const gap=width(j/(r.path.length-1),r.open)
     pt.addScaledVector(r.path[j].x,edge*gap)
     fitLip(pt,r.path[j],gap,name.endsWith('_channel')?.00197:.00114)
    }
   }else if(main)sign=/teeth|edge/.test(name)?(name.endsWith('_1')?1:-1):1
   if(!(main&&move))openFront(pt,sign,centre,sleeve?amount*T.MathUtils.smoothstep(pt.y,-.078,-.012):amount)
   pt.toArray(p.array,i*3)
  }
  // A narrow overlap under the seal protects against sub-pixel pinholes.
  // These distances are in cloth space and move with the same triangles.
  for(const [i,m] of meta)slit.setX(i,m.w+.00055-width(m.t,tracks[m.id].open))
  slit.needsUpdate=true;p.needsUpdate=true
 }
 if(changed){
  openVents(rig)
  poseArms(model,rig);seatFront(rig.front)
  rig.revision=(rig.revision||0)+1
  for(const {o,k} of parts)if(k!==3&&k!==4&&o.geometry.index)o.geometry.computeVertexNormals()
  joinNormals(rig.seams)
 }else poseArms(model,rig,true)
 seatSlider(rig.front)
 fitVents(rig,changed)
 return rig
}
