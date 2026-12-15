// A vent follows an existing pattern cut: gusset → four-way underarm
// junction → body flank. Both halves have the same material coordinates.
// No pixels are clipped from the shell to create this opening.
import * as T from 'three'
const V=(...v)=>new T.Vector3(...v)
const read=(a,i)=>V().fromBufferAttribute(a,i)
const write=(p,i,v)=>p.setXYZ(i,v.x,v.y,v.z)
const start=42,finish=21,end=start+finish
const isFront=o=>/_(outer|front)_/.test(o.name)
const bindingKey=(o,i)=>o.name+'/'+i
function makeVent(rig,track,side){
 const prefix=side<0?'L_':'R_'
 const get=name=>rig.parts.find(e=>e.o.name===prefix+name)
 const strips=[get('vent_tape'),get('vent_channel')]
 const moving=rig.parts.filter(e=>e.move&&e.k===rig.tracks.indexOf(track))
 const hosts=[true,false].map(front=>{
  const arm=get((front?'outer':'rear')+'_gusset')
  const body=get((front?'front':'back')+'_flank')
  return Array.from({length:end+1},(_,j)=>{
   const [part,i]=j<=start?[arm,(start-j)*13+12]:[body,(j-start)*8+7]
   return {part,i,rest:read(part.rest,i)}
  })
 })
 let length=0
 const dist=hosts[0].map(({rest},j)=>{
  if(j>0)length+=rest.distanceTo(hosts[0][j-1].rest)
  return length
 })
 // Keep a row at every panel knot so the bend cannot be bridged by a
 // straight chord. Subdivide the longest intervals with the remaining rows.
 const N=track.path.length,counts=new Array(end).fill(1)
 for(let k=end+1;k<N;k++){
  let longest=0,best=0
  for(let j=0;j<end;j++){
   const d=(dist[j+1]-dist[j])/counts[j]
   if(d>longest){longest=d;best=j}
  }
  counts[best]++
 }
 const rows=[]
 for(let j=0;j<end;j++)for(let k=0;k<counts[j];k++)rows.push([j,k/counts[j]])
 rows.push([end-1,1])
 const apex=hosts[0][start].rest,spans=[]
 for(const e of rig.parts){
  const name=e.o.name
  if(!name.startsWith(prefix)||!/_((front|back)_(yoke|flank|chest_seam)|(outer|rear)_(gusset|armhole))$/.test(name))continue
  const arm=name.endsWith('_gusset'),body=name.endsWith('_flank')
  const lip=isFront(e.o)?1:-1
  for(let i=0;i<e.rest.count;i++){
   const j=arm?start-Math.floor(i/13):body?start+Math.floor(i/8):start
   if(j<=0||j>=end)continue
   const ref=j===start?apex:hosts[lip===1?0:1][j].rest
   const distance=read(e.rest,i).distanceTo(ref)
   // At the four-way junction use the same metric on every pattern piece.
   const radius=.0195
   if(distance>=radius)continue
   const falloff=(1-(distance/radius)**2)**2
   spans.push({e,i,j,weight:lip*falloff})
   if(distance<.00001)rig.ventEdges.add(bindingKey(e.o,i))
  }
 }
 return {hosts,rows,dist,track,side,strips,moving,length,N,spans}
}
export function createVents(rig){
 rig.ventEdges=new Set()
 rig.vents=[makeVent(rig,rig.tracks[3],-1),makeVent(rig,rig.tracks[4],1)]
 const joined=[];rig.ventPairs=[]
 for(const refs of rig.seams){
  if(!refs.some(r=>rig.ventEdges.has(bindingKey(r.o,r.i)))){joined.push(refs);continue}
  // At the apex retain both perpendicular sewn joins within their own lip.
  rig.ventPairs.push(refs)
  for(const front of [true,false]){
   const same=refs.filter(r=>isFront(r.o)===front)
   if(same.length>1)joined.push(same)
  }
 }
 rig.seams=joined
}
export function openVents(rig){
 for(const vent of rig.vents){
  const {track,dist,length,spans}=vent
  const stop=.01+(length-.021)*track.last
  vent.stop=stop
  const gap=dist.map(d=>{
   if(d<=0||d>=stop||!track.last)return 0
   const t=d/stop
   return .0089*track.last*Math.sin(t*Math.PI)**1.4
  })
  vent.gap=gap
  // Wind, sleeve elevation and all finishing threads use these moved vertices.
  for(const {e,i,j,weight} of spans)e.p.setZ(i,e.p.getZ(i)+gap[j]*weight)
 }
}
function rail(vent){
 const {hosts,side,rows,strips,N,dist,stop}=vent
 const edge=hosts.map(list=>list.map(({part,i})=>read(part.p,i)))
 const center=edge[0].map((p,j)=>p.clone().lerp(edge[1][j],.5))
 const forward=V(0,0,-side)
 // Outward normal flips naturally from the inside sleeve to the body as
 // the path turns through the armpit. Smooth over one narrow strip width.
 const normal=center.map((p,j)=>{
  const y=center[Math.min(j+1,end)].clone().sub(center[Math.max(0,j-1)])
  return y.cross(forward).normalize()
 })
 const outward=normal.map((n,j)=>n.clone().multiplyScalar(2)
  .add(normal[Math.max(0,j-1)]).add(normal[Math.min(end,j+1)]).normalize())
 for(let r=0;r<N;r++){
  const [j,t]=rows[r],out=outward[j].clone().lerp(outward[j+1],t).normalize()
  for(let h=0;h<2;h++){
   const front=h===0,sign=front?1:-1,left=sign===side
   const host=hosts[h],anchor=edge[h][j].clone().lerp(edge[h][j+1],t)
   // Interpolate along the first 4.5 mm of the actual host row. The root
   // of the adhesive tape stays tangent to the cloth even at a tight fold.
   function sample(k,u){
    let {part,i}=host[k]
    // A branch shares its underarm knot, but the adjacent row differs.
    if(k===start&&j>=start){part=host[start+1].part;i=7}
    const p=read(part.p,i)
    let remain=u
    for(let col=1;col<=5;col++){
     const q=read(part.p,i-col),d=q.distanceTo(p)
     if(remain<=d)return p.lerp(q,remain/Math.max(1e-9,d))
     remain-=d;p.copy(q)
    }
    return p
   }
   for(let s=0;s<2;s++)for(let k=0;k<4;k++){
    const a=k/3,u=(s?.00074:.00455)*a
    const p=k?sample(j,u).lerp(sample(j+1,u),t):anchor.clone()
    const rise=s?.00089-.00024*a:.00049-.00039*a
    p.addScaledVector(out,rise)
    const i=left?r*7+3-k:k?r*7+3+k:7*N+r
    write(strips[s].p,i,p)
   }
  }
 }
 for(const {p,o} of strips){
  p.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.boundingSphere=null
 }
 let j=0
 while(j<end-1&&dist[j+1]<stop)j++
 const t=T.MathUtils.clamp((stop-dist[j])/(dist[j+1]-dist[j]),0,1)
 const pos=center[j].clone().lerp(center[j+1],t)
 const z=outward[j].clone().lerp(outward[j+1],t).normalize()
 const y=V().crossVectors(forward,z).normalize()
 const x=V().crossVectors(z,y).normalize()
 vent.frame={x,y,z,pos}
}
// Regenerate the small rigid reference box, independent of the old baked
// spline. The visible detailed castings and braided loop read these guides.
function attach(vent){
 const {x,y,z,pos}=vent.frame
 const {track,moving}=vent
 // A freely hinged ring hangs down along a lowered sleeve and drops
 // away from an elevated one. Limit inward motion at the armhole.
 const tangent=V(0,-1,0)
 tangent.addScaledVector(z,Math.max(.12-tangent.dot(z),0)).normalize()
 const axis=x.clone().applyAxisAngle(z,track.angle*.46)
 tangent.applyAxisAngle(z,track.angle*.46)
 const hinge=pos.clone().addScaledVector(z,.00535)
 for(const {o,p} of moving){
  if(o.name.endsWith('_slider')){
   for(let i=0;i<24;i++){
    const k=i%4,group=Math.floor(i/8)
    const d=[0,0,0]
    d[group]=k===0||k===3?-1:1
    d[(group+1)%3]=k<2?-1:1
    d[(group+2)%3]=i%8<4?-1:1
    write(p,i,pos.clone().addScaledVector(x,.005*d[0]).addScaledVector(y,.007*d[1]).addScaledVector(z,.00095+.0029*d[2]))
   }
  }else if(o.name.endsWith('_pull_ring')){
   for(let j=0;j<28;j++){
    const a=2*Math.PI*j/27
    const c=hinge.clone().addScaledVector(axis,.0036*Math.cos(a)).addScaledVector(tangent,.0059*(1+Math.sin(a))).addScaledVector(z,.0012*Math.sin(a))
    for(let k=0;k<9;k++){
     const b=k*Math.PI/4
     write(p,9*j+k,c.clone().addScaledVector(z,.00082*Math.cos(b)).addScaledVector(axis,.00082*Math.cos(a)*Math.sin(b)).addScaledVector(tangent,.00082*Math.sin(a)*Math.sin(b)))
    }
   }
  }else continue
  p.needsUpdate=true;o.geometry.boundingSphere=null
 }
}
export function fitVents(rig,changed){
 for(const vent of rig.vents){
  if(changed)rail(vent)
  attach(vent)
 }
}
