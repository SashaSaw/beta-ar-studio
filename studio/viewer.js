import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
const R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
document.body.prepend(R.domElement)
const cam=new T.PerspectiveCamera(31,1,.01,50),scene=new T.Scene(),models=[],loader=new GLTFLoader()
const resize=()=>{R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
onresize=resize;resize()
function light(x,y,z,p,color){let l=new T.DirectionalLight(color,p);l.position.set(x,y,z);scene.add(l);return l}
scene.add(new T.HemisphereLight(0xffffff,0xd3d8e4,1.54))
let key=light(-3,4,4,2.1,0xfff6e9)
light(2,1,-2,3.2,0xdde9ff);light(-2,0,-3,2,0xffffff)
cam.position.z=1.86
let index=0,start=0,old=0,turn=0,tilt=0,zoom=1,drag,playing=true,last=0
const names=['Nucleus / Larch','Black','Cloud / Void','Dark Jade / Mongoose','Dk Stratus / Stratus']
function label(i){document.querySelector('h2').textContent=names[i];document.querySelectorAll('nav button').forEach((b,j)=>b.classList.toggle('sel',i===j))}
function show(i,yaw,pitch=0,size=1,x=0,y=0){
 let a=models[i];a.visible=true;a.rotation.set(pitch,yaw,0);a.position.set(x,y,0);a.scale.setScalar(size*Math.min(1,cam.aspect*1.1))
}
R.localClippingEnabled=true
const planeA=new T.Plane(),planeB=new T.Plane()
function clip(i,p){
 models[i].traverse(o=>{if(o.isMesh)o.material.clippingPlanes=p?[p]:[]})
}
const ease=x=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,x)))
function render(t){
 models.forEach((m,i)=>{m.visible=false;clip(i,null)})
 const i=Math.floor(t/2.4)%5,u=t/2.4%1,j=(i+1)%5
 const q=ease((u-.64)/.36),a=-.53+u*1.06
 let z=1+.065*Math.sin(Math.PI*u),pitch=.065*Math.sin(t*Math.PI/1.2)
 const intro=1-ease(t/1.12)
 if(i===0||i===3){
  show(i,a+q*1.16-intro*.24,pitch,z+intro*1.52-.18*q,-1.48*q,-intro*.31)
  if(q>0)show(j,a-1.06-1.16*(1-q),pitch,z-.18*(1-q),1.48*(1-q))
 }else if(i===1){
  const yaw=a-1.06*q
  show(i,yaw,pitch,z+.22*Math.sin(q*Math.PI))
  if(q>0){
   show(j,yaw,pitch,z+.22*Math.sin(q*Math.PI))
   planeA.set(new T.Vector3(-.38,-.925,0).normalize(),.68*(1-2*q))
   planeB.copy(planeA).negate()
   clip(i,planeA);clip(j,planeB)
  }
 }else if(i===2){
  show(q<.5?i:j,a+(Math.PI*2-1.06)*q,pitch,z-.17*Math.sin(q*Math.PI))
 }else{
  const f=ease((u-.49)/.51)
  show(i,a+f*.37,pitch,z+f*2.6,0,-.49*f)
 }
 key.position.x=-3+2*Math.sin(t*Math.PI/1.2)
 label(q>.5&&i!==4?j:i)
 R.render(scene,cam)
}
window.pose=(i,a,b=0,z=1)=>{models.forEach((m,k)=>{m.visible=false;clip(k,null)});show(i,a,b,z);R.render(scene,cam)}
window.shot=render
function loop(t){
 if(playing){last=Math.max(0,t-start)/1000%12;render(last)}
 else window.pose(index,turn,tilt,zoom)
 requestAnimationFrame(loop)
}
const play=document.querySelector('#play')
function stop(){
 if(playing){index=Math.floor(last/2.4+.14)%5;turn=-.56+.93*(last/2.4%1);tilt=0;zoom=1}
 playing=false;play.textContent='▶   Play sequence';label(index)
}
play.onclick=()=>{if(playing)stop();else{start=performance.now()-index*2400;playing=true;play.textContent='Ⅱ   Pause'}}
R.domElement.onpointerdown=e=>{stop();drag=e;R.domElement.setPointerCapture(e.pointerId)}
R.domElement.onpointermove=e=>{if(drag){turn+=(e.clientX-drag.clientX)*.009;tilt=Math.max(-1,Math.min(1,tilt+(e.clientY-drag.clientY)*.006));drag=e}}
R.domElement.onpointerup=R.domElement.onpointercancel=()=>drag=null
R.domElement.onwheel=e=>{stop();zoom=Math.min(3,Math.max(.6,zoom*Math.exp(-e.deltaY*.002)))}
Promise.all(files.map(s=>loader.parseAsync(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,''))).then(arr=>{
 arr.forEach(({scene:m},i)=>{scene.add(m);models.push(m)
 const b=document.createElement('button');b.title=names[i];b.setAttribute('aria-label',names[i]);b.style.background=['#eda727','#222125','#c2c3ca','#32534c','#777e97'][i]
 b.onclick=()=>{stop();index=i;label(i)}
 document.querySelector('nav').append(b)})
 window.ready=true;start=performance.now()
 if(!location.hash)requestAnimationFrame(loop)
 else {
 document.body.className='film'
 const bg=document.createElement('canvas');bg.width=innerWidth;bg.height=innerHeight
 const ctx=bg.getContext('2d')
 let g=ctx.createRadialGradient(innerWidth*.48,innerHeight*.4,0,innerWidth*.5,innerHeight*.45,innerWidth*.58)
 g.addColorStop(0,'#404244');g.addColorStop(1,'#060709')
 window.capture=t=>{render(t);ctx.fillStyle=g;ctx.fillRect(0,0,bg.width,bg.height);ctx.drawImage(R.domElement,0,0);return bg.toDataURL('image/jpeg',.95).split(',')[1]}
 }
})
