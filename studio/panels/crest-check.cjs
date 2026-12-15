// Capture matched views from the previous release and the current build.
// Usage: node crest-check.cjs /path/to/Beta-Bond.html /path/to/Beta-Field.html
const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path')
const views=['front','side','windL','windR','arms','under','hood','open','panels','thread','mark','pocket','wet','shower']
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 for(const file of process.argv.slice(2)){
  const tag=file.toLowerCase().includes('bond')||file.includes('v0.17')?'old':'new'
  const p=await b.newPage({viewport:{width:960,height:720}}),errors=[]
  p.on('pageerror',e=>{console.error(e);errors.push(String(e))})
  p.on('console',e=>{if(e.type()==='error'){console.error(e.text().slice(-450));errors.push(e.text())}})
  await p.goto('file://'+path.resolve(file)+'#film');await p.waitForFunction(()=>window.ready,null,{timeout:120000})
  for(const key of views){
   const jpg=await p.evaluate(key=>{
    const {fit,weather,setPose,render,draw}=window.testRig
    const reset=()=>{Object.assign(fit,{Main:0,L_lift:0,R_lift:0,L_pocket:0,R_pocket:0,L_vent:0,R_vent:0,Internal:0,L_bicep:0,R_bicep:0,volume:1,cinch:.08})}
    reset()
    if(key==='panels')return capture(14)
    if(key==='thread'){capture(0);return detail('seam',610)}
    if(key==='hood')return detail('hood',3.3)
    if(key==='mark')return detail('mark',10)
    if(key==='pocket')return detail('pocket',30)
    if(key==='under'){Object.assign(fit,{R_lift:95,R_vent:76});return detail('vent')}
    if(key==='open')Object.assign(fit,{L_lift:.75,Main:.88,L_pocket:.84,R_pocket:.75,L_vent:.89})
    if(key==='front'||key==='side')return inspectShot(0,key==='front'?0:1.57,0)
    if(key==='arms'){Object.assign(fit,{L_lift:1,R_lift:1});setPose({x:0,y:0,z:1,a:0,b:0});draw();return render()}
    if(key==='shower'){Object.assign(weather,{wind:.32,rain:1,tilt:56,azimuth:305});setPose({x:.05,y:.125,z:3,a:-.2,b:.1});for(let n=0;n<55;n++)draw();return render()}
    if(key==='wet'){Object.assign(weather,{wind:0,rain:.88,tilt:35,azimuth:45});setPose({x:0,y:0,a:0,b:0,z:1});for(let n=0;n<30;n++)draw();return render()}
    Object.assign(weather,{wind:.85,from:key==='windL'?90:270,rain:0})
    setPose({x:0,y:0,a:0,b:0,z:1});for(let n=0;n<30;n++)draw();return render()
   },key)
   fs.writeFileSync('atelier/'+tag+key+'.jpg',Buffer.from(jpg,'base64'))
   console.log(tag,key)
  }
  if(tag==='new'){
   for(const [id,z,a] of [['bicep',26,-1.05],['hem',11,-.55]]){
    const jpg=await p.evaluate(([id,z,a])=>window.detail(id,z,a),[id,z,a])
    fs.writeFileSync('atelier/new'+id+'.jpg',Buffer.from(jpg,'base64'));console.log(tag,id)
   }
  }
  await p.close();if(errors.length)throw Error(errors[0])
 }
 }finally{await b.close()}
})()
