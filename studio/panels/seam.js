import {MathUtils} from 'three'

// All points use the same field in garment space, including the sleeve side of
// the armhole and the cheek side of the neckline. Only the centre front has two
// different displacements at the same coordinate. Preserve a stiff 8mm tape.
export function openFront(p,side,slider,amount){
 if(amount===0||p.z<=0||p.y<=slider||p.y>=.29||Math.abs(p.x)>=.23)return
 const weight=1-MathUtils.smoothstep(Math.abs(p.x),.008,.23)
 // The neckline curves around the neck. Fade along its depth, not
 // across x a second time, which inverted the cheek near the collar.
 const join=1-MathUtils.smoothstep(p.y,.235,.29)
 const travel=Math.tanh((p.y-slider)*3.7)
 const gap=.083*travel*weight*join*MathUtils.smoothstep(p.z,0,.086)*amount
 p.x+=(side||Math.sign(p.x))*gap
 p.z+=gap*.17
}

// These aliases link duplicate edge samples without merging the meshes or
// their UVs. Keeping separate meshes is necessary for exploded inspection.
export function seamGroups(parts){
 const lookup=new Map(),groups=[]
 for(const {o,rest,p,side} of parts){
  const g=o.geometry
  if(!g.attributes.uv1||!['face','yoke'].includes(o.material.name))continue
  const n=g.attributes.normal,w=Math.max(...g.index.array.slice(0,3)),h=rest.count/w
  function visit(i){
   const x=Math.round(rest.getX(i)*1e6),y=Math.round(rest.getY(i)*1e6),z=Math.round(rest.getZ(i)*1e6)
   const half=x===0&&z>0&&/^[LR]_front_/.test(o.name)?side:0
   const key=x+':'+y+':'+z+':'+half
   const current={i,p,n,o}
   const refs=lookup.get(key)
   if(refs){
    if(refs.length===1)groups.push(refs)
    refs.push(current)
   }else lookup.set(key,[current])
  }
  for(let row=0;row<h;row++){
   if(row===0||row===h-1)for(let j=0;j<w;j++)visit(row*w+j)
   else {visit(row*w);visit(row*w+w-1)}
  }
 }
 return groups
}

export function joinNormals(groups){
 for(const refs of groups){
  let x=0,y=0,z=0
  for(const {n,i} of refs){x+=n.getX(i);y+=n.getY(i);z+=n.getZ(i)}
  const len=Math.hypot(x,y,z)
  if(len<refs.length*.48)continue
  for(const {n,i} of refs)n.setXYZ(i,x/len,y/len,z/len)
 }
}
