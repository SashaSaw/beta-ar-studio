// A small allowance at the inner elbow prevents the bent forearm and
// underarm extension from entering the side of the torso in the rest pose.
// Use the same function on the sleeve panels, seam guides and wrist details.
export function shapeSleeve(o){
 if(/^[LR]_(front|back)_yoke$/.test(o.name)){
  const p=o.geometry.attributes.position
  for(let i=0;i<p.count;i++){
   const u=48-i%49,v=40-Math.floor(i/49),x=p.getX(i)
   const w=(1-Math.exp(-u*.68))*(1-Math.exp(-v*.8))*Math.exp(-((u/11)**2+(v/12)**2))
   if(o.name.includes('front'))p.setX(i,x-Math.sign(x)*.009*w)
  }
  p.needsUpdate=true
 }
 if(!/^[LR]_(outer|rear)_/.test(o.name))return
 const p=o.geometry.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),s=x<0?-1:1
  const ease=Math.exp(-(((y+(s<0?.107:.136))/.066)**2)-((Math.abs(x)-.164)/.078)**2)
  const spike=Math.exp(-(((y+.114)/.019)**2)-((Math.abs(x)-.161)/.042)**2)
  if(y<-.012)p.setX(i,x+s*((s<0?.018:.006)*ease+(s<0?.004:0)*spike)*Math.min(1,(-y-.012)/.048))
 }
 gussetEase(o)
 p.needsUpdate=true
}

// Release the gusset from the torso below the raglan seam. Every duplicate
// sample on the underarm and elbow must inherit the same clearance.
export function gussetEase(o){
 const m=o.name.match(/^[LR]_(outer|rear)_(gusset|upper_sleeve|underarm)$/)
 if(!m)return
 const g=o.geometry,p=g.attributes.position
 const w=m[2]==='underarm'?7:m[2]==='gusset'?13:29
 const rows=p.count/w
 for(let i=0;i<p.count;i++){
  const f=Math.floor(i/w)/(rows-1)
  const x=p.getX(i),r=Math.abs(x)
  const offset=.016*(1-Math.exp(-f*34))*Math.min(1,(1-f)*2)*Math.exp(-(((r-.174)/.064)**2))
  p.setX(i,x+Math.sign(x)*offset)
 }
}

// Relax the common net across the back armhole, including both sides of
// every seam. Keep the surrounding fit and the sleeve beyond the join fixed.
export function settleJoin(model){
 const nodes=new Map(),all=[],idx=(x,y,z)=>[x,y,z].map(n=>Math.round(n*1e6)).join(',')
 for(const o of model.children){
  if(!/^[LR]_(back_(yoke|shell|flank)|rear_(upper_sleeve|gusset)|front_(yoke|shell|flank)|outer_(upper_sleeve|gusset))$/.test(o.name))continue
  const g=o.geometry,p=g.attributes.position,w=Math.max(...g.index.array.slice(0,3)),grid=[]
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),key=idx(x,y,z)
   let node=nodes.get(key)
   if(!node){
    const r=Math.hypot((Math.abs(x)-.17)/.05,(y-.023)/.075,(z+.022)/.06)
    node={v:[x,y,z],base:[x,y,z],neighbors:new Set(),refs:[],weight:Math.min(.77,Math.max(0,(1.15-r)*2.5))}
    nodes.set(key,node);if(node.weight)all.push(node)
   }
   node.refs.push([p,i]);grid.push(node)
   for(const j of [i%w?i-1:-1,i-w])if(j>=0){
    node.neighbors.add(grid[j]);grid[j].neighbors.add(node)
   }
  }
 }
 for(let k=0;k<30;k++){
  for(const n of all){
   const mean=[0,0,0]
   for(const adj of n.neighbors)for(let j=0;j<3;j++)mean[j]+=adj.v[j]
   n.next=n.v.map((v,j)=>v+n.weight*(mean[j]/n.neighbors.size-v))
  }
  for(const n of all)n.v=n.next
 }
 for(const n of all)for(const [p,i] of n.refs)p.setXYZ(i,...n.v)
 for(const o of model.children){
  if(!/^[LR]_(rear_armhole|rear_underarm|back_chest_seam|back_flank_seam|front_chest_seam|front_flank_seam|outer_armhole)/.test(o.name))continue
  const p=o.geometry.attributes.position
  for(let i=0;i<p.count;i+=7){
   let nearest,d=.004**2
   for(const n of all){
    const [x,y,z]=n.base
    const dist=(x-p.getX(i))**2+(y-p.getY(i))**2+(z-p.getZ(i))**2
    if(dist<d){d=dist;nearest=n}
   }
   if(nearest){
    const t=nearest.v.map((v,j)=>v-nearest.base[j])
    for(let j=i;j<i+7;j++)p.setXYZ(j,p.getX(j)+t[0],p.getY(j)+t[1],p.getZ(j)+t[2])
   }
  }
 }
}
