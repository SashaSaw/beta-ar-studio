const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1200,height:900}}),errors=[]
 p.on('pageerror',e=>errors.push(String(e)));p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(-900))})
 await p.goto('file://'+process.cwd()+'/Beta-Field.html#film');await p.waitForFunction(()=>window.ready,null,{timeout:60000})
 fs.mkdirSync('frames',{recursive:true})
 for(let i=0;i<480;i+=Number(process.env.STRIDE||1)){
 if(i%48===0)console.log(i,'of 480')
 let data=await p.evaluate(t=>window.study(t),i/24)
 if(errors.length)throw Error(errors[0])
 fs.writeFileSync('frames/'+i+'.jpg',Buffer.from(data,'base64'))
 }
 for(let a of [0,1.57])fs.writeFileSync('profile'+a+'.jpg',Buffer.from(await p.evaluate(a=>window.inspectShot(0,a,0),a),'base64'))
 }finally{await b.close()}
})()
