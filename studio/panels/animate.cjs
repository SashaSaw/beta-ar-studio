const fs=require('fs'),{chromium}=require('playwright-core')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:1080}})
 p.on('pageerror',e=>console.log(e));p.on('console',e=>console.log(e.text().slice(0,160)))
 await p.goto('file://'+process.cwd()+'/Beta-Field.html#film');await p.waitForFunction(()=>window.ready)
 fs.mkdirSync('frames',{recursive:true})
 for(let n=0;n<870;n++){
 const jpg=await p.evaluate(t=>capture(t),n/30)
 fs.writeFileSync('frames/'+n+'.jpg',Buffer.from(jpg,'base64'))
 if(n%60===0)console.log(n)
 }
 }finally{await b.close()}
})()
