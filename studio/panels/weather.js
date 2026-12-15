import {backdrop,pixelScale} from './waterPass'
import {runoff,resetWater} from './runoff'
import {finish,shade} from './finish'
import {fit,hoodGLSL} from './fit'
import {drape} from './drape'
let project
import * as T from 'three'
export const weather={wind:.48,from:270,rain:0,azimuth:335,tilt:42}
const V=(...x)=>new T.Vector3(...x),sat=x=>Math.max(0,Math.min(1,x)),rad=x=>x*Math.PI/180
function direction(a,t=90){return V(-Math.sin(rad(a))*Math.sin(rad(t)),-Math.cos(rad(t)),-Math.cos(rad(a))*Math.sin(rad(t)))}
const W=23,H=25,D=15,n=W*H*D,dp=new Float32Array(n*4),velocity=new Float32Array(n*4)
const at=(x,y,z)=>4*(x+y*W+W*H*z),S=.04
const field=new T.Data3DTexture(dp,W,H,D)
field.type=T.FloatType;field.format=T.RGBAFormat;field.minFilter=field.magFilter=T.LinearFilter;field.needsUpdate=true
const nodes=[],key=new Map(),wetItems=[]
const uniforms={hoodFit:{value:new T.Vector2()},motion:{value:field},amount:{value:1},timeSec:{value:0}}
let time=0,acc=0,items=[],prev='',lastWet=-Infinity
export function initWeather(model){
 // Average surface normals and pressure at a reduced lattice. Neighbours share elastic load.
 const samples=new Map()
 model.traverse(o=>{
 if(!o.isMesh||!o.geometry.attributes.uv1||['lining','inside'].includes(o.material.name))return
 const {position:p,normal:a}=o.geometry.attributes
 for(let j=0;j<p.count;j++){
 const x=Math.round(p.getX(j)/S)+11,y=Math.min(H-2,Math.round(p.getY(j)/S)+12),z=Math.round(p.getZ(j)/S)+7
 let id=at(x,y,z),s=samples.get(id)
 if(!s){s={id,x:(x-11)*S,y:(y-12)*S,z:(z-7)*S,n:V()};samples.set(id,s)}
 s.n.add(V().fromBufferAttribute(a,j))
 }
 })
 project=drape(samples,S,W,H,dp,velocity)
 for(const s of samples.values())s.n.normalize()
 for(let z=1;z<D-1;z++)for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  let id=at(x,y,z),s=samples.get(id)
  if(!s){
   let dist=.010
   for(const a of samples.values()){
    const d=(a.x-(x-11)*S)**2+(a.y-(y-12)*S)**2+(a.z-(z-7)*S)**2
    if(d<dist){s=a;dist=d}
   }
  }
  if(!s)continue
  let X=(x-11)*S,Y=(y-12)*S,Z=(z-7)*S
  const loose=sat((.19-Y)*2.15),hood=sat((Y-.24)*7.7),hem=sat((-.245-Y)*7.4),arm=sat((Math.abs(X)-.18)*15)
  const fix=Math.exp(-(((Y-.186)/.072)**2))*sat(1.6-Math.abs(X)*5)
  let mobility=(.19+.6*loose+.26*arm+.54*hem+.4*hood)*(1-.97*fix)
  if(Math.abs(X)<.021&&Z>.06)mobility*=.58
  nodes.push({id,x:X,y:Y,z:Z,N:s.n,stiff:105+280*(1-sat(mobility)),mobility,hem,arm,neighbours:[]})
  key.set(id,true)
 }
 for(const s of nodes)for(const d of [-4,4,-4*W,4*W,-4*W*H,4*W*H])if(key.has(s.id+d))s.neighbours.push(s.id+d)
}
function integrate(h,dir){
 time+=h
 const wind=weather.wind,force=wind*wind*4.3
 for(const node of nodes){
  const {id,x,y,z,N,stiff,mobility,hem,arm,neighbours}=node
  const nd=N.dot(dir),phase=3.25*time-9.5*(dir.x*x+dir.z*z)+y*4
  const strength=force*mobility*(.76+.31*Math.sin(phase)+.22*Math.sin(phase*1.76-2.2*z))
  const pulse=Math.sin(phase*1.7+14*y)+.47*Math.sin(phase*2.87-24*y+1.4)
  const normalForce=nd*Math.abs(nd)*.48+.29*pulse*(hem+arm+.5)
  const lift=(hem+.33*arm)*(.32+.47*Math.sin(phase*2.3+5*x))
  for(let j=0;j<3;j++){
   const k=id+j,val=dp[k]
   let spring=0
   for(let m=0;m<neighbours.length;m++)spring+=dp[neighbours[m]+j]-val
   const load=strength*(j===0?.68*dir.x+normalForce*N.x:j===1?lift+normalForce*N.y:.68*dir.z+normalForce*N.z)
   velocity[k]+=h*(load+(j===1?-3.1*mobility:j===0?-arm*x*7*mobility:-z*17*mobility)-stiff*val+126*spring-9.6*velocity[k])
  }
 }
 for(const {id} of nodes)for(let j=0;j<3;j++)dp[id+j]+=h*velocity[id+j]
 project(h)
}
export function surface(o){
 const m=o.material=o.material.clone(),weave=o.userData.weave
 const pos=o.geometry.attributes.position
 finish(o)
 const saturation=new T.BufferAttribute(new Float32Array(pos.count),1)
 o.geometry.setAttribute('soak',saturation)
 if(weave&&!['inside','lining'].includes(m.name))wetItems.push({o,saturation,exposure:new Float32Array(pos.count)})
 m.onBeforeCompile=s=>{
  if(weave){weave(s);shade(s,m)}
  Object.assign(s.uniforms,uniforms)
  s.uniforms.hoodPiece={value:+/hood|peak|brim|crown|drawcord|face_binding|elastic|_lock/i.test(o.name)}
  s.vertexShader=`
 ${hoodGLSL}
 uniform highp sampler3D motion;
 uniform float amount;
 attribute float slit;varying float opening;
 attribute float soak;
 varying float wet;
 vec3 moveFabric(vec3 p){
 vec3 coord=(p*25.+vec3(11.5,12.5,7.5))/vec3(23.,25.,15.);
 coord.y=min(coord.y,.94); vec3 d=texture(motion,coord).xyz;
 if(hoodPiece>.5){
 float brim=smoothstep(.35,.395,p.y)*smoothstep(.045,.11,p.z);
 d=mix(d,texture(motion,vec3(coord.x,.88,.66)).xyz,brim*.92);
 }
 return tailor(p)+amount*d;
 }\n`+s.vertexShader.replace('#include <beginnormal_vertex>',`
 #include <beginnormal_vertex>
 opening=slit;wet=soak;
 if(amount>.0001||hoodPiece>.5||abs(position.x)>.19){
 vec3 T=normalize(cross(abs(normal.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.),normal));
 vec3 B=cross(normal,T);
 vec3 p0=moveFabric(position);
 objectNormal=normalize(cross(moveFabric(position+.002*T)-p0,moveFabric(position+.002*B)-p0));
 }`).replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=moveFabric(position);')
  if(weave){
   s.fragmentShader=`
   varying float opening;varying float wet;
   uniform float timeSec;
   `+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   if(opening<0.)discard;
   roughnessFactor=mix(roughnessFactor,.415,wet);
   diffuseColor.rgb*=1.-.39*wet;
   if(!gl_FrontFacing){diffuseColor.rgb=vec3(.041,.044,.048)+.023*diffuseColor.rgb;roughnessFactor=.82;}
   `).replace('#include <opaque_fragment>',`
   #include <opaque_fragment>
   `)
  }
 }
 if(!o.isInstancedMesh){
  o.castShadow=o.receiveShadow=true
  const depth=o.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  depth.onBeforeCompile=s=>{
   const shader={vertexShader:s.vertexShader,fragmentShader:'',uniforms:s.uniforms}
   m.onBeforeCompile(shader)
   s.vertexShader=shader.vertexShader.replace('transformed=moveFabric(position);','transformed=moveFabric(position); opening=slit;')
   s.fragmentShader='varying float opening;\n'+s.fragmentShader.replace('void main() {','void main() { if(opening<0.)discard;')
  }
  depth.customProgramCacheKey=()=>weave?'wovenDepth':'trimDepth'
 }
 const water=o.isInstancedMesh&&!!o.geometry.attributes.waterInfo
 if(water){
  const previous=m.onBeforeCompile
  m.onBeforeCompile=s=>{
   previous(s)
   s.vertexShader='varying vec3 beadData;\n'+s.vertexShader.replace('uniform float hoodPiece;',`
    attribute vec4 triA,triB,triC,waterInfo;
    #define hoodPiece waterInfo.x
   `).replace('transformed=moveFabric(position);',`
    // Evaluate each corner with exactly the shell vertex function, then
    // interpolate. Sampling wind just at the centre drifts on folded cloth.
    vec3 pa=moveFabric(triA.xyz),pb=moveFabric(triB.xyz),pc=moveFabric(triC.xyz);
    vec3 shift=(pa-triA.xyz)*triA.w+(pb-triB.xyz)*triB.w+(pc-triC.xyz)*triC.w;
    vec3 localPoint=mat3(instanceMatrix)*position;
    vec3 up0=normalize(cross(triB.xyz-triA.xyz,triC.xyz-triA.xyz));
    vec3 up1=normalize(cross(pb-pa,pc-pa));
    vec3 axisR=cross(up0,up1);
    if(waterInfo.y<.000001){
     shift+=cross(axisR,localPoint)+cross(axisR,cross(axisR,localPoint))/max(.001,1.+dot(up0,up1));
    }
    beadData=waterInfo.yzw;
    transformed=position+inverse(mat3(instanceMatrix))*shift;
   `).replace('if(amount>.0001||hoodPiece>.5||abs(position.x)>.19)','if(false)')
   s.uniforms.shellImage=backdrop;s.uniforms.waterPPM=pixelScale
   s.fragmentShader='uniform sampler2D shellImage;uniform float waterPPM;varying vec3 beadData;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 size=vec2(textureSize(shellImage,0)),uv=gl_FragCoord.xy/size;
    float radius=waterPPM*beadData.y;
    float ndv=clamp(normal.z,0.,1.);
    float fresnel=.0204+.9796*pow(1.-ndv,5.);
    // Bend the camera ray through a convex water/air interface. A bounded
    // ray length keeps background samples inside the local contact patch.
    vec3 bent=refract(vec3(0.,0.,-1.),normal,1./1.333);
    vec2 shift=bent.xy*radius*(.61+.94*ndv)/size;
    vec3 ground=texture2D(shellImage,uv).rgb;
    vec3 refracted=texture2D(shellImage,clamp(uv+shift,vec2(0.),vec2(1.))).rgb;
    float contrast=abs(dot(refracted-ground,vec3(.22,.7,.08)));
    refracted=mix(refracted,ground,smoothstep(.33,.75,contrast));
    float nearView=smoothstep(.7,8.,radius);
    float rim=pow(1.-ndv,1.5);
    float beam=dot(normal,normalize(vec3(-.37,.49,.8)));
    float glint=smoothstep(mix(.67,.965,nearView),.997,beam);
    float bounce=smoothstep(.80,.984,dot(normal,normalize(vec3(.45,-.72,.57))));
    float caustic=pow(max(dot(normal,normalize(vec3(.29,-.86,.41))),0.),10.);
    vec3 glass=refracted*vec3(.93,.966,.995)*(.65+.29*ndv+.31*caustic);
    vec3 sky=outgoingLight*.085+vec3(.34,.41,.47);
    outgoingLight=mix(glass,sky,fresnel)+vec3(.96,.986,1.)*(mix(.64,.91,nearView)*glint+.24*bounce+.12*rim);
    // Preserve a bright subpixel highlight as the bead approaches a pixel.
    outgoingLight+=vec3(.07,.09,.10)*(1.-nearView)*ndv;
    diffuseColor.a=beadData.x>0.?.43:.985;
    #include <opaque_fragment>`)
  }
 }
 m.customProgramCacheKey=()=>water?'water':weave?'wovenWeather':'trimWeather'
}
// Orthographic rain shadow from the direction of travel. Store coverage in garment coordinates.
function exposure(dir){
 const a=V().crossVectors(dir,V(0,0,1)).normalize(),b=V().crossVectors(dir,a).normalize(),size=256
 let depth=new Float32Array(size*size).fill(100)
 const p=V(),N=V()
 for(const {o,exposure} of items){
 const {position,normal}=o.geometry.attributes
 for(let j=0;j<position.count;j++){
  p.fromBufferAttribute(position,j);N.fromBufferAttribute(normal,j)
  const x=Math.round(p.dot(a)*146)+128,y=Math.round(p.dot(b)*146)+128
  let z=p.dot(dir)
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let k=x+dx+size*(y+dy);depth[k]=Math.min(depth[k],z)}
  exposure[j]=Math.max(0,-dir.dot(N))
 }
 }
 for(const {o,exposure} of items){
 const pos=o.geometry.attributes.position
 for(let j=0;j<pos.count;j++){
  p.fromBufferAttribute(pos,j)
  const k=Math.round(p.dot(a)*146)+128+size*(Math.round(p.dot(b)*146)+128)
  exposure[j]*=1-.955*sat((p.dot(dir)-depth[k]-.022)/.042)
 }
 const idx=o.geometry.index.array,avg=new Float32Array(pos.count),cnt=new Uint16Array(pos.count)
 for(let pass=0;pass<4;pass++){
  avg.fill(0);cnt.fill(0)
  for(let j=0;j<idx.length;j+=3){
   const a=idx[j],b=idx[j+1],c=idx[j+2]
   avg[a]+=exposure[b]+exposure[c];avg[b]+=exposure[a]+exposure[c];avg[c]+=exposure[b]+exposure[a]
   cnt[a]+=2;cnt[b]+=2;cnt[c]+=2
  }
  for(let j=0;j<avg.length;j++)exposure[j]=(exposure[j]*3+avg[j])/(3+cnt[j])
 }
 }
}
// The contact solver samples the rain that reaches fabric. These additional
// trajectories miss the jacket, passing around it in the same local frame.
let shower
const matrix=new T.Matrix4(),orient=new T.Quaternion(),vertical=V(0,1,0)
const seeds=Array.from({length:1650},(_,i)=>{
 const random=k=>T.MathUtils.euclideanModulo(Math.sin(i*17.322+k*154.21)*47981.513,1)
 return [random(1),random(2),random(3),random(4)]
})
export function addRain(scene){
 shower=new T.InstancedMesh(new T.SphereGeometry(1,7,5),
  new T.MeshStandardMaterial({color:0x9ab6cc,roughness:.1,transparent:true,depthWrite:false,opacity:.27}),seeds.length)
 shower.frustumCulled=false;shower.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(shower)
}
function passBy(model,dir,scale){
 shower.visible=scale>.03&&weather.rain>0
 if(!shower.visible)return
 shower.quaternion.copy(model.quaternion);shower.material.opacity=.32*scale
 const u=V().crossVectors(dir,V(0,0,1)).normalize(),v=V().crossVectors(u,dir).normalize()
 orient.setFromUnitVectors(vertical,dir)
 const p=V(),size=V()
 let j=0
 for(let i=0;i<seeds.length*weather.rain;i++){
  const [a,b,c,d]=seeds[i],x=(a-.5)*1.92,y=(b-.5)*1.75
  if(x*x+y*y<.222)continue
  const speed=2.1+2.2*d,r=.00048+.00074*d
  const z=((c+time*speed/1.84)%1-.5)*1.84
  p.copy(dir).multiplyScalar(z).addScaledVector(u,x).addScaledVector(v,y)
  if(p.y<-.47)continue
  size.set(r,.002*speed,r)
  shower.setMatrixAt(j++,matrix.compose(p,orient,size))
 }
 shower.count=j;shower.instanceMatrix.needsUpdate=true
}
export function stepWeather(dt,model,scale,zoom=1,cam){
 uniforms.hoodFit.value.set(fit.volume,fit.cinch)
 dt=Math.min(dt,.075)
 const dir=direction(weather.from),rain=direction(weather.azimuth,weather.tilt)
 acc+=dt
 while(acc>=1/90){integrate(1/90,dir);acc-=1/90}
 field.needsUpdate=true;uniforms.amount.value=scale;uniforms.timeSec.value=time
 let key=[model.uuid,weather.azimuth,weather.tilt,Math.round(fit.Main*15),Math.round(fit.L_lift*9),Math.round(fit.R_lift*9)].join('-')
 if(weather.rain>0&&key!==prev){
  items=wetItems.filter(item=>item.o.parent===model)
  exposure(rain);prev=key
 }
 if(weather.rain>0)lastWet=time
 if(time-lastWet<42){
  for(const {o,saturation,exposure} of wetItems){
   const a=saturation.array,load=o.parent===model?weather.rain:0
   for(let j=0;j<a.length;j++)a[j]=sat(a[j]+dt*(load*exposure[j]*2.2*(1-a[j])-.086*a[j]))
   saturation.needsUpdate=true
  }
 }
 passBy(model,rain,scale)
 window.waterStats=runoff(model,items,weather.rain,dt,surface,rain,zoom,dir.multiplyScalar(.12*weather.wind**2),cam)
}
export function dry(){lastWet=-Infinity;for(const model of new Set(wetItems.map(({o})=>o.parent)))resetWater(model);for(const {saturation} of wetItems){saturation.array.fill(0);saturation.needsUpdate=true}}
