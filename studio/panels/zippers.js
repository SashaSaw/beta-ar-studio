import {frontReturns} from './placket'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const V=(...p)=>new T.Vector3(...p),at=(attr,i)=>V().fromBufferAttribute(attr,i)
const sets=new WeakMap()
function profile(contour,height,bevel=.15,steps=3){
 const shape=new T.Shape(contour.map(([x,y])=>new T.Vector2(x,y)))
 return new T.ExtrudeGeometry(shape,{depth:height-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:steps}).translate(0,0,bevel-height/2)
}
const box=(w,h,d,r,x,y,z)=>new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z)
function part(geos){
 const g=mergeGeometries(geos.map(m=>m.index?m.toNonIndexed():m))
 return mergeVertices(g,1e-5)
}
// Millimetres in the slider frame. Two separate die-cast plates surround the
// chain. A central wedge parts the rows, and the ring passes beneath the arch.
function sliderShapes(){
 const outline=[[-4.5,-6],[-5.2,-4.7],[-5.2,-2.8],[-3.8,1],[-3.6,5.8],[-3.15,6.35],[3.15,6.35],[3.6,5.8],[3.8,1],[5.2,-2.8],[5.2,-4.7],[4.5,-6]]
 const body=[profile(outline,1.65,.34).translate(0,0,1.48),profile(outline,1.1,.22).translate(0,0,-2.2),
  profile([[-1.2,-5.5],[-1.5,-4.5],[-.24,1.05],[.24,1.05],[1.5,-4.5],[1.2,-5.5]],3.2,.17).translate(0,0,-.35)]
 for(const s of [-1,1]){
  body.push(box(.9,5.4,2.75,.28,s*3.44,3.53,.14))
  body.push(box(.92,4.3,2.75,.3,0,0,0).rotateZ(.36*s).translate(s*4.19,-1.08,.14))
 }
 // Rounded U-shaped bridge extruded along the axle, with a real aperture.
 const bridge=profile([[-4.8,2.2],[-4.8,4.1],[-4,5.25],[-3,5.63],[2.9,5.63],[3.7,5.32],[4.3,4.4],[4.3,2.2],[2.64,2.2],[2.64,4.14],[-3.05,4.14],[-3.05,2.2]],2.54,.18)
 bridge.applyMatrix4(new T.Matrix4().makeBasis(V(0,1,0),V(0,0,1),V(1,0,0)))
 const detailing=[box(1.62,5.6,.24,.098,0,-.2,5.83)]
 for(const s of [-1,1]){
  detailing.push(new T.CylinderGeometry(.55,.55,.25,24).rotateX(Math.PI/2).translate(s*3.56,-4.1,2.38))
  detailing.push(box(.28,4.2,.15,.065,s*2.93,3.48,2.34))
 }
 const relief=[]
 for(let j=-1;j<2;j++)relief.push(box(1.24,.32,.2,.095,0,j*1.25,5.99))
 return [part(body),part([bridge,...relief]),part(detailing)]
}
const forms=sliderShapes()
const stop=part([box(3.38,4.9,2.08,.58,0,0,0),...[-1,0,1].map(y=>box(2.16,.39,.4,.15,0,y,1.05))])
const endCap=part([box(6.7,3.45,2.52,1.1,0,0,0),box(4.8,1.4,.54,.26,0,0,1.23)])
// A bulbous tip seats between the narrowed necks of the opposed row.
// Measured across the chain the two lobes overlap by 1.7 mm.
const tooth=part([profile([[-1.79,-.63],[-1.63,-.76],[-.26,-.76],[.21,-.254],[.84,-.254],[1.28,-.61],[1.68,-.61],[1.9,-.45],[1.96,-.18],[1.96,.18],[1.9,.45],[1.68,.61],[1.28,.61],[.84,.254],[.21,.254],[-.26,.76],[-1.63,.76],[-1.79,.63]],1.27,.047,2)])
function fabricMap(warp,weft,contrast){
 const size=1024,d=new Uint8Array(size*size*4)
 for(let i=0;i<size*size;i++){
  const x=(i%size)/size*warp,y=Math.floor(i/size)/size*weft
  const u=x%1-.5,v=y%1-.5,a=(Math.floor(x)+Math.floor(y))%2
  const strand=a?u:v,cross=a?v:u
  const relief=Math.sqrt(1-4*strand*strand)*(.76+.24*Math.cos(Math.PI*cross))
  const twist=Math.cos((strand*5.5+cross*2)*2*Math.PI)
  const h=Math.min(255,239+contrast*(.16*twist+relief-.87+.03*Math.sin(639*x+45*y)))
  d.set([h,h,h,255],i*4)
 }
 const t=new T.DataTexture(d,size,size)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
const tapeMap=fabricMap(50,64,131),sealMap=fabricMap(40,72,43)
function dress(o,map){
 const m=o.material
 m.color.copy(swatch(o)).multiplyScalar(map===tapeMap?1.2:1.07)
 m.bumpMap=m.map=map;m.bumpScale=map===tapeMap?.000134:.000062;m.needsUpdate=true
}
function swatch(obj){
 const c=document.createElement('canvas');c.width=c.height=1
 const ctx=c.getContext('2d');ctx.drawImage(obj.material.map.image,0,0,1,1)
 const [r,g,b]=ctx.getImageData(0,0,1,1).data
 return new T.Color().setRGB(r/255,g/255,b/255,T.SRGBColorSpace)
}
// Alloy texture is evaluated in the casting's millimetre coordinates, before
// the slider is posed. Filter the fine grain out at normal viewing distances.
function finishCast(o,source,count){
 const src=source.attributes.position.array,coords=new Float32Array(src.length*count)
 for(let i=0;i<count;i++){
  coords.set(src,i*src.length)
  for(let j=i*src.length;j<(i+1)*src.length;j+=3)coords[j]+=i*.771
 }
 o.geometry.setAttribute('castOffset',new T.BufferAttribute(coords,3))
 const m=o.material,compile=m.onBeforeCompile
 m.onBeforeCompile=s=>{
  compile(s)
  if(!s.fragmentShader)return
  s.vertexShader='attribute vec3 castOffset; varying vec3 castPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncastPoint=castOffset;')
  s.fragmentShader=`
   varying vec3 castPoint;
   float metalSeed(vec3 v){
    vec3 p=fract(floor(v)*vec3(.0973,.1031,.1099));
    p+=dot(p,p.yxz+33.33);
    return fract((p.x+p.y)*p.z)-.5;
   }
   float metalGrain(vec3 v){
    vec2 uv=v.xy+v.z*vec2(.631,.773);
    vec2 i=floor(uv),f=fract(uv);f=f*f*(3.-2.*f);
    return mix(mix(metalSeed(vec3(i,4.)),metalSeed(vec3(i+vec2(1.,0.),4.)),f.x),
               mix(metalSeed(vec3(i+vec2(0.,1.),4.)),metalSeed(vec3(i+1.,4.)),f.x),f.y);
   }
  `+s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   float mmPerPixel=length(fwidth(castPoint));
   float closeDetail=1.-smoothstep(.002,.043,mmPerPixel);
   float brush=metalGrain(castPoint*vec3(4.1,98.,35.))*(1.-smoothstep(.002,.035,mmPerPixel));
   float pit=metalGrain(castPoint*66.)*closeDetail;
   float grain2=metalGrain(castPoint.zyx*105.+2.53)*closeDetail;
   float stipple=metalGrain(castPoint*vec3(17.,21.,19.))*(1.-smoothstep(.018,.101,mmPerPixel));
   float micro=metalGrain(castPoint*vec3(287.,396.,337.))*(1.-smoothstep(.001,.006,mmPerPixel));
   float textureShade=.17*brush+.205*pit+.072*stipple+.11*grain2+.24*micro;
   diffuseColor.rgb*=1.+textureShade;
   roughnessFactor=clamp(roughnessFactor+textureShade*.45,.15,.78);
   normal=normalize(normal+vec3(.07*pit+.05*micro,.08*brush+.04*grain2,.049*stipple));
  `)
 }
 m.customProgramCacheKey=()=>'metalCast'
}
function mount(model,parent,source,color,metalness,roughness,surface,count=1){
 const size=source.attributes.position.count,geo=new T.BufferGeometry()
 for(const key of ['position','normal'])geo.setAttribute(key,new T.BufferAttribute(new Float32Array(size*count*3),3))
 const idx=new Uint32Array(source.index.count*count)
 for(let j=0;j<count;j++)for(let i=0;i<source.index.count;i++)idx[j*source.index.count+i]=j*size+source.index.array[i]
 geo.setIndex(new T.BufferAttribute(idx,1))
 const o=new T.Mesh(geo,new T.MeshStandardMaterial({color,metalness,roughness}))
 o.name='Cast · '+parent.name;o.userData.offset=parent.userData.offset;o.userData.skipHardware=true
 o.frustumCulled=false;o.position.copy(parent.position);model.add(o);surface(o);finishCast(o,source,count)
 const dst=geo.attributes,src=source.attributes
 return (origin,x,y,z,j=0)=>{
  if(j===0)geo.boundingSphere=null
  for(const key of ['position','normal']){
   const a=src[key].array,b=dst[key].array,k=key==='position'?.001:1,offset=j*size*3
   const ox=key==='position'?origin.x:0,oy=key==='position'?origin.y:0,oz=key==='position'?origin.z:0
   for(let i=0;i<a.length;i+=3){
    const u=a[i]*k,v=a[i+1]*k,w=a[i+2]*k
    b[offset+i]=ox+x.x*u+y.x*v+z.x*w
    b[offset+i+1]=oy+x.y*u+y.y*v+z.y*w
    b[offset+i+2]=oz+x.z*u+y.z*v+z.z*w
   }
   dst[key].needsUpdate=true
  }
 }
}
// Recessed pocket mouth joins the edges to the existing buried pocket bag.
// Construct it directly between the moving lip samples so a grazing camera
// sees a continuous dark facing even at a sharp bend in the host panel.
function pocketFacing(model,tape,track,surface){
 const rows=track.path.length,cols=9,g=new T.BufferGeometry(),idx=[],uv=[]
 const position=new T.BufferAttribute(new Float32Array(rows*cols*3),3)
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  uv.push(i/(cols-1),j/8)
  const a=j*cols+i
  if(j>0&&i>0)idx.push(a-cols-1,a-1,a,a-cols-1,a,a-cols)
 }
 g.setIndex(idx);g.setAttribute('position',position);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const facing=new T.Mesh(g,new T.MeshStandardMaterial({color:0x323337,map:tapeMap,side:T.DoubleSide,roughness:.84}))
 facing.userData.offset=tape.userData.offset;facing.userData.skipHardware=true
 facing.name='Pocket facing · '+track.name;facing.frustumCulled=false
 model.add(facing);surface(facing)
 return ()=>{
  const p=tape.geometry.attributes.position
  for(let j=0;j<rows;j++){
   const a=at(p,7*j+2).lerp(at(p,7*j+1),.65),b=at(p,7*j+4).lerp(at(p,7*j+5),.65)
   for(let i=0;i<cols;i++){
    const t=i/(cols-1),v=a.clone().lerp(b,t).addScaledVector(track.path[j].z,.002+.006*Math.sin(t*Math.PI))
    position.setXYZ(j*cols+i,v.x,v.y,v.z)
   }
  }
  position.needsUpdate=true;g.computeVertexNormals();g.boundingSphere=null
 }
}
function assemble(model,rig,surface){
 const parts=[]
 for(const track of rig.tracks){
  const get=key=>model.getObjectByName(track.name+'_'+key)
  const main=track.name==='Main',plate=get('slider'),ring=get('pull_ring'),tape=get('tape')
  const alloy=swatch(plate).lerp(new T.Color(0x8c8984),.24)
  const contrast=alloy.clone().multiplyScalar(.28)
  const metal=alloy.clone().lerp(new T.Color(0xc1beb8),.21)
  const casts=forms.map((g,i)=>mount(model,plate,g,[alloy,metal,contrast][i],.68,i===2?.46:.31,surface))
  plate.visible=get('bridge').visible=ring.visible=false
  dress(tape,main?tapeMap:sealMap)
  dress(get('channel'),sealMap)
  const loop=part([new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:32},(_,i)=>{
   const a=i*Math.PI/16;return V(3.64*Math.cos(a),5.93*Math.sin(a),0)
  }),true),64,.78,14,true)])
  const setRing=mount(model,ring,loop,metal,.78,.29,surface)
  const end=mount(model,tape,main?stop:endCap,main?metal:contrast,.47,.39,surface,main?4:2)
  for(const k of ['top_stop','tape_stop_0','tape_stop_-1']){const old=get(k);if(old)old.visible=false}
  const teeth=[]
  if(main)for(const key of ['teeth','teeth_1']){
   const src=get(key),count=src.geometry.attributes.position.count/24
   const put=mount(model,src,tooth,swatch(src).multiplyScalar(.83),.26,.37,surface,count)
   src.visible=false
   teeth.push({src,count,put})
  }
  const facing=track.name.endsWith('_pocket')?pocketFacing(model,tape,track,surface):null
  parts.push({plate,ring,tape,facing,channel:get("channel"),casts,setRing,end,teeth,main,track})
 }
 const state={parts,last:'',returns:frontReturns(model,rig.front,surface)};sets.set(model,state);return state
}
function frame(p,i,stride){
 const a=at(p,i),b=at(p,i+1),c=at(p,i+2),d=at(p,i+3),e=at(p,i+stride)
 const centre=a.clone().lerp(c,.5).addScaledVector(e.clone().sub(a),.5)
 const y=d.sub(a).normalize(),x=b.sub(a).normalize(),z=V().crossVectors(y,x).normalize()
 x.crossVectors(y,z).normalize()
 return [centre,x,y,z]
}
export function updateZippers(model,rig,zoom,spread,surface){
 const state=sets.get(model)||assemble(model,rig,surface)
 const signature=rig.revision
 if(signature!==state.last)state.returns()
 for(const {plate,ring,tape,facing,channel,casts,setRing,end,teeth,main,track} of state.parts){
  const basis=frame(plate.geometry.attributes.position,0,4)
  for(const put of casts)put(...basis)
  const r=ring.geometry.attributes.position
  const line=j=>at(r,j*9).lerp(at(r,j*9+4),.5)
  const centre=line(0).add(line(9)).add(line(18)).multiplyScalar(1/3)
  const x=line(0).sub(centre).normalize(),y=line(7).sub(centre).normalize(),z=V().crossVectors(x,y).normalize()
  y.crossVectors(z,x)
  setRing(centre,x,y,z)
  if(signature===state.last)continue
  const p=tape.geometry.attributes.position,N=track.path.length
  // Use matching row parameters even when drape compresses the original
  // teeth. Follow the active lips directly, preserving contact when open.
  if(facing)facing()
  const linePos=channel.geometry.attributes.position
  for(const {src,count,put} of teeth){
   const right=src.name.endsWith('_1')
   function sample(t){
    const j=Math.min(N-2,Math.max(0,Math.floor(t))),a=right?7*N+j:7*j+3,b=a+(right?1:7)
    return at(linePos,a).lerp(at(linePos,b),t-j)
   }
   const {distances,length}=rig.front
   let knot=0
   for(let i=0;i<count;i++){
    const distance=length*(3.7+i+(right?.5:0))/(count+5.25)
    while(knot<N-2&&distances[knot+1]<distance)knot++
    const t=knot+(distance-distances[knot])/(distances[knot+1]-distances[knot])
    const origin=sample(t),j=Math.round(t)
    const y=sample(t+.95).sub(sample(t-.95)).normalize()
    const x=right?at(p,j*7+6).sub(at(p,N*7+j)):at(p,j*7+3).sub(at(p,j*7))
    const z=V().crossVectors(y,x).normalize()
    x.crossVectors(y,z).normalize()
    if(!right){x.negate();y.negate()}
    origin.addScaledVector(x,-.00105).addScaledVector(z,.00025)
    put(origin,x,y,z,i)
   }
  }
  for(const j of [0,N-1]){
   const t=at(p,j*7+3),a=at(p,j*7),b=at(p,j*7+6),s=j===0?1:-1
   const y=at(p,(j+s)*7+3).sub(t).multiplyScalar(s).normalize()
   const x=t.clone().sub(a).normalize(),z=V().crossVectors(y,x).normalize()
   x.crossVectors(y,z)
   const k=j?1:0
   if(main){
    end(a.addScaledVector(x,.0046).addScaledVector(y,s*.0027).addScaledVector(z,.0008),x,y,z,k*2)
    end(b.addScaledVector(x,-.0046).addScaledVector(y,s*.0027).addScaledVector(z,.0008),x,y,z,k*2+1)
   }else end(t,x,y,z,k)
  }
 }
 state.last=signature
}
