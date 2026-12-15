import {wrist} from './arms'
import {fit} from './fit'
import * as T from 'three'
import {wovenTrim} from './bindings'
const cache=new WeakMap(),V=(...x)=>new T.Vector3(...x)
let shapes
function fibres(fine=false){
 const arch=new T.CatmullRomCurve3([V(-.19,0,-.045),V(-.14,-.08,.33),V(.015,-.02,.48),V(.17,.07,.29),V(.19,0,-.045)])
 const crook=new T.CatmullRomCurve3([V(-.12,0,-.045),V(-.12,-.02,.34),V(-.015,.015,.51),V(.16,.05,.45),V(.16,.04,.31)])
 const stitch=new T.CatmullRomCurve3([V(-1.22,0,-.18),V(-.96,0,.067),V(0,0,.08),V(.97,0,.044),V(1.22,0,-.18)])
 return [new T.TubeGeometry(arch,fine?26:11,.042,fine?10:6),new T.TubeGeometry(crook,fine?28:12,.055,fine?11:6),new T.TubeGeometry(stitch,fine?38:18,.109,fine?14:8)]
}
function install(model,name,surface){
 const skin=[],side=name[0]==='L'?-1:1
 const home=wrist(side).invert(),key=name[0]+'_lift'
 const anchor=model.getObjectByName(name),tab=model.getObjectByName(name+'_fastener')
 tab.visible=false;tab.raycast=()=>{}
 const {position:p,normal:n}=anchor.geometry.attributes
 const at=i=>V().fromBufferAttribute(p,i)
 let W=0,H=0
 for(let i=0;i<31;i++)W+=at(i+82).distanceTo(at(i+83))*1000
 for(let j=1;j<=3;j++)H+=at(j*41+15).distanceTo(at((j+1)*41+15))*1000
 const round=3.22
 function rim(y){
  const t=Math.max(0,round-Math.min(y,H-y))
  return round-Math.sqrt(Math.max(0,round*round-t*t))
 }
 // Sample the actual cuff faces rather than a concentric cylinder.
 function sample(x,y,h=0){
  const u=T.MathUtils.clamp(x/W*31,0,30.999999),v=T.MathUtils.clamp(y/H*3,0,2.999999)
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=i+41*(j+1)
  const flip=a+b>1,i0=flip?k+42:k,i1=flip?k+41:k+1,i2=flip?k+1:k+41
  const w1=flip?1-a:a,w2=flip?1-b:b
  const point=at(i0).multiplyScalar(1-w1-w2).addScaledVector(at(i1),w1).addScaledVector(at(i2),w2)
  const normal=V().fromBufferAttribute(n,i0).multiplyScalar(1-w1-w2)
    .addScaledVector(V().fromBufferAttribute(n,i1),w1).addScaledVector(V().fromBufferAttribute(n,i2),w2).normalize()
  return point.addScaledVector(normal,h*.001)
 }
 function add(geo,color,kind,count){
  const mat=new T.MeshStandardMaterial({color,roughness:.76,side:count?T.FrontSide:T.DoubleSide})
  const o=count?new T.InstancedMesh(geo,mat,count):new T.Mesh(geo,mat)
  o.name=name+'_'+kind;o.userData.skipHardware=true;o.userData.offset=anchor.userData.offset
  model.add(o)
  if(!count)skin.push({geo,points:geo.attributes.position.clone(),normals:geo.attributes.normal.clone()})
  if(kind==='woven_backing')wovenTrim(o,surface,geo.attributes.uv.array.map(v=>v*.0012))
  else surface(o)
  if(count){
   o.raycast=()=>{}
   const m=o.material,previous=m.onBeforeCompile
   m.customProgramCacheKey=()=> 'cuffFilaments'+kind
   m.onBeforeCompile=s=>{
    previous(s)
    s.fragmentShader='varying vec2 threadUV;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     float phase=(threadUV.y*3.+threadUV.x*${kind==='lockstitch'?'4.':'1.'})*6.2831853;
     float strand=cos(phase)*(1.-smoothstep(.6,2.7,fwidth(phase)));
     float threadDetail=cos(phase*9.+4.*sin(phase))*(1.-smoothstep(.06,.36,fwidth(phase)));
     diffuseColor.rgb*=1.+.24*strand+.19*threadDetail;
     normal=normalize(normal+vec3(.088*strand,.066*threadDetail,0.));
    `)
    s.vertexShader='varying vec2 threadUV;\n'+s.vertexShader.replace('transformed=moveFabric(position);',`
     threadUV=uv;vec3 q=(instanceMatrix*vec4(position,1.)).xyz;
     transformed=position+inverse(mat3(instanceMatrix))*(moveFabric(q)-q);
    `).replace('if(amount>.0001||hoodPiece>.5||abs(position.x)>.19)','if(false)')
   }
  }
  return o
 }
 const X=93,Y=24,vertices=[],uv=[],faces=[]
 for(const h of [.10,1.04])for(let j=0;j<=Y;j++)for(let i=0;i<=X;i++){
  const y=j*H/Y,x=rim(y)+(W-2*rim(y))*i/X
  const ix=vertices.length/3
  vertices.push(...sample(x,y,h).toArray());uv.push(x,y)
  if(i&&j)faces.push(ix-X-2,ix-1,ix-X-1,ix-X-1,ix-1,ix)
 }
 const top=(X+1)*(Y+1),path=[]
 for(let i=0;i<X;i++)path.push(i)
 for(let j=0;j<Y;j++)path.push(X+j*(X+1))
 for(let i=X;i>0;i--)path.push(Y*(X+1)+i)
 for(let j=Y;j>0;j--)path.push(j*(X+1))
 const points=[]
 path.forEach((a,j)=>{
  const b=path[(j+1)%path.length]
  faces.push(a,b,a+top,a+top,b,b+top)
  points.push(sample(uv[a*2],uv[a*2+1],.86))
 })
 const base=new T.BufferGeometry()
 base.setAttribute('position',new T.Float32BufferAttribute(vertices,3));base.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 base.setIndex(faces);base.computeVertexNormals()
 add(base,0x2e2e30,'woven_backing')
 add(new T.TubeGeometry(new T.CatmullRomCurve3(points,true),path.length*2,.000285,8,true),0x202023,'rolled_border')
 const loops=[],hooks=[],seams=[]
 let seed=Math.round(H*1000)
 function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 function frame(x,y,theta,length,width,height){
  const origin=sample(x,y,1.035)
  const z=sample(x,y,2).sub(origin).normalize()
  const dx=sample(x+.15,y).sub(sample(x-.15,y))
  const dy=sample(x,y+.15).sub(sample(x,y-.15))
  const u=dx.normalize().multiplyScalar(Math.cos(theta)).addScaledVector(dy.normalize(),Math.sin(theta))
  const v=V().crossVectors(z,u).normalize()
  u.crossVectors(v,z).normalize()
  return new T.Matrix4().makeBasis(u,v,z).scale(V(length*.001,width*.001,height*.001)).setPosition(origin)
 }
 for(let j=0;j<Math.floor((H-4)/.49);j++){
  const y=2.09+.49*j
  for(let i=0;i<Math.floor((W-4.6)/.61);i++){
   const x=2.28+i*.61+.24*(j%2)+.11*rand()
   const hook=x>W*.68
   const turn=hook?Math.PI*(i%2)+.14*rand():rand()*Math.PI
   ;(hook?hooks:loops).push(frame(x,y+.14*rand(),turn,.86+.22*rand(),1,.72+.66*rand()))
  }
 }
 for(const y of [1.1,H-1.1])for(let x=3.2;x<W-2.6;x+=2.63)seams.push(frame(x,y,0,1,1,1))
 for(const x of [1.14,W-1.14,W*.68])for(let y=3.34;y<H-2.4;y+=2.63)seams.push(frame(x,y,Math.PI/2,1,1,1))
 const piles=[loops,hooks,seams].map((list,k)=>{
  const o=add(shapes[0][k],[0x48484a,0x333538,0x727273][k],['loop_pile','hook_pile','lockstitch'][k],list.length)
  list.forEach((m,j)=>o.setMatrixAt(j,m))
  o.instanceMatrix.needsUpdate=true;o.frustumCulled=false
  const bounds=new T.Box3(),origin=V()
  for(const m of list)bounds.expandByPoint(origin.setFromMatrixPosition(m))
  return {o,list,bounds,angle:fit[key],view:new T.Matrix4(),clipped:false}
 })
 return {skin,side,home,key,piles,angle:fit[key],matrix:new T.Matrix4()}

}
export function updateCuffs(model,zoom,surface,cam){
 if(!shapes)shapes=[fibres(),fibres(true)]
 if(!cache.has(model)){
  const groups=[]
  for(const s of ['L','R'])for(const part of ['outer','rear'])groups.push(install(model,s+'_'+part+'_cuff',surface))
  cache.set(model,groups)
 }
 const clip=cam&&zoom>8?new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse,model.matrixWorld):null
 const p=V(),placed=new T.Matrix4(),local=new T.Matrix4(),box=new T.Box3()
 for(const group of cache.get(model)){
  // A colourway can first be opened at any lift angle. Transform the trim
  // relative to that initial pose, including the individual loop instances.
  const {piles,key,side,home,skin,matrix}=group
  if(group.angle!==fit[key]){
   group.angle=fit[key]
   matrix.multiplyMatrices(wrist(side),home)
   const rotation=new T.Matrix3().getNormalMatrix(matrix)
   for(const {geo,points,normals} of skin){
    const {position,normal}=geo.attributes
    position.copyArray(points.array);position.applyMatrix4(matrix);position.needsUpdate=true
    normal.copyArray(normals.array);normal.applyNormalMatrix(rotation);normal.needsUpdate=true
    geo.boundingSphere=null
   }
  }
  // Test the camera against the original hook positions in a single
  // transform. Most close-ups miss the entire cuff, even when orbiting.
  if(clip)local.multiplyMatrices(clip,matrix)
  for(const [i,pile] of piles.entries()){
  const {o,list}=pile
  o.visible=zoom>(i===2?4:12)
  if(!o.visible)continue
  o.geometry=shapes[zoom>78?1:0][i]
  if(!clip){
   pile.clipped=false
   if(o.count===list.length&&pile.angle===group.angle)continue
  }else{
   if(pile.clipped&&pile.angle===group.angle&&pile.view.equals(local)&&
      pile.left===cam.left&&pile.right===cam.right&&pile.bottom===cam.bottom&&pile.top===cam.top)continue
   pile.clipped=true
   pile.view.copy(local)
   pile.left=cam.left;pile.right=cam.right;pile.bottom=cam.bottom;pile.top=cam.top
   box.copy(pile.bounds).applyMatrix4(local)
   if(box.max.x<cam.left-.003||box.min.x>cam.right+.003||box.max.y<cam.bottom-.003||box.min.y>cam.top+.003){
    o.count=0
    continue
   }
  }
  if(pile.angle!==group.angle){o.boundingSphere=null;pile.angle=group.angle}
  let count=0
  for(const original of list){
   if(clip){
    p.setFromMatrixPosition(original).applyMatrix4(local)
    if(p.x<cam.left-.003||p.x>cam.right+.003||p.y<cam.bottom-.003||p.y>cam.top+.003)continue
   }
   o.setMatrixAt(count++,placed.multiplyMatrices(matrix,original))
  }
  o.count=count
  o.instanceMatrix.clearUpdateRanges()
  o.instanceMatrix.addUpdateRange(0,count*16)
  o.instanceMatrix.needsUpdate=true
  }
 }
}
