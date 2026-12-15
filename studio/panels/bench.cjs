const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 for(const file of process.argv.slice(2)){
 const p=await b.newPage({viewport:{width:960,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error'||/INVALID_|context lost/i.test(e.text()))errors.push(e.text().slice(-400))})
 const t=Date.now()
 await p.goto('file://'+path.resolve(file)+'#film');await p.waitForFunction(()=>window.ready,null,{timeout:60000})
 console.log(file,'ready ms',Date.now()-t)
 for(const [id,z,rain] of [['full',1,0],['wet',1,.88],['rain',16,.88],['thread',610,0]]){
 const metrics=await p.evaluate(async([id,z,rain])=>{
 const {weather,draw,setPose,fit}=window.testRig
 if(z>1)window.detail(id==='thread'?'seam':'rain',z)
 else setPose({x:0,y:0,a:0,b:.04,z})
 Object.assign(weather,{rain,tilt:58,azimuth:28,wind:.55})
 const gl=document.querySelector('canvas').getContext('webgl2'),pixel=new Uint8Array(4)
 function frame(){draw();gl.readPixels(480,360,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)}
 for(let i=0;i<(rain?23:5);i++)frame()
 const times=[]
 for(let i=0;i<24;i++){let start=performance.now();frame();times.push(performance.now()-start)}
 times.sort((a,b)=>a-b)
 return [times[12].toFixed(1),times[22].toFixed(1),window.waterStats?.count||0]
 },[id,z,rain])
 console.log(id,metrics)
 }
 if(errors.length)throw Error(errors[0])
 await p.close()
 }
 }finally{await b.close()}
})()
