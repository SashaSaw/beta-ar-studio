const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:960,height:720}}),errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(String(e))})
 p.on('console',e=>{if(e.type()==='error'){console.error(e.text().slice(-1100));errors.push(e.text())}})
 await p.goto('file://'+process.cwd()+'/Beta-Field.html#film');await p.waitForFunction(()=>window.ready,null,{timeout:60000})
 const list=process.argv.length>2?process.argv.slice(2):['slider','teeth','pull','cord','label','seam','pocket','cuff','mark','rain']
 for(const key of list){
  const [id,z,angle]=key.split('_')
  const data=await p.evaluate(([id,z,angle])=>{
   if(id==='rain'){
    window.detail('rain')
    for(let i=0;i<26;i++)window.testRig.draw()
   }
   return window.detail(id,Number(z),Number(angle)||0)
  },[id,z,angle])
  if(errors.length)throw Error(errors[0])
  fs.writeFileSync('detail-'+key+'.jpg',Buffer.from(data,'base64'))
  console.log(key)
 }
 }finally{await b.close()}
})()
