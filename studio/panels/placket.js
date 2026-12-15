import * as T from 'three'
const V=()=>new T.Vector3(),read=(p,i)=>V().fromBufferAttribute(p,i)

// Allocate subdivisions by seam length while retaining every cloth knot.
// The collar, yoke and lower shell use different column counts.
export function frontJoin(rig){
 const get=name=>rig.parts.find(e=>e.o.name===name)
 const tape=get('Main_tape'),channel=get('Main_channel')
 const n=rig.tracks[0].path.length
 const halves=['L','R'].map((s,h)=>{
  const knots=[]
  for(const [name,w] of [['collar',49],['yoke',49],['shell',42]]){
   const part=get(s+'_front_'+name)
   if(knots.length)knots.pop()
   for(let i=0;i<part.p.count;i+=w)knots.push({part,i})
  }
  const edge=get(h?'Main_edge_1':'Main_edge')
  return {knots,edge}
 })
 const {knots}=halves[0]
 let length=0,last
 const arc=knots.map(({part,i})=>{
  const p=read(part.rest,i)
  if(last)length+=p.distanceTo(last)
  last=p;return length
 })
 const rows=[]
 for(let k=0;k<arc.length-1;k++){
  const count=Math.round(arc[k+1]*(n-1)/length)-rows.length
  if(count<1)throw Error('Main tape has too few rows')
  for(let j=0;j<count;j++)rows.push([k,j/count])
 }
 rows.push([knots.length-2,1])
 const feet=new Float32Array(n*2*2*3)
 const distances=rows.map(([k,t])=>arc[k]+t*(arc[k+1]-arc[k]))
 const moving=rig.parts.filter(part=>part.main&&part.move)
 const join={tape,channel,halves,rows,n,feet,distances,length,moving}
 rig.front=join
 return join
}
function across({part,i},distance){
 const p=read(part.p,i)
 for(let j=1;j<=5;j++){
  const b=read(part.p,i+j),length=b.distanceTo(p)
  if(length>=distance)return p.lerp(b,distance/length)
  distance-=length;p.copy(b)
 }
 return p
}
export function seatFront({halves,tape,channel,rows,n,feet}){
 for(const [h,{knots,edge}] of halves.entries()){
  const side=h?1:-1
  for(let j=0;j<n;j++){
   const [k,t]=rows[j]
   const anchor=d=>across(knots[k],d).lerp(across(knots[k+1],d),t)
   const root=anchor(0),outer=anchor(.0065)
   const up=V().subVectors(outer,root).multiplyScalar(side)
   const down=read(knots[k+1].part.p,knots[k+1].i).sub(read(knots[k].part.p,knots[k].i))
   const normal=down.cross(up).normalize()
   root.toArray(feet,6*(h*n+j));outer.toArray(feet,6*(h*n+j)+3)
   for(let c=0;c<=3;c++){
    const i=h&&c===0?7*n+j:7*j+3+side*c
    const p=c===0?root.clone():c===3?outer.clone():anchor(.0065*c/3)
    p.addScaledVector(normal,[.00056,.00051,.0004,.00018][c])
    tape.p.setXYZ(i,p.x,p.y,p.z)
    const q=anchor(.0022*c/3).addScaledVector(normal,.00097-.00012*c)
    channel.p.setXYZ(i,q.x,q.y,q.z)
   }
   // Seat the rounded edge piping in the tape instead of leaving the
   // original trim suspended at its exported depth.
   const bead=anchor(.00575).addScaledVector(normal,.00034)
   const center=read(edge.rest,j*6).lerp(read(edge.rest,j*6+2),.5)
   for(let c=0;c<6;c++){
    const p=read(edge.rest,j*6+c).sub(center).add(bead)
    edge.p.setXYZ(j*6+c,p.x,p.y,p.z)
   }
  }
  edge.p.needsUpdate=true
 }
 for(const part of [tape,channel,...halves.map(h=>h.edge)]){
  part.p.needsUpdate=true;part.o.geometry.boundingSphere=null
 }
}

// Continuous folded returns. The first and last vertices of each strip
// coincide with the garment itself, including at the seam junctions.
export function frontReturns(model,join,surface){
 const {n,tape,channel,feet}=join
 const g=new T.BufferGeometry(),index=[],uv=[]
 const size=7
 for(let h=0;h<2;h++)for(let j=0;j<n;j++){
  const base=(n*h+j)*size
  for(let c=0;c<size;c++){
   uv.push(c*.11,j*.125)
   if(j===0||c===0)continue
   const i=base+c
   index.push(i-size-1,i-size,i,i-size-1,i,i-1)
  }
 }
 const pos=new T.BufferAttribute(new Float32Array(n*2*size*3),3)
 g.setIndex(index);g.setAttribute('position',pos);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const mat=tape.o.material.clone();mat.side=T.DoubleSide
 const o=new T.Mesh(g,mat);o.name='Main_woven_return'
 o.userData.skipHardware=true;o.userData.offset=tape.o.userData.offset
 model.add(o);surface(o)
 return ()=>{
  for(let h=0;h<2;h++)for(let j=0;j<n;j++){
   const r=h*n+j,i=r*size,mid=h?7*n+j:7*j+3,outer=j*7+h*6
   const a=V().fromArray(feet,6*r),b=V().fromArray(feet,6*r+3)
   const lip=read(tape.p,mid),rim=read(tape.p,outer)
   // The inner wall closes the exposed cut, then folds under the tape.
   const points=[read(channel.p,mid),lip,a,a.clone().lerp(lip,-.24),b.clone().lerp(rim,-.7),b,rim]
   points.forEach((p,k)=>pos.setXYZ(i+k,p.x,p.y,p.z))
  }
  pos.needsUpdate=true;g.computeVertexNormals();g.boundingSphere=null
 }
}

// Match the travelling casting to the seated teeth. The original exported
// slider uses the old raised path, including a 5 mm nose allowance.
export function seatSlider(join){
 const {moving,n,channel}=join
 const plate=moving.find(part=>part.o.name==='Main_slider').p
 const center=read(plate,0).lerp(read(plate,6),.5)
 const at=j=>read(channel.p,j*7+3).lerp(read(channel.p,n*7+j),.5)
 let j=0
 while(j<n-2&&at(j+1).y>center.y)j++
 const a=at(j),b=at(j+1)
 const t=T.MathUtils.clamp((center.y-a.y)/(b.y-a.y),0,1)
 const normal=V().subVectors(b,a).cross(new T.Vector3(1,0,0)).normalize()
 const shift=a.lerp(b,t).addScaledVector(normal,.0005).sub(center)
 for(const {p,o} of moving){
  for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+shift.x,p.getY(i)+shift.y,p.getZ(i)+shift.z)
  p.needsUpdate=true;o.geometry.boundingSphere=null
 }
}
