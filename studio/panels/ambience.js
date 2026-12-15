// Four asynchronous stereo loops. Synthesis is done once, outside the draw loop.
export const rate=32000
export function soundscape(){
 let seed=7913
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 return [11,13,7,17].map((duration,layer)=>{
  const length=duration*rate,fade=rate/4
  return [0,1].map(channel=>{
   const out=new Float32Array(length+fade)
   let lo=0,mid=0,hi=0,eddy=0,wander=0
   for(let i=0;i<out.length;i++){
    const t=i/rate,v=2*random()-1
    eddy+=.00025*(v-eddy);wander+=.00009*(eddy-wander)
    const gust=.68+.18*Math.sin(t*1.57)+.12*Math.sin(t*3.65+channel*.6)+.17*Math.tanh(87*wander)
    lo+=.011*(v-lo);mid+=(.042+.034*gust)*(v-mid);hi+=.49*(v-hi)
    out[i]=layer===0?(mid-lo)*gust:layer===1?(hi-mid)*gust*gust*.28:
      layer===2?(hi-mid)*.15+(v-hi)*.036:0
   }
   // Random short attacks with a damped membrane resonance and diffuse tail.
   if(layer===3)for(let i=0;i<out.length-1200;i+=1+Math.floor(-Math.log(1-random())*rate/158)){
    const amp=.024+.41*random()**5,freq=(370+random()**2*3400)*Math.PI*2/rate
    const decay=.986+.010*random()
    let env=amp,p=0
    for(let j=0;j<1050;j++){
     p+=.66*(random()*2-1-p)
     out[i+j]+=env*(p+.41*Math.sin(freq*j*(1+.00032*j)))*Math.min(1,j/6)
     env*=decay
    }
   }
   for(let i=0;i<fade;i++){
    const a=i*Math.PI/(2*fade)
    out[i]=out[i]*Math.sin(a)+out[length+i]*Math.cos(a)
   }
   return out.subarray(0,length)
  })
 })
}
export function mix(w){
 const sin=a=>Math.sin(a*Math.PI/180)
 const levels=[.86*w.wind,.63*w.wind**2,1.12*w.rain**.85,.85*Math.sqrt(w.rain)]
 return levels.map((v,k)=>{
  const pan=k<2?.5*sin(w.from):.43*sin(w.azimuth)*sin(w.tilt)
  return [v*Math.sqrt(1-pan),v*Math.sqrt(1+pan)]
 })
}
export function audioControls(weather){
 const button=document.querySelector('#sound'),volume=document.querySelector('#volumeAudio')
 let ctx,bus,tracks,active=false,muted=false
 function update(){
  const audible=active&&ctx?.state==='running'&&+volume.value>0
  button.setAttribute('aria-pressed',String(!!audible))
  button.textContent=audible?'Mute sound':'Enable sound'
  if(!tracks)return
  const levels=mix(weather),time=ctx.currentTime
  bus.gain.setTargetAtTime(active&&!document.hidden?volume.value*.024:0,time,.045)
  tracks.forEach((pair,i)=>pair.forEach((g,ch)=>g.gain.setTargetAtTime(levels[i][ch],time,.19)))
 }
 function play(){
  if(muted||active&&ctx?.state==='running')return
  active=true
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)()
   ctx.onstatechange=update
   bus=ctx.createGain();bus.gain.value=0
   const limiter=ctx.createDynamicsCompressor()
   limiter.threshold.value=-9;limiter.ratio.value=6
   bus.connect(limiter).connect(ctx.destination)
   const stereo=ctx.createChannelMerger(2);stereo.connect(bus)
   tracks=soundscape().map(pair=>pair.map((samples,ch)=>{
    const source=ctx.createBufferSource(),gain=ctx.createGain()
    source.buffer=ctx.createBuffer(1,samples.length,rate)
    source.buffer.copyToChannel(samples,0)
    source.loop=true;gain.gain.value=0
    source.connect(gain);gain.connect(stereo,0,ch);source.start()
    return gain
   }))
  }
  ctx.resume().then(update,()=>{active=false;update()})
  update()
 }
 button.onclick=()=>{
  if(active&&ctx?.state==='running'&&+volume.value){
   muted=true;active=false;update()
  }else{
   muted=false
   if(!+volume.value){volume.value=75;document.querySelector('#soundLevel').value='75%'}
   play();update()
  }
 }
 volume.oninput=()=>{
  document.querySelector('#soundLevel').value=volume.value+'%'
  if(+volume.value){muted=false;play()}
  update()
 }
 // Resume only from a trusted gesture. An explicit mute always wins.
 document.addEventListener('click',e=>{
  if(e.isTrusted&&e.target.closest('#storm,#auto,#view-rain,canvas'))play()
 })
 document.querySelector('canvas').addEventListener('pointerup',e=>{if(e.isTrusted)play()})
 for(const slider of document.querySelectorAll('#drawer input[id^=s]')){
  slider.addEventListener('input',e=>{if(e.isTrusted)play()})
 }
 document.addEventListener('visibilitychange',update)
 return update
}
