const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 for(const file of process.argv.slice(2)){
 const p=await b.newPage({viewport:{width:960,height:720}}),errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.on('console',e=>{if(e.type()==='error'){console.error(e.text().slice(-450));errors.push(e.text())}})
 await p.goto('file://'+path.resolve(file)+'#film');await p.waitForFunction(()=>window.ready,null,{timeout:60000})
 const prior=file.includes('Squall')
 for(const key of ['front','side','windL','windR','wet','panels','thread','under','arms','shower',...(prior?[]:['hood','vent','raised','draw','cord','open'])]){
 const jpg=await p.evaluate(key=>{
 const {fit,weather,setPose,render,draw}=testRig
 if(key==='panels')return capture(14)
 if(key==='thread'){capture(0);return detail('seam',610)}
 if(key==='hood')return detail('hood',3.3)
 if(key==='vent')return detail('vent')
 if(key==='draw'){fit.cinch=1;return detail('hood')}
 if(key==='cord')return detail('cord')
 if(key==='open')Object.assign(fit,{L_lift:.75,Main:.88,L_pocket:.84,R_pocket:.75,L_vent:.89})
 if(key==='front'||key==='side')return inspectShot(0,key==='front'?0:1.57,0)
 if(key==='arms'){Object.assign(fit,{L_lift:1,R_lift:1});setPose({x:0,y:0,z:1,a:0,b:0});return render()}
 if(key==='shower'){Object.assign(fit,{L_lift:0,R_lift:0});Object.assign(weather,{wind:.32,rain:1,tilt:56,azimuth:305});setPose({x:.05,y:.125,z:3,a:-.2,b:.1});for(let n=0;n<55;n++)draw();return render()}
 if(key==='under'){Object.assign(fit,{R_vent:0});setPose({x:.193,y:-.07,a:0,b:0,z:10});return render()}
 Object.assign(weather,{wind:key.startsWith('wind')?.85:0,from:key==='windL'?90:270,rain:key==='wet'?.88:0,tilt:35,azimuth:45})
 setPose({x:0,y:0,a:0,b:0,z:1})
 for(let n=0;n<(weather.rain||weather.wind?30:1);n++)draw()
 return render()
 },key)
 fs.writeFileSync('atelier/'+(prior?'old':'new')+key+'.jpg',Buffer.from(jpg,'base64'))
 console.log(key)
 }
 if(errors.length)throw Error(errors[0]);await p.close()
 }
 }finally{await b.close()}
})()
