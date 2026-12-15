import * as T from 'three'
import {fit,control} from './fit'
const V=()=>new T.Vector3(),names=['Main','L_pocket','R_pocket','L_vent','R_vent','Internal']
for(const key of names){fit[key]=0;control(key,key.replace('_',' ')+' open')}
const rigs=new WeakMap()
function build(model){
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
  return {name,path,angle:0,speed:0,last:0}
 })
 const parts=[]
 for(const o of model.children){
  const name=o.name,k=names.findIndex(n=>name.startsWith(n+'_')),main=k===0
  const internal=name==='Internal_chest_pocket',move=k>=0&&/slider|bridge|pull|grip/.test(name)
  const side=/^L_|^Zip/.test(name)?-1:1
  const front=/^[LR]_(front|pocket|lock|elastic)|^Chest|^Internal|^Zip/.test(name)
  const cut=internal?[5]:/front_shell|front_flank/.test(name)?[side<0?1:2,side<0?3:4]:/rear_|outer_|back_/.test(name)?[side<0?3:4]:[]
  if(!front&&k<0&&!cut.length)continue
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
  const p=g.attributes.position,rest=p.clone(),pt=V(),diff=V(),meta=[]
  for(let i=0;i<p.count;i++){
   pt.fromBufferAttribute(p,i)
   let best=.026**2,m
   for(const id of cut){
    const path=tracks[id].path
    for(let j=0;j<path.length;j+=2){
     const f=path[j],d=pt.distanceToSquared(f.p)
     if(d<best){
      best=d;diff.subVectors(pt,f.p)
      m={id,t:j/(path.length-1),w:diff.dot(f.x),depth:diff.dot(f.z)}
     }
    }
   }
   if(m)meta.push([i,m])
  }
  const slit=new T.BufferAttribute(new Float32Array(p.count).fill(.04),1)
  g.setAttribute('slit',slit)
  parts.push({o,p,rest,front,side,k,main,move,meta,slit})
  o.frustumCulled=false
 }
 const rig={tracks,parts};rigs.set(model,rig);return rig
}
function width(t,q){return t<=0||t>=q?0:.012*Math.sin(Math.PI*t/q)*q}
export function hardware(model,dt,wind,from,time){
 const rig=rigs.get(model)||build(model),{tracks,parts}=rig
 let changed=!rig.ready;rig.ready=true
 for(const [k,r] of tracks.entries()){
  const q=fit[r.name],h=Math.min(.04,dt)
  if(q!==r.last)changed=true
  r.speed+=h*(wind*13*Math.sin(time*5+k+from*.017)-36*r.angle-5*r.speed)+2*(q-r.last)
  r.angle=T.MathUtils.clamp(r.angle+h*r.speed,-.63,.63);r.last=q
  const a=q*(r.path.length-1),f=r.path[Math.floor(a)],b=r.path[Math.ceil(a)]
  r.p=f.p.clone().lerp(b.p,a%1)
  r.q=f.q.clone().slerp(b.q,a%1).multiply(r.path[0].q.clone().invert())
  r.swing=new T.Quaternion().setFromAxisAngle(f.z,r.angle).multiply(r.q)
 }
 const centre=tracks[0].p.y,pt=V()
 for(const {o,p,rest,front,side,k,main,move,meta,slit} of parts){
  if(!changed&&!move)continue
  const r=tracks[k],name=o.name,strip=/_(channel|tape)$/.test(name)
  for(let i=0;i<p.count;i++){
   pt.fromBufferAttribute(rest,i)
   let sign=side
   if(move)pt.sub(r.path[0].p).applyQuaternion(/pull|grip/.test(name)?r.swing:r.q).add(r.p)
   else if(strip){
    const count=r.path.length*7,j=i>=count?i-count:Math.floor(i/7)
    const edge=i>=count?1:i%7<=3?-1:1
    if(main)sign=edge*Math.sign(r.path[j].x.x)
    if(!main){
     const gap=width(j/(r.path.length-1),r.last)
     pt.addScaledVector(r.path[j].x,edge*gap).addScaledVector(r.path[j].z,gap*.31)
    }
   }else if(main)sign=/teeth|edge/.test(name)?(name.endsWith('_1')?1:-1):1
   if((front||main)&&!(main&&move)){
    const w=Math.max(0,1-Math.max(0,Math.abs(pt.x)-.01)/.19),g=Math.max(0,pt.y-centre)
    const gap=(.096*Math.tanh(g*3.7))*w*T.MathUtils.smoothstep(pt.z,0,.086)*fit.Main**.3
    pt.x+=sign*gap;pt.z+=gap*(.36-.52*w)
   }
   pt.toArray(p.array,i*3)
  }
  for(const [i,m] of meta)slit.setX(i,Math.abs(m.w)-width(m.t,tracks[m.id].last)+Math.max(0,Math.abs(m.depth)-.009))
  slit.needsUpdate=true;p.needsUpdate=true
  if(move||changed&&(front||main||strip))o.geometry.computeVertexNormals()
 }
}
