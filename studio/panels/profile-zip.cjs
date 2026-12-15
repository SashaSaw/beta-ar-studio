const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 for(const file of process.argv.slice(2)){
 const p=await browser.newPage({viewport:{width:960,height:720}}),errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await p.goto('file://'+path.resolve(file)+'#film');await p.waitForFunction(()=>window.ready)
 const tag=file.includes('Glide')?'prior':'after'
 for(const [key,q,a,y,z,wet] of [['chest',0,-1.51,.115,15,1],['reverse',0,1.54,.105,21],['open',.48,-1.55,.11,16],['collar',.86,1.49,.198,16],['hem',1,-1.5,-.335,14],['neck',0,-1.53,.18,24],['slider',.32,-1.49,.04,22],['wide',0,-1.57,.11,6]]){
 const jpg=await p.evaluate(([q,a,y,z,wet])=>{
 const {models,fit,weather,draw,setPose,render}=testRig
 Object.assign(weather,{wind:wet?.73:0,rain:wet?.9:0,azimuth:15,tilt:63})
 fit.Main=q;fit.R_lift=fit.L_lift=y<-.3?1:0;setPose({x:0,y,z,a,b:0});draw()
 const pos=models[0].getObjectByName('Main_tape').geometry.attributes.position
 let d=1,x=0
 for(let i=3;i<pos.count*7/8;i+=7)if(Math.abs(pos.getY(i)-y)<d){
  d=Math.abs(pos.getY(i)-y);x=pos.getX(i)*Math.cos(a)+pos.getZ(i)*Math.sin(a)
 }
 setPose({x:x*.93,y,z,a,b:0})
 if(wet)for(let j=0;j<42;j++)draw()
 return render()
 },[q,a,y,z,wet])
 fs.writeFileSync('atelier/'+tag+key+'.jpg',Buffer.from(jpg,'base64'))
 }
 await p.close();if(errors.length)throw Error(errors[0])
 }
 }finally{await browser.close()}
})()
