import * as T from 'three'
// Digitise the actual supplied mark. Follow curved rows through the mask
// and stagger needle holes rather than chopping every row at the same x.
const V=()=>new T.Vector3(),cache=new WeakMap()
const rings=12,sides=9
const noise=i=>Math.sin(i*23.764+.83)*.5+.5
let lines
function punches(image){
 if(lines)return lines
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=260
 const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0)
 const data=ctx.getImageData(0,0,512,260).data
 function alpha(x,y){
  if(x<0||x>=511||y<0||y>=259)return 0
  const i=4*(Math.floor(y)*512+Math.floor(x))+3,u=x%1,v=y%1
  return (1-v)*(data[i]*(1-u)+data[i+4]*u)+v*(data[i+2048]*(1-u)+data[i+2052]*u)
 }
 lines=[]
 for(let j=-36;j<307;j+=.79){
  const row=x=>j+6*Math.sin(x*.052+j*.017)-4*Math.sin(x*.081-j*.009)+.067*x
  let start=-1,last=0
  for(let x=0;x<=512;x+=.5){
   const value=alpha(x,row(x)),cross=x-.5+.5*(100-last)/(value-last||1)
   if(value>=100&&last<100)start=cross
   if(value<100&&last>=100&&start>=0){
    const len=cross-start
    if(len>.38){
     // Long spans are brick-laid and overlap at the buried ends.
     let from=start,span=14+noise(j)*14
     while(from<cross){
      const end=from+span+6<cross?from+span:cross
      const lo=from===start?from-.08:from-1.54,hi=end===cross?end+.08:end+1.54
      lines.push([lo,row(lo),hi,row(hi),row((lo+hi)/2)])
      from=end;span=19+noise(from+j)*6
     }
    }
    start=-1
   }
   last=value
  }
 }
 return lines
}
function create(model,surface){
 const logo=model.getObjectByName('Chest_embroidery'),yoke=model.getObjectByName('R_front_yoke')
 const runs=punches(logo.material.map.image)
 const geo=new T.BufferGeometry(),faces=[]
 const count=runs.length*(rings+1)*sides
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3))
 geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(count*3),3))
 const colors=new Float32Array(count*3),fiber=new Float32Array(count*4)
 for(let l=0;l<runs.length;l++){
  const [x,y,X,Y]=runs[l],turns=Math.hypot((X-x)*.136,(Y-y)*.196)*6.25
  for(let r=0;r<=rings;r++)for(let j=0;j<sides;j++){
   const a=(l*(rings+1)+r)*sides+j,b=a-j+(j+1)%sides
   if(r<rings)faces.push(a,b,a+sides,b,b+sides,a+sides)
   const t=r/rings,theta=2*Math.PI*j/sides
   const shade=(.9+.07*Math.cos(l*73.15))*(1-.32*Math.abs(2*t-1)**6)
   colors.fill(shade,a*3,a*3+3)
   fiber[4*a]=Math.cos(theta);fiber[4*a+1]=Math.sin(theta)
   fiber[4*a+2]=turns*t+noise(l)*6.28;fiber[4*a+3]=t
  }
 }
 geo.setAttribute('silk',new T.BufferAttribute(fiber,4))
 geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.setIndex(faces)
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xfff8e6,vertexColors:true,roughness:.46}))
 mesh.name='Satin embroidery';mesh.frustumCulled=false;mesh.raycast=()=>{}
 yoke.add(mesh);surface(mesh);mesh.castShadow=false
 const m=mesh.material,base=m.onBeforeCompile
 m.onBeforeCompile=s=>{
  base(s)
  s.vertexShader='attribute vec4 silk; varying vec4 ply;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nply=silk;')
  s.fragmentShader='varying vec4 ply;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float phase=3.*atan(ply.y,ply.x)-ply.z;
   float detail=1.-smoothstep(.17,1.,fwidth(ply.z));
   float filament=1.-smoothstep(.036,.18,fwidth(ply.z));
   float gleam=detail*cos(phase)+filament*.63*cos(phase*7.+.62*sin(ply.z));
   gleam+=.29*(1.-smoothstep(.02,.077,fwidth(ply.z)))*sin(25.*phase+1.43*sin(7.*ply.z));
   diffuseColor.rgb*=.98+.18*gleam;
   roughnessFactor-=.095*gleam;
  `)
 }
 m.customProgramCacheKey=()=>'ivory-satin'
 // Use the same stitched silhouette continuously, even for the full jacket.
 logo.visible=false
 const obj={yoke,runs,mesh,geo,version:-1};cache.set(model,obj);return obj
}
const a=V(),b=V(),pt=V(),n=V(),u=V(),side=V(),axis=V()
function point(attr,x,y,out){
 const X=12+x*16/512,Y=17+y*14/260
 const i=Math.floor(X)+49*Math.floor(Y),s=X%1,t=Y%1,flip=s+t>1
 const f=flip?1-s:s,g=flip?1-t:t
 return out.fromBufferAttribute(attr,flip?i+50:i).multiplyScalar(1-f-g)
  .addScaledVector(u.fromBufferAttribute(attr,flip?i+49:i+1),f)
  .addScaledVector(u.fromBufferAttribute(attr,flip?i+1:i+49),g)
}
export function embroidery(model,surface){
 const {yoke,runs,geo,version}=cache.get(model)||create(model,surface)
 const {position:p,normal}=yoke.geometry.attributes
 if(p.version===version)return
 cache.get(model).version=p.version
 let k=0,l=0
 for(const [x,y,X,Y,mid] of runs){
  point(p,x,y,a);point(p,X,Y,b)
  axis.subVectors(b,a).normalize()
  const rise=.000099+noise(l)*.000029,width=.000095+.000013*noise(l+87)
  for(let r=0;r<=rings;r++){
   const t=r/rings,s=4*t*(1-t)
   const xx=x+(X-x)*t,yy=y+(Y-y)*t+s*(mid-.5*(y+Y))
   point(normal,xx,yy,n).normalize()
   side.crossVectors(n,axis).normalize()
   point(p,xx,yy,pt).addScaledVector(n,rise-.000035-(rise+.000084)*Math.abs(2*t-1)**7)
   const end=(2*t-1)**7
   const roll=Math.min(2.25,.0026/Math.max(.0005,a.distanceTo(b)))*end
   for(let j=0;j<sides;j++){
    const i=k/3*4,theta=2*Math.PI*j/sides,phase=theta*3-geo.attributes.silk.array[i+2]
    const angle=theta+.24*Math.sin(phase)
    u.copy(side).multiplyScalar(Math.cos(angle)).addScaledVector(n,Math.sin(angle))
    u.addScaledVector(axis,roll*Math.sin(angle)).normalize().toArray(geo.attributes.normal.array,k)
    u.copy(side).multiplyScalar(width*Math.cos(theta)).addScaledVector(n,.000078*Math.sin(theta))
    u.multiplyScalar((1+.085*Math.cos(phase))*(1-.7*Math.abs(end))).add(pt).toArray(geo.attributes.position.array,k)
    k+=3
   }
  }
  l++
 }
 geo.attributes.normal.needsUpdate=geo.attributes.position.needsUpdate=true
}
