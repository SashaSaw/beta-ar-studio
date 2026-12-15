// Run with node check-seams.cjs after generating the GLBs. No WebGL required.
const fs=require('fs'),assert=require('assert/strict')
const T=require('three')
const stub={append(){},addEventListener(){}}
global.document={querySelector:()=>stub,createElement:()=>({...stub})}
const js=require('esbuild').buildSync({
 stdin:{contents:"export {shapeSleeve} from './silhouette';export {fit,hoodGLSL} from './fit';export {hardware} from './hardware'",resolveDir:process.cwd()},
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
let max=0,joins=0,neck=0
for(const q of [0,.15,.5,.82,1,.48,0]){
 Object.assign(fit,{Main:q,L_pocket:q,R_pocket:q,L_vent:q,R_vent:q,Internal:q})
 const {seams}=hardware(model,1/30,.75,270,1)
 assert(seams.length>1800,'Missing shared edges')
 joins=seams.length
 for(const refs of seams){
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
console.log({joins,maxGapMM:max*1000,neckHeightMM:neck*1000,hoodStartsMM:hoodLimit*1000})
