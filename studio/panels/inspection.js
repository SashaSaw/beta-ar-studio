import * as T from 'three'
const V=()=>new T.Vector3()
const details={
 vent:['Underarm','R_vent_tape',5.6,-.38,-.99],
 hood:['Hood','Hood_crown',3.2,-.52,.13],
 label:['Neck label','R_neck_printing',10,0,.27],
 attachment:['Zip seam','Main_tape',14,-1.52,0],
 slider:['Slider','Main_slider',51,-.46,.2],
 pull:['Pull tab','Main_pull_tab',22,.24,.06],
 teeth:['Teeth','Main_tape',124,-.21,.02],
 cord:['Drawcord','R_lock_lock',17,-.34,.07],
 eyelet:['Eyelet','R_elastic_rubber',52,-.8,.16],
 seam:['Stitches','R_front_yoke',107,-.32,.04],
 inside:['Inside zip','Internal_tape',4.3,Math.PI,0],
 pocket:['Chest pocket','R_pocket_slider',30,-1.15,.7],
 bicep:['Bicep pocket','R_bicep_slider',26,-1.05,.35],
 hem:['Hem adjuster','R_hem_adjuster',11,-.55,.1],
 cuff:['Cuff','R_outer_cuff_fastener',11,-.72,-.22],
 mark:['Chest mark','Chest_embroidery',10,-.31,.11],
 rain:['Rain','R_front_yoke',19,-.25,.03]
}
export function buildMenu(visit){
 const panel=document.querySelector('#details'),button=document.querySelector('#inspect')
 const show=on=>{panel.hidden=!on;button.classList.toggle('sel',on)}
 button.onclick=()=>show(panel.hidden)
 for(const [id,[label]] of Object.entries(details)){
  const b=document.createElement('button')
  b.textContent=label;b.id='view-'+id
  b.onclick=()=>{show(false);visit(id)}
  panel.append(b)
 }
 document.addEventListener('pointerdown',e=>{if(!panel.contains(e.target)&&e.target!==button)show(false)})
}
export function closeup(model,id,zoom,angle=0){
 const [,name,z,defaultA,b]=details[id],a=defaultA+angle
 const o=model.getObjectByName(name),g=o.geometry.attributes.position
 const p=V(),v=V(),at=j=>V().fromBufferAttribute(g,j)
 if(id==='attachment'){p.set(0,.115,.103)}else if(id==='hood'){p.set(0,.355,0)}else if(id==='seam'){
  const j=40*49+18
  p.copy(at(j));p.lerp(at(j-49),.00225/p.distanceTo(at(j-49)))
 }else if(id==='label'){
  p.set(0,.252,-.068)
 }else if(id==='teeth'){
  const j=7*87+3
  p.copy(at(j));p.z+=.001
 }else if(id==='rain'){
  p.copy(at(49*23+14))
 }else{
  for(let j=0;j<g.count;j++)p.add(v.fromBufferAttribute(g,j))
  p.divideScalar(g.count)
 }
 p.applyEuler(new T.Euler(b,a,0))
 return {pose:{x:p.x,y:p.y,z:zoom||z,a,b},focus:3-p.z}
}
