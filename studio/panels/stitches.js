import {setupBindings,updateBindings} from './bindings'
import * as T from 'three'

// Each topstitch is an individual, arched, three-ply tube. Bind three points
// on each stitch to the original grid so the thread always follows the cut.
const systems=new WeakMap(),V=()=>new T.Vector3()
const pitch=.00285,inset=2.25
function patterns(g){
 const {position,hemDistance:d}=g.attributes
 const w=Math.max(...g.index.array.slice(0,3)),h=position.count/w
 const anchors=[],p=V(),q=V()
 function row(start,step,length,across,n,k){
  const path=[]
  let dist=0
  for(let i=0;i<length;i++){
   let a=start+i*step,j=1
   for(;j<n-1&&d.getComponent(a+across,k)<inset;j++)a+=across
   const b=a+across,u=d.getComponent(a,k),v=d.getComponent(b,k)
   const f=T.MathUtils.clamp((inset-u)/Math.max(.00001,v-u),0,1)
   p.fromBufferAttribute(position,a).lerp(q.fromBufferAttribute(position,b),f)
   if(i)dist+=p.distanceTo(path[i-1].p)
   path.push({a,b,f,p:p.clone(),dist})
  }
  let j=1
  function point(t){
   while(j<length-1&&path[j].dist<t)j++
   const a=path[j-1],b=path[j],t1=(t-a.dist)/Math.max(1e-8,b.dist-a.dist)
   return [a.a,a.b,b.a,b.b,(1-a.f)*(1-t1),a.f*(1-t1),(1-b.f)*t1,b.f*t1]
  }
  for(let x=.0025;x+pitch<=dist-.0025;x+=pitch)anchors.push([point(x+.00007),point(x+pitch*.5),point(x+pitch-.00007)])
 }
 row(0,w,h,1,w,0);row(w-1,w,h,-1,w,1)
 row(0,1,w,w,h,2);row(w*(h-1),1,w,-w,h,3)
 return anchors
}
// Position encodes arc coordinate and polar angle. At close range the same
// centreline carries a lobed profile, with separate highlights on each ply.
const templates=[]
function template(level){
 if(templates[level])return templates[level]
 const sides=[4,7,18][level],rings=[5,9,52][level],pos=[],idx=[]
 for(let j=0;j<=rings;j++)for(let i=0;i<sides;i++){
  pos.push(j/rings,i/sides*Math.PI*2,0)
  if(j<rings){
   let a=j*sides+i,b=j*sides+(i+1)%sides
   idx.push(a,b,a+sides,b,b+sides,a+sides)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(pos,3))
 g.setIndex(idx)
 return templates[level]=g
}
const vertex=`
attribute vec3 stA,stB,stC,stN;
attribute vec2 stUV;
attribute float stPhase;
varying vec3 fiber;varying float needle;
vec3 arc(float t){
 float x=2.*t-1.;
 float rise=.000097-.000287*pow(abs(x),10.);
 return stB+.5*x*(stC-stA)+x*x*(.5*(stA+stC)-stB)+stN*rise;
}
void stitchFrame(out vec3 pt,out vec3 tangentNormal){
 float t=position.x,a=position.y;
 vec3 tangent=normalize(arc(t+.001)-arc(t-.001));
 vec3 side=normalize(cross(stN,tangent));
 vec3 up=cross(tangent,side);
 float twist=3.*a-57.*t+stPhase;
 float radius=.000118*(1.+.105*cos(twist)+.023*sin(stPhase));
 vec3 radial=cos(a)*side+sin(a)*up;
 pt=arc(t)+radius*radial;
 tangentNormal=normalize(radial+.28*sin(twist)*(cos(a)*up-sin(a)*side));
 fiber=vec3(cos(a),sin(a),57.*t-stPhase);
 needle=abs(2.*t-1.);
}
`
function customize(o,surface){
 surface(o)
 o.geometry.deleteAttribute('soak') // Stitches change vertex count with LOD.
 const m=o.material,base=m.onBeforeCompile
 m.onBeforeCompile=s=>{
  base(s)
  s.vertexShader=vertex+s.vertexShader
   .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=stUV;')
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 knot;stitchFrame(knot,objectNormal);')
   .replace(/if\(amount>[^]*?\}\s*#include <morphnormal_vertex>/,'#include <morphnormal_vertex>')
   .replace('transformed=moveFabric(position);','transformed=moveFabric(knot);')
  s.fragmentShader='varying vec3 fiber;varying float needle;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float helix=3.*atan(fiber.y,fiber.x)-fiber.z;
   float detail=1.-smoothstep(.12,1.4,fwidth(fiber.z));
   float strand=1.-smoothstep(.18,.7,fwidth(fiber.z));
   float micro=1.-smoothstep(.05,.19,fwidth(fiber.z));
   float plies=helix*7.+.58*sin(helix*2.+fiber.z*.46);
   float fuzz=sin(plies*3.+.47*sin(fiber.z*1.31));
   diffuseColor.rgb*=.84+.21*detail*cos(helix)+.12*strand*cos(plies)+.08*micro*fuzz;
   diffuseColor.rgb*=1.-.44*smoothstep(.74,.95,needle);
   roughnessFactor-=.11*detail*cos(helix);
   `)
 }
 m.customProgramCacheKey=()=>'topstitch-v1'
 o.castShadow=false;o.frustumCulled=false;o.raycast=()=>{}
 o.userData.skipHardware=true
}
function sample(arr,bind,out){
 const a=arr.array,n=arr.itemSize
 for(let i=0;i<n;i++){
  let v=0
  for(let k=0;k<4;k++)v+=bind[k+4]*a[bind[k]*n+i]
  out.setComponent(i,v)
 }
 return out
}
function bind(panel,surface){
 const anchors=patterns(panel.geometry)
 const g=new T.InstancedBufferGeometry()
 const ref=template(0)
 g.setAttribute('position',ref.attributes.position)
 g.setAttribute('normal',ref.attributes.normal);g.setIndex(ref.index)
 for(const [name,size] of Object.entries({stA:3,stB:3,stC:3,stN:3,stUV:2,stPhase:1})){
  g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(anchors.length*size),size))
 }
 const m=new T.MeshStandardMaterial({map:panel.material.map,roughness:.53})
 if(panel.name==='Woven_label'){
  const plain=new T.DataTexture(new Uint8Array([54,58,62,255]),1,1)
  plain.needsUpdate=true;m.map=plain
 }
 const stitches=new T.Mesh(g,m)
 stitches.name=panel.name+'_topstitch'
 panel.add(stitches)
 customize(stitches,surface)
 return {panel,anchors,g,stitches,hood:/hood|peak|crown/i.test(panel.name),level:-1,version:-1}
}
export function setupStitches(model,surface){
 if(systems.has(model))return
 setupBindings(model,surface)
 const rows=model.children.filter(o=>o.geometry?.attributes.hemDistance&&o.material.map)
 systems.set(model,rows.map(o=>bind(o,surface)))
}
const a=V(),b=V(),c=V(),normal=V(),uv=new T.Vector2(),clip=V()
const proj=new T.Matrix4(),local=new T.Matrix4()
export function updateStitches(model,zoom,spread,camera){
 updateBindings(model)
 const macro=!!camera&&zoom>=24
 if(macro)proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 for(const r of systems.get(model)||[]){
  const {panel,g,anchors,stitches}=r,src=panel.geometry.attributes,attrs=g.attributes
  const level=macro?2:zoom>4?1:0
  if(level===r.level&&src.position.version===r.version&&!macro)continue
  if(level!==r.level){
   const ref=template(level)
   g.setAttribute('position',ref.attributes.position);g.setAttribute('normal',ref.attributes.normal);g.setIndex(ref.index)
   r.level=level
  }
  if(macro){
   local.multiplyMatrices(proj,panel.matrixWorld)
   if(r.version===src.position.version&&r.view?.equals(local))continue
   ;(r.view??=new T.Matrix4()).copy(local)
  }else r.view=null
  r.version=src.position.version
  let j=0
  for(let i=0;i<anchors.length;i++){
   const [x,y,z]=anchors[i]
   sample(src.position,y,b)
   if(macro){
    clip.copy(b).applyMatrix4(local)
    const margin=1.3+zoom*(r.hood?.255:.006)
    if(Math.abs(clip.x)>margin||Math.abs(clip.y)>margin)continue
   }
   if(src.slit&&sample(src.slit,y,a).x<0)continue
   sample(src.position,x,a);sample(src.position,z,c)
   sample(src.normal,y,normal).normalize()
   if(a.distanceToSquared(c)<1e-9||normal.lengthSq()<.8)continue
   sample(src.uv,y,uv)
   a.toArray(attrs.stA.array,3*j);b.toArray(attrs.stB.array,3*j);c.toArray(attrs.stC.array,3*j)
   normal.toArray(attrs.stN.array,3*j);uv.toArray(attrs.stUV.array,2*j)
   attrs.stPhase.setX(j++,i*2.399963)
  }
  g.instanceCount=j;stitches.visible=j>0
  for(const [key,attr] of Object.entries(attrs))if(key.startsWith('st'))attr.needsUpdate=true
 }
}
