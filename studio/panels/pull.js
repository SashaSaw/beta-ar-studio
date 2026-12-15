import * as T from 'three'
import {windPoint} from './weather'
const read=(a,i)=>new T.Vector3().fromBufferAttribute(a,i)
const project=(p,model,cam)=>{
 const v=windPoint(p).applyMatrix4(model.matrixWorld),depth=v.z
 v.project(cam)
 return {x:(1+v.x)*innerWidth/2,y:(1-v.y)*innerHeight/2,depth}
}
function segment(p,a,b){
 const x=b.x-a.x,y=b.y-a.y
 return T.MathUtils.clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1)
}
const lerp=(a,b,k)=>a+(b-a)*k
const distance=(p,a,b,k)=>Math.hypot(p.x-lerp(a.x,b.x,k),p.y-lerp(a.y,b.y,k))
const cache=new WeakMap()
function targets(model,rig){
 if(!cache.has(model))cache.set(model,rig.tracks.map(track=>{
  const attr=s=>model.getObjectByName(track.name+s).geometry.attributes.position
  return {track,plate:attr('_slider'),grip:attr('_pull_ring_grip')}
 }))
 return cache.get(model)
}
function centre(p){
 let v=new T.Vector3()
 const stride=Math.max(1,Math.floor(p.count/64))
 for(let i=0;i<p.count;i+=stride)v.add(read(p,i))
 return v.divideScalar(Math.ceil(p.count/stride))
}
// A small screen-space allowance makes the braid grabbable at jacket scale.
// Reject handles hidden behind the body or the opposite sleeve.
export function pickZip(model,rig,cam,e,hit){
 if(!rig||e.shiftKey||e.button>0)return
 const exact=hit?.object.name.match(/^(?:Cast · )?(Main|[LR]_(?:pocket|vent|bicep)|Internal)_(?:slider|pull_ring)/)
 if(exact)return rig.tracks.find(t=>t.name===exact[1])
 const p={x:e.clientX,y:e.clientY},px=innerHeight/(cam.top-cam.bottom)
 let best,limit=(e.pointerType==='touch'?15:8)+Math.min(12,.003*px)
 for(const {track,plate,grip} of targets(model,rig)){
  if(cam.layers.isEnabled(2)&&track.name!=='Internal')continue
  const a=project(centre(plate),model,cam),b=project(centre(grip),model,cam)
  const k=segment(p,a,b),d=distance(p,a,b,k)
  if(d>=limit||hit&&hit.point.z>lerp(a.depth,b.depth,k)+.012)continue
  best=track;limit=d
 }
 return best
}
// Capture the projected centreline once so that opening the two tape
// halves cannot move the drag reference. Preserve the initial grab offset.
export function grabZip(model,rig,cam,track,e){
 const vent=rig.vents.find(v=>v.track===track)
 const tape=model.getObjectByName(track.name+'_tape').geometry.attributes.position
 const path=vent?vent.dist.map((d,j)=>{
  const [a,b]=vent.hosts.map(h=>read(h[j].part.p,h[j].i))
  return {...project(a.lerp(b,.5),model,cam),q:(d-.01)/(vent.length-.021)}
 }):track.path.map(({p},j)=>{
  const mid=track.name==='Main'?p.clone():read(tape,j*7+3).lerp(read(tape,7*track.path.length+j),.5)
  return {...project(mid,model,cam),q:j/((track.path.length-1)*track.limit)}
 })
 const input=document.getElementById(track.name)
 let q=track.last
 const index=path.findIndex(v=>v.q>q),a=path[index-1],b=path[index]
 const t=(q-a.q)/(b.q-a.q),dx=lerp(a.x,b.x,t)-e.clientX,dy=lerp(a.y,b.y,t)-e.clientY
 return event=>{
  const p={x:event.clientX+dx,y:event.clientY+dy}
  let best=Infinity,next=q
  for(let j=1;j<path.length;j++){
   const a=path[j-1],b=path[j],u=segment(p,a,b)
   const candidate=lerp(a.q,b.q,u)
   // Prefer a nearby portion of a folded underarm track in a tie.
   const score=distance(p,a,b,u)+Math.abs(candidate-q)*4
   if(score<best){best=score;next=candidate}
  }
  q=T.MathUtils.clamp(next,0,1)
  input.value=100*q;input.oninput()
 }
}
