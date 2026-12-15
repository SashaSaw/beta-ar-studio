// Reuse the precise weather timeline in the film.
const fs=require('fs')
const moduleText=require('esbuild').buildSync({stdin:{contents:"export * from './ambience';export * from './feature-film'",resolveDir:process.cwd()},platform:'node',bundle:true,write:false}).outputFiles[0].text
const lib={}
new Function('module',moduleText)(lib)
const {feature,mix,rate,soundscape}=lib.exports,layers=soundscape(),w={}
const pcm=Buffer.alloc(rate*20*4)
let gains=layers.map(()=>[0,0]),target=gains
for(let i=0;i<rate*20;i++){
 const t=i/rate
 if(i%320===0){feature(t,{},w,()=>{});target=mix(w)}
 for(let ch=0;ch<2;ch++){
  let x=0
  layers.forEach((p,k)=>{
   gains[k][ch]+=(target[k][ch]-gains[k][ch])/(rate*.14)
   x+=p[ch][i%p[ch].length]*gains[k][ch]
  })
  pcm.writeInt16LE(Math.round(31200*Math.tanh(x*1.55)*Math.min(1,t*3,(20-t)*2)),4*i+2*ch)
 }
}
fs.mkdirSync('frames',{recursive:true});fs.writeFileSync('frames/weather.pcm',pcm)
