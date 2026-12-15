// Run with node check-seams.cjs after generating the GLBs. No WebGL required.
const fs=require('fs'),assert=require('assert/strict')
const T=require('three')
const stub={append(){},addEventListener(){}}
global.document={querySelector:()=>stub,createElement:()=>({...stub})}
const js=require('esbuild').buildSync({
 stdin:{contents:"export {frontReturns} from './placket';export {shapeSleeve} from './silhouette';export {fit,hoodGLSL} from './fit';export {hardware} from './hardware'",resolveDir:process.cwd()},
 platform:'node',bundle:true,write:false,external:['three']
}).outputFiles[0].text
const api={}
new Function('module','require',js)(api,require)
const {fit,hardware,hoodGLSL}=api.exports
function glb(file){
 const bytes=fs.readFileSync(file),size=bytes.readUInt32LE(12)
 const data=JSON.parse(bytes.toString('utf8',20,20+size))
 function attr(i){
  const a=data.accessors[i],offset=28+size+data.bufferViews[a.bufferView].byteOffset
  const n={VEC2:2,VEC3:3,SCALAR:1}[a.type],type=a.componentType===5126?Float32Array:Uint32Array
  return new T.BufferAttribute(new type(bytes.buffer,bytes.byteOffset+offset,n*a.count).slice(),n)
 }
 const model=new T.Group()
 for(const node of data.nodes){
  const mesh=data.meshes[node.mesh].primitives[0],geo=new T.BufferGeometry()
  for(const [key,semantic] of Object.entries({position:'POSITION',normal:'NORMAL',uv1:'TEXCOORD_1'})){
   if(semantic in mesh.attributes)geo.setAttribute(key,attr(mesh.attributes[semantic]))
  }
  geo.setIndex(attr(mesh.indices))
  const o=new T.Mesh(geo)
  o.material.name=data.materials[mesh.material].name
  o.name=node.name.replaceAll(' ','_')
  if(model.getObjectByName(o.name))o.name+='_1'
  api.exports.shapeSleeve(o);model.add(o)
 }
 model.add(new T.Group())
 return model
}
const model=glb(process.argv[2]||'atelier/Larch.glb')
const hoodLimit=Number(hoodGLSL.match(/height=smoothstep\(([.0-9]+)/)[1])
const read=(a,i)=>new T.Vector3().fromBufferAttribute(a,i)
let max=0,joins=0,neck=0,tape=0,stop=0,ventOpening=0,slider=0
function checkVent(v){
 const {N,side,hosts,rows,strips,track,frame}=v
 assert.equal(rows.length,N)
 const p=strips[0].p
 let opening=0
 for(const [r,[j,u]] of rows.entries()){
  const lips=hosts.map((list,h)=>{
   const at=k=>read(list[k].part.p,list[k].i)
   const host=at(j).lerp(at(j+1),u)
   const lip=read(p,(h===0?1:-1)===side?r*7+3:7*N+r)
   const d=lip.distanceTo(host)
   tape=Math.max(tape,d)
   if(r===0||r===N-1)stop=Math.max(stop,d)
   assert(Math.abs(d-.00049)<1e-6,'Tape lost contact with vent lip')
   return lip
  })
  const d=lips[0].distanceTo(lips[1])
  if(!r||r===N-1||!track.last)assert(d<1e-6,'Unstitched stop or closed vent')
  opening=Math.max(opening,d)
 }
 if(track.last===1)assert(opening>.017,'Vent blocked')
 ventOpening=Math.max(ventOpening,opening)
 const box=v.moving.find(e=>e.o.name.endsWith('_slider')).p
 const center=read(box,0).lerp(read(box,6),.5)
 const d=center.distanceTo(frame.pos)
 assert(Math.abs(d-.00095)<1e-6,'Slider left vent')
 slider=Math.max(slider,d)
}
let refresh,attachment=0,rowsChecked=0
function checkFront(front){
 if(!refresh)refresh=api.exports.frontReturns(model,front,()=>{})
 refresh()
 const backing=model.getObjectByName('Main_woven_return').geometry.attributes.position
 const {halves,rows,n,tape,channel}=front
 for(const [h,{knots}] of halves.entries()){
  const touched=new Set()
  for(const [j,[k,t]] of rows.entries()){
   const at=i=>read(knots[i].part.p,knots[i].i)
   const cloth=at(k).lerp(at(k+1),t)
   if(t===0)touched.add(k)
   if(t===1)touched.add(k+1)
   const i=7*(h*n+j),mid=h?7*n+j:7*j+3
   const links=[[0,read(channel.p,mid)],[1,read(tape.p,mid)],[2,cloth],[6,read(tape.p,j*7+h*6)]]
   for(const [offset,p] of links)attachment=Math.max(attachment,read(backing,i+offset).distanceTo(p))
   assert(attachment<1e-7,'Open main tape return')
   assert(Math.abs(read(tape.p,mid).distanceTo(cloth)-.00056)<1e-7,'Tape height')
   rowsChecked++
  }
  assert.equal(touched.size,knots.length)
 }
}
for(const q of [0,.15,.5,.82,1,.48,0]){
 Object.assign(fit,{L_lift:q,R_lift:1-q,Main:q,L_pocket:q,R_pocket:q,L_vent:q,R_vent:q,Internal:q})
 const {seams,vents,ventPairs,front}=hardware(model,1/30,.75,270,1)
 checkFront(front)
 assert.equal(ventPairs.length,124)
 for(const v of vents)checkVent(v)
 assert(seams.length>1800,'Missing shared edges')
 joins=seams.length
 for(const refs of q?seams:seams.concat(ventPairs)){
  const points=refs.map(({p,i})=>new T.Vector3().fromBufferAttribute(p,i))
  const names=refs.map(({o})=>o.name).join(' ')
  for(const x of points)max=Math.max(max,x.distanceTo(points[0]))
  assert(max<1e-6,'Join opened '+names)
  if(/hood/i.test(names)&&/collar|yoke/i.test(names)){
   neck=Math.max(neck,points[0].y)
   assert(neck<hoodLimit,'Hood shader pulls the neckline')
  }
 }
 const top=side=>model.getObjectByName(side+'_front_collar').geometry.attributes.position.getX(0)
 if(q===1)assert(top('R')-top('L')>.12,'Main opening blocked')
 if(q===0)assert(Math.abs(top('R')-top('L'))<1e-6,'Main zipper did not close')
}
console.log({rowsChecked,attachmentMM:attachment*1000,tapeMM:tape*1000,stopMM:stop*1000,openingMM:ventOpening*1000,sliderMM:slider*1000,joins,maxGapMM:max*1000,neckHeightMM:neck*1000,hoodStartsMM:hoodLimit*1000})
if(process.env.CHECK_LAYERS){
 const poses=[]
 for(const alternate of [false,true])for(const q of [0,.125,.25,.375,.5,.625,.75,.875,1,.55,0]){
  Object.assign(fit,{L_lift:q,R_lift:alternate?1-q:q,Main:q,L_pocket:q,R_pocket:1-q,L_vent:q,R_vent:1-q,Internal:q})
  hardware(model,1/30,.75,270,1)
  const pose={}
  for(const o of model.children){
   if(!o.geometry?.attributes.uv1||!['face','yoke'].includes(o.material.name))continue
   pose[o.name]=[Array.from(o.geometry.attributes.position.array),poses.length?null:Array.from(o.geometry.index.array)]
  }
  poses.push(pose)
 }
 fs.mkdirSync('atelier',{recursive:true});fs.writeFileSync('atelier/layers.json',JSON.stringify(poses))
}
