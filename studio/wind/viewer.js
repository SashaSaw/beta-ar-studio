import {flutter,clock,gust} from './wind'
let breeze=1
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {cloth} from './weave'
const $=s=>document.querySelector(s),film=location.hash==='#film',R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
document.body.prepend(R.domElement)
const canvas=R.domElement,cam=new T.OrthographicCamera(-1,1,1,-1,.1,6),scene=new T.Scene(),models=[],loader=new GLTFLoader(),ray=new T.Raycaster()
cam.position.z=3
scene.add(new T.HemisphereLight(0xfffcf4,0xe0d9d1,1.69))
function light(x,y,z,p,color){let l=new T.DirectionalLight(color,p);l.position.set(x,y,z);scene.add(l)}
light(-3,4,4,1.8,0xfff6e9);light(2,1,-2,2.0,0xdde9ff);light(-2,0,-3,1.45,0xffffff)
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
  col=mix(vec3(.57,.55,.51),vec3(.91,.89,.84),exp(-dot(p,p)*1.6));
  p.y+=.392;p.x-=.02;
  col*=1.-.29*exp(-p.x*p.x*22.-p.y*p.y*780.)*(1.-smoothstep(1.,1.7,mag));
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
const names=['Nucleus / Larch','Black','Cloud / Void','Dark Jade / Mongoose','Dk Stratus / Stratus']
const V=(...p)=>new T.Vector3(...p)
let i=0,dirty=true,anim=null,drag=null,focus=3,ap=0,aspect,span,state={x:0,y:0,z:1,a:-.035,b:.01},dest={...state}
function resize(){
 aspect=innerWidth/innerHeight;span=Math.max(1.08,.89/aspect)
 R.setPixelRatio(film?1:Math.min(2,devicePixelRatio,2250/innerWidth))
 R.setSize(innerWidth,innerHeight);R.getDrawingBufferSize(uni.res.value)
 target.setSize(uni.res.value.x,uni.res.value.y);dirty=true
}
onresize=resize;resize()
function select(j){i=j;models.forEach((m,k)=>m.visible=k===j);$('#name').textContent=names[j];document.querySelectorAll('nav button').forEach((b,k)=>b.classList.toggle('sel',k===j));dirty=true}
function point(x,y){return new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight)}
function intersect(p){
 ray.setFromCamera(p,cam)
 return ray.intersectObject(models[i],true)[0]?.point
}
function update(){
 const {x,y,z,a,b}=state,h=span/z*.5
 Object.assign(cam,{top:y+h,bottom:y-h,left:x-aspect*h,right:x+aspect*h})
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 models[i].rotation.set(b,a,0);models[i].updateMatrixWorld()
}
function draw(){
 gust.value=breeze*(1-ease((state.z-1)/3))

 update()
 uni.mag.value=state.z;uni.focal.value=focus;uni.iris.value=[1,.38,0][ap]
 R.setRenderTarget(target);R.clear();R.render(scene,cam);R.setRenderTarget(null);R.render(screen,flat)
 $('#meter').textContent=state.z.toFixed(1)+'×'
 ;['full','fabric','thread'].forEach((n,j)=>$('#'+n).classList.toggle('sel',j===(state.z<6?0:state.z<120?1:2)))
 dirty=false
}
const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)),ease=x=>.5-.5*Math.cos(Math.PI*clamp(x))
const spot=V(.061,.182,0)
function preset(z,a=-.26,b=.13,shift=0){
 if(z===1)return {x:0,y:0,z,a,b}
 ray.set(V(spot.x+shift,spot.y,1),V(0,0,-1))
 const mesh=models[i].getObjectByName('Shell')
 const inv=mesh.matrixWorld.clone().invert()
 ray.ray.applyMatrix4(mesh.matrixWorld)
 const p=ray.intersectObject(mesh)[0].point.applyMatrix4(inv).applyEuler(new T.Euler(b,a,0))
 focus=3-p.z;return {x:p.x,y:p.y,z,a,b}
}
function tour(t){
 clock.value=t;
 let v=ease((t-5.6)/4.8)-ease((t-13)/4.6),a=-.09-.21*ease(t/4)+.48*ease((t-4)/4)-.47*ease((t-8)/6)+.34*ease((t-14)/6)
 let z=Math.pow(465,v)
 let p=preset(z,a,.17*ease(t/5),.0013*ease((t-10)/3))
 let f=ease(v*2.8);p.x*=f;p.y*=f
 state=dest=p;dirty=true
}
let flight=null
function stop(){flight=null;anim=null;$('#auto').textContent='▷ Tour';dest={...state}}
function loop(t){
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
 if(anim===null)clock.value=t*.001
 if(dirty||(breeze&&state.z<4))draw()
 requestAnimationFrame(loop)
}
function go(z){
 stop()
 const to=preset(z,z===1?-.035:-.32,z===1?.01:.13)
 flight={from:{...state},to,at:performance.now(),ms:650+Math.abs(Math.log(z/state.z))*245}
}
$('#full').onclick=()=>go(1);$('#fabric').onclick=()=>go(36);$('#thread').onclick=()=>go(610)
$('#auto').onclick=()=>{if(anim!==null)stop();else{stop();anim=performance.now();$('#auto').textContent='Ⅱ Pause'}}
$('#lens').onclick=()=>{ap=(ap+1)%3;$('#lens').textContent=['ƒ / 2.8','ƒ / 8','All sharp'][ap];dirty=true}
$('#wind').onclick=()=>{breeze=breeze===1?1.65:breeze===0?1:0;$('#wind').textContent=['Wind off','Breeze','Gust'][breeze===1?1:breeze?2:0];dirty=true}
$('#save').onclick=()=>{draw();let el=document.createElement('a');el.href=canvas.toDataURL();el.download='Beta-AR-detail.png';el.click()}
canvas.onwheel=e=>{
 e.preventDefault();if(anim!==null||flight)stop()
 const p=point(e.clientX,e.clientY),z=clamp(dest.z*Math.exp(-e.deltaY*(e.ctrlKey?.013:.0028)),1,1100),k=.5*span*(1/dest.z-1/z)
 const hit=intersect(p);if(!hit&&z>dest.z)return;if(hit){focus=3-hit.z;dirty=true}
 dest.x+=p.x*k*aspect;dest.y+=p.y*k;dest.z=z
 if(z===1){dest.x=dest.y=0}
}
canvas.onpointerdown=e=>{stop();drag={x:e.clientX,y:e.clientY,hit:intersect(point(e.clientX,e.clientY)),dist:0};canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{
 if(!drag)return
 const x=e.clientX-drag.x,y=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.dist+=Math.hypot(x,y)
 if(e.shiftKey||e.buttons===2||(!drag.hit&&state.z>2)){state.x-=span*x/innerHeight/state.z;state.y+=span*y/innerHeight/state.z}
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
canvas.onpointerup=canvas.onpointercancel=e=>{if(drag?.dist<4&&drag.hit){focus=3-drag.hit.z;dirty=true}drag=null}
Promise.all(files.map(s=>loader.parseAsync(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,''))).then(arr=>{
 arr.forEach(({scene:m},j)=>{scene.add(m);models.push(m);m.traverse(o=>{if(o.isMesh){cloth(o);flutter(o)}})
 const b=document.createElement('button');b.title=names[j];b.setAttribute('aria-label',names[j]);b.style.background=['#eda727','#222125','#c2c3ca','#32534c','#777e97'][j]
 b.onclick=()=>{stop();select(j)};$('nav').append(b)})
 select(0);draw();window.ready=true
 if(!film)requestAnimationFrame(loop)
 else {
 document.body.className='film'
 window.inspectShot=(j,a,t,b=0,z=1)=>{select(j);clock.value=t;state={x:0,y:0,z,a,b};draw();return canvas.toDataURL('image/jpeg',.97).split(',')[1]}
 window.capture=(t,j=0)=>{select(j);tour(t);draw();return canvas.toDataURL('image/jpeg',.96).split(',')[1]}
 }
})
