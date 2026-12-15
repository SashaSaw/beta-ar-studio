import {pickZip,grabZip} from './pull'
import {audioControls} from './ambience'
import {armFrame} from './arms'
import {waterPass} from './waterPass'
import {shapeSleeve} from './silhouette'
import {feature} from './feature-film'
import {updateCuffs} from './cuffs'
import {updateCords} from './cords'
import {updateZippers} from './zippers'
import {embroidery} from './embroidery'
import {neckLabel} from './label'
import {setupStitches,updateStitches} from './stitches'
import {buildMenu,closeup} from './inspection'
import {studio} from './lighting'
import {hardware} from './hardware'
let elapsed=0
import {fit,travelMM} from './fit'
import {initWeather,stepWeather,addRain,weather,surface,dry} from './weather'
let delta=1/30,previous=0
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {cloth} from './weave'
const $=s=>document.querySelector(s),film=location.hash==='#film',R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
document.body.prepend(R.domElement)
const canvas=R.domElement,cam=new T.OrthographicCamera(-1,1,1,-1,.1,6),scene=new T.Scene(),models=[],loader=new GLTFLoader(),ray=new T.Raycaster()
cam.position.z=3
const floor=studio(R,scene)
let target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:4})
const screen=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
const uni={image:{value:target.texture},depth:{value:target.depthTexture},res:{value:new T.Vector2()},focal:{value:3},mag:{value:1},iris:{value:1}}
screen.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:uni,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
 varying vec2 v; uniform sampler2D image,depth;uniform vec2 res;uniform float focal,mag,iris;
 void main(){
 float d=texture2D(depth,v).r;
 vec3 col=texture2D(image,v).rgb;
 if(d>.99999){
  vec2 p=v-.5;p.x*=res.x/res.y;
  vec3 falling=col;col=mix(vec3(.57,.55,.51),vec3(.91,.89,.84),exp(-dot(p,p)*1.6));
  p.y+=.389;p.x-=.02;
  if(v.y<.38&&mag<1.5){
   vec2 os=vec2(0.,1.);
   float shade=0.,samples=0.;
   for(int i=0;i<32;i++){
    os=mat2(-.737,-.676,.676,-.737)*os;
    vec2 uv=v+os*sqrt((float(i)+.5)/32.)*vec2(.048,.028);
    if(texture2D(depth,uv).r>.99999){
     shade+=texture2D(image,uv).b;samples+=1.;
    }
   }
   falling.b=mix(falling.b,shade/max(samples,1.),.93);
  }
  col*=1.-.52*clamp(falling.b*2.,0.,1.);col*=1.-.16*exp(-p.x*p.x*29.-p.y*p.y*1850.)*(1.-smoothstep(1.,1.7,mag));
 }else{
  if(mag<6.){
  vec2 os=vec2(0.,1.);
  float shade=0.;
  for(int k=0;k<16;k++){
   os=mat2(-.737,-.676,.676,-.737)*os;
   float rad=(float(k)+1.)*.00185;
   float delta=(d-texture2D(depth,v+os*rad*vec2(res.y/res.x,1.)).r)*5.9;
   shade+=smoothstep(rad*.65,rad*1.8,delta)*(1.-smoothstep(.03,.14,delta));
  }
  col*=1.-.045*shade*(1.-smoothstep(2.,6.,mag));
 }
 float blur=clamp(abs(d*5.9+.1-focal)*mag*iris*54.,0.,13.)*smoothstep(2.,25.,mag);
  if(blur>.65){
   vec2 b=vec2(.0,1.); float wt=1.;
   for(int i=0;i<24;i++){
    b=mat2(-.737,-.676,.676,-.737)*b;
    vec2 tap=v+b*sqrt((float(i)+.5)/24.)*blur/res;
    col+=texture2D(image,tap).rgb;wt+=1.;
   }
   col/=wt;
  }
 }
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }` })))
const names=['Larch','24K Black','Aquaculture / AC','Dark Jade','Stoneflash']
const V=(...p)=>new T.Vector3(...p)
let i=0,dirty=true,anim=null,drag=null,focus=3,ap=0,aspect,span,state={x:0,y:0,z:1,a:-.035,b:.01},dest={...state}
function resize(){
 aspect=innerWidth/innerHeight;span=Math.max(1.18,.94/aspect)
 R.setPixelRatio(film?1:Math.min(2,devicePixelRatio,2250/innerWidth))
 R.setSize(innerWidth,innerHeight);R.getDrawingBufferSize(uni.res.value)
 target.setSize(uni.res.value.x,uni.res.value.y);dirty=true
}
onresize=resize;resize()
function select(j){activeRig=null;i=j;models.forEach((m,k)=>m.visible=k===j);$('#name').textContent=names[j];document.querySelectorAll('nav button').forEach((b,k)=>b.classList.toggle('sel',k===j));dirty=true}
function point(x,y){return new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight)}
function intersect(p,full=false){
 ray.layers.mask=cam.layers.mask;ray.setFromCamera(p,cam)
 const first=ray.intersectObject(models[i],true).find(hit=>{
  for(let m=hit.object;m;m=m.parent)if(!m.visible)return false
  return true
 })
 return full?first:first?.point
}
let apart=false,spread=0,inside=false
function partsMode(v){
 inside=false;apart=v;$('#pieces').classList.toggle('sel',apart)
}
$('#pieces').onclick=()=>{stop();partsMode(!apart);state.z=dest.z=1;state.x=dest.x=state.y=dest.y=0}
// Reserve space for the toolbar at jacket scale only.
function frameHeight(z){
 const space=film?0:(innerWidth<=1500?137:88)
 const full=film?span:Math.max(span,.529/Math.max(.24,.5-space/innerHeight))
 return (span+(full-span)*(1-ease(z-1)))/z*.5*(1+.3*spread)*armFrame(aspect,span,z)
}
function update(){
 const {x,y,z,a,b}=state,h=frameHeight(z)
 Object.assign(cam,{top:y+h,bottom:y-h,left:x-aspect*h,right:x+aspect*h})
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 models[i].children.forEach(m=>{if(/(hood|crown)_lining/i.test(m.name))m.visible=spread>.84;m.position.copy(m.userData.offset).multiplyScalar(spread)})
 models[i].rotation.set(b,a,0);models[i].updateMatrixWorld()
}
let activeRig,shadowKey
function draw(follow=null){


 elapsed+=delta;const rig=hardware(models[i],delta,weather.wind,weather.from,elapsed)
 activeRig=rig
 if(follow)state=follow()
 update()
 const model=models[i]
 // Update attached components only after the panels have moved.
 setupStitches(model,surface);updateStitches(model,state.z,spread,cam)
 embroidery(model,surface,state.z)
 updateZippers(model,rig,state.z,spread,surface)
 updateCords(model,rig,state.z,spread,surface,elapsed)
 updateCuffs(model,state.z,surface,cam)
 stepWeather(delta,model,(1-spread)*(1-ease((state.z-1)/3)),state.z,cam)
 const beads=models[i].getObjectByName('Beads')
 if(beads)beads.visible=!inside&&spread<.025
 floor.visible=state.z<1.45&&spread<.1&&Math.abs(state.b)<.25
 uni.mag.value=state.z;uni.focal.value=focus;uni.iris.value=[1,.38,0][ap]
 // Beyond 4x the wind lattice is stationary. Reuse its shadow map
 // until the model, pose, sun-facing angle or detail level changes.
 const key=[i,state.a,state.b,spread,rig.revision,fit.volume,fit.cinch,state.z].join('/')
 R.shadowMap.autoUpdate=false
 R.shadowMap.needsUpdate=state.z<4||shadowKey!==key
 shadowKey=key
 // Isolate the pocket without detaching it or changing the zip rig.
 if(inside&&!model.userData.insideReady){
  model.userData.insideReady=true
  for(const o of model.children)if(o.name.includes('Internal_')||o.name.includes('internal_dump'))o.layers.enable(2)
  scene.traverse(o=>{if(o.isLight)o.layers.enable(2)})
 }
 cam.layers.set(inside?2:0)
 waterPass(R,target,scene,cam,beads);R.render(screen,flat)
 $('#meter').textContent=state.z.toFixed(1)+'×'
 ;['full','fabric','thread'].forEach((n,j)=>$('#'+n).classList.toggle('sel',j===(state.z<6?0:state.z<120?1:2)))
 dirty=false
}
const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)),ease=x=>.5-.5*Math.cos(Math.PI*clamp(x))
const spot=V(.052,.138,0)
function preset(z,a=-.26,b=.13,shift=0){
 if(z===1)return {x:0,y:0,z,a,b}
 ray.set(V(spot.x+shift,spot.y,1),V(0,0,-1))
 const mesh=models[i].getObjectByName("R_front_yoke")
 const inv=mesh.matrixWorld.clone().invert()
 ray.ray.applyMatrix4(mesh.matrixWorld)
 const hit=ray.intersectObject(mesh)[0]
 const p=hit?hit.point.applyMatrix4(inv):V().fromBufferAttribute(mesh.geometry.attributes.position,49*22+18)
 p.applyEuler(new T.Euler(b,a,0))
 focus=3-p.z;return {x:p.x,y:p.y,z,a,b}
}
function tour(t){

 let v=ease((t-5.6)/4.8)-ease((t-13)/4.6),a=-.09-.21*ease(t/4)+.48*ease((t-4)/4)-.47*ease((t-8)/6)+.34*ease((t-14)/6)
 let z=Math.pow(465,v)
 let p=preset(z,a,.17*ease(t/5),.0013*ease((t-10)/3))
 let f=ease(v*2.8);p.x*=f;p.y*=f
 state=dest=p;dirty=true
}
let flight=null
function stop(){flight=null;anim=null;$('#auto').textContent='▷ Tour';dest={...state}}
function loop(t){
 spread+=((apart?1:0)-spread)*.14
 if(spread<.0001)spread=0
 if(anim!==null){let tm=(t-anim)/1000;tour(tm);if(tm>20)stop()}
 else if(flight){
  let {from,to,at,ms}=flight,q=ease((t-at)/ms)
  let z=from.z*(to.z/from.z)**q
  let k=Math.abs(to.z-from.z)<.01?q:(1/z-1/from.z)/(1/to.z-1/from.z)
  for(let key of ['x','y','a','b'])state[key]=from[key]+(to[key]-from[key])*k
  state.z=z;dirty=true
  if(q===1){flight=null;state={...to};dest={...to}}
 }
 else{
  for(let k of Object.keys(state)){
   let d=dest[k]-state[k]
   if(d){state[k]+=Math.abs(d)<1e-8?d:d*.19;dirty=true}
  }
 }
 delta=(t-previous)/1000;previous=t
 draw()
 requestAnimationFrame(loop)
}
function go(z){
 partsMode(false);
 stop()
 const to=preset(z,z===1?-.035:-.32,z===1?.01:.13)
 flight={from:{...state},to,at:performance.now(),ms:650+Math.abs(Math.log(z/state.z))*245}
}
$('#full').onclick=()=>go(1);$('#fabric').onclick=()=>go(36);$('#thread').onclick=()=>go(610)
$('#auto').onclick=()=>{if(anim!==null)stop();else{stop();partsMode(false);anim=performance.now();$('#auto').textContent='Ⅱ Pause'}}
$('#lens').onclick=()=>{ap=(ap+1)%3;$('#lens').textContent=['ƒ / 2.8','ƒ / 8','All sharp'][ap];dirty=true}
const drawer=$('#drawer')
$('#wind').onclick=()=>{drawer.hidden=!drawer.hidden;$('#wind').classList.toggle('sel',!drawer.hidden)}
const sound=audioControls(weather)
function sync(){
 sound()
 for(let k of ['wind','rain','from','azimuth','tilt']){
 const el=$('#s'+k),ang=el.max!=='100'
 el.value=ang?weather[k]:Math.round(weather[k]*100)
 $('#o'+k).textContent=el.value+(ang?'°':'%')
 }
}
for(const el of document.querySelectorAll('#drawer input[id^=s]'))el.oninput=()=>{
 weather[el.id.slice(1)]=Number(el.value)/(el.max==='100'?100:1);sync()
}
$('#storm').onclick=()=>{Object.assign(weather,{wind:.89,rain:.86,from:270,azimuth:320,tilt:51});sync()}
$('#dry').onclick=()=>{weather.rain=0;dry();sync()}
sync()
function inspection(id,zoom,angle){
 const shot=closeup(models[i],id,zoom,angle)
 focus=shot.focus
 return shot.pose
}
function prepareDetail(id){
 inside=id==='inside'
 if(inside){const el=$('#Main');el.value=0;el.oninput()}
 if(id==='vent')for(const [key,val] of [['R_lift',95],['R_vent',76]]){
  const input=$('#'+key);input.value=val;input.oninput()
 }
 if(id==='attachment'||id==='label'||id==='teeth'||id==='slider'||id==='pull'){
  const slider=$('#Main')
  slider.value=id==='label'?72:(id==='teeth'||id==='attachment')?0:25
  slider.oninput()
 }
 if(id==='rain'){Object.assign(weather,{rain:.88,tilt:61,azimuth:14});sync()}
}
buildMenu(id=>{
 stop();partsMode(false);prepareDetail(id)
 ap=2;$('#lens').textContent='All sharp'
 draw()
 const to=inspection(id)
 flight={from:{...state},to,at:performance.now(),ms:900}
})
$('#save').onclick=()=>{draw();let el=document.createElement('a');el.href=canvas.toDataURL();el.download='Alpha-SV-detail.png';el.click()}
canvas.onwheel=e=>{
 e.preventDefault();if(drag?.zip)return;if(anim!==null||flight)stop()
 const p=point(e.clientX,e.clientY),z=clamp(dest.z*Math.exp(-e.deltaY*(e.ctrlKey?.013:.0028)),1,1100),k=frameHeight(dest.z)-frameHeight(z)
 const hit=intersect(p);if(!hit&&z>dest.z)return;if(hit){focus=3-hit.z;dirty=true}
 dest.x+=p.x*k*aspect;dest.y+=p.y*k;dest.z=z
 if(z===1){dest.x=dest.y=0}
}
const hint=$('#zipHint')
function zipHint(track,e){
 if(!track){hint.hidden=true;return}
 const label=track.name.replace('R_bicep','Bicep pocket').replace('L_','Left ').replace('R_','Right ').replace('Internal','Inside')
 hint.textContent=label+' · '+Math.round(fit[track.name]*100)+'% open'
 hint.hidden=false
 hint.style.transform='translate('+Math.max(5,Math.min(innerWidth-168,e.clientX+16))+'px,'+Math.max(6,e.clientY-40)+'px)'
}
canvas.onpointerleave=()=>{if(!drag)hint.hidden=true}
canvas.onpointerdown=e=>{
 if(drag||!models[i])return
 stop()
 const hit=intersect(point(e.clientX,e.clientY),true)
 const track=!apart&&spread<.01&&pickZip(models[i],activeRig,cam,e,hit)
 const zip=track?grabZip(models[i],activeRig,cam,track,e):null
 zipHint(track,e)
 if(zip){canvas.style.cursor='grabbing';canvas.dataset.zip=track.name}
 drag={zip,track,pointer:e.pointerId,x:e.clientX,y:e.clientY,hit:hit?.point,dist:0,cord:/^[LR]_(lock_|elastic_)/.test(hit?.object.name),start:e.clientY,tension:fit.cinch};canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{
 if(!drag){
  if(!activeRig||apart||spread>.01||flight||anim!==null){hint.hidden=true;return}
  const near=pickZip(models[i],activeRig,cam,e)
  const track=near&&pickZip(models[i],activeRig,cam,e,intersect(point(e.clientX,e.clientY),true))
  zipHint(track,e);canvas.style.cursor=track?'pointer':''
  return
 }
 if(drag.pointer!==e.pointerId)return
 const x=e.clientX-drag.x,y=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.dist+=Math.hypot(x,y)
 if(drag.zip){drag.zip(e);zipHint(drag.track,e);dirty=true;return}
 if(drag.cord){
  const slider=$('#cinch')
  slider.value=Math.round(100*(drag.tension+(e.clientY-drag.start)*(cam.top-cam.bottom)/innerHeight*1000/travelMM))
  slider.oninput();dirty=true;return
 }
 if(e.shiftKey||e.buttons===2||(!drag.hit&&state.z>2)){state.x-=2*frameHeight(state.z)*x/innerHeight;state.y+=2*frameHeight(state.z)*y/innerHeight}
 else{
 let m=models[i],p=drag.hit?.clone().applyMatrix4(m.matrixWorld.clone().invert())
 state.a+=x*.005;state.b=clamp(state.b+y*.005,-1.44,1.44)
 if(p&&state.z>2){
  p.applyEuler(new T.Euler(state.b,state.a,0))
  state.x+=p.x-drag.hit.x;state.y+=p.y-drag.hit.y;drag.hit=p;focus=3-p.z
 }
 }
 dest={...state};dirty=true;update()
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 if(!drag||drag.pointer!==e.pointerId)return
 if(drag.dist<4&&drag.hit){focus=3-drag.hit.z;dirty=true}
 hint.hidden=true;canvas.style.cursor='';delete canvas.dataset.zip;drag=null
}
function decode(s){return Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
const shared=decode(files[0])
Promise.all(files.slice(1).map(s=>{
 const prefix=decode(s),bytes=new Uint8Array(prefix.length+shared.length)
 bytes.set(prefix);bytes.set(shared,prefix.length)
 return loader.parseAsync(bytes.buffer,'')
})).then(arr=>{
 arr.forEach(({scene:m},j)=>{scene.add(m);models.push(m);m.traverse(o=>{if(o.isMesh){shapeSleeve(o);cloth(o);surface(o)
 o.geometry.computeBoundingBox()
 let c=o.geometry.boundingBox.getCenter(V())
 let part=o.name.toLowerCase(),side=/^(l_|left_)/.test(part)?-1:1
 let shift=c.clone().multiply(V(.22,.17,.42))
 if(/sleeve|gusset|cuff|forearm|armhole|outer|rear_/.test(part))shift.x+=side*.083
 if(/hood|peak|crown|drawcord|face_binding|brim/.test(part))shift.y+=.061
 if(/^(main|l_pocket|r_pocket|r_bicep)/.test(part)&&!part.includes("bag"))shift=V(part.startsWith("main")?0:side*.025,part.includes('bicep')?.034:0,part.includes('bicep')?.092:.168)
 if(/yoke/.test(part))shift.y+=.037
 if(/lining|inside|neck_printing|pocket_bag|storm_guard|internal/.test(part))shift.z-=.044
 if(/hood|drawcord|face_binding/.test(part))
  shift=V(/cheek|face_binding|drawcord|lock|elastic/.test(part)?side*.083:0,part.includes('rear')?.116:.075,part.includes('rear')?-.09:.045)
 if(/lock|elastic/.test(part))shift=V(side*.021,.064,.048)
 if(/crown|peak|brim/.test(part))shift=V(0,.16,/peak|brim/.test(part)?.106:0)
 if(/(hood|crown)_lining/.test(part))shift=V(-.413,.098,-.09)
 o.userData.offset=shift
 }})
 neckLabel(m,surface)
 const b=document.createElement('button');b.title=names[j];b.setAttribute('aria-label',names[j]);b.style.background=['#eda727','#222125','#1a87b6','#2e3c36','#c7c9c6'][j]
 b.onclick=()=>{stop();select(j)};$('nav').append(b)})
 initWeather(models[0]);addRain(scene);select(0);draw();window.ready=true
 if(!film)requestAnimationFrame(loop)
 else {
 document.body.className='film'
 window.detail=(id,z,angle=0)=>{
  prepareDetail(id);delta=1/24;ap=2;draw()
  state=inspection(id,z,angle);draw()
  return canvas.toDataURL('image/jpeg',.97).split(',')[1]
 }
 window.testRig={isolate(v){inside=v},fit,weather,models,draw,uncull(){updateCuffs(models[i],14,surface)},setPose(p){state=p},render(){draw();return canvas.toDataURL('image/jpeg',.97).split(',')[1]}}
 window.study=t=>{
  delta=1/24;ap=2
  feature(t,fit,weather,inspection)
  draw(()=>feature(t,fit,weather,inspection))
  return canvas.toDataURL('image/jpeg',.96).split(',')[1]
 }
 window.inspectShot=(j,a,t,b=0,z=1)=>{select(j);dry();weather.rain=weather.wind=0;state={x:0,y:0,z,a,b};draw();return canvas.toDataURL('image/jpeg',.97).split(',')[1]}
 window.capture=(t,j=0)=>{select(j);delta=1/30;
 weather.wind=.58+.32*ease((t-1)/2);weather.from=270-177*ease((t-5)/4)
 weather.rain=.88*ease((t-2)/1.3)*(1-ease((t-10)/2));weather.azimuth=310+99*ease((t-5)/3)
 spread=ease((t-12)/1.25)-ease((t-15)/1.2)
 if(t<12){
 let q=ease((t-4.25)/2.25)-ease((t-9.5)/2.5)
 state={a:-.18+.49*ease(t/9),b:.05,y:.1*q,x:.022*q,z:1+1.38*q}
 }else if(t<16.5){state={a:.31-.77*ease((t-12)/4.5),b:.05*(1-ease((t-12)/4.5)),x:0,y:0,z:1}}else tour((t-16.5)*1.62)
 draw();return canvas.toDataURL('image/jpeg',.96).split(',')[1]}
 }
})
