const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1200,height:900}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(process.argv[2]||'file://'+process.cwd()+'/Beta-Field.html')
 await p.waitForFunction(()=>window.ready)
 async function pull(x,y,end){
  await p.mouse.move(x,y)
  await p.waitForTimeout(80)
  console.log('hint',await p.locator('#zipHint').innerText())
  await p.mouse.down()
  assert.equal(await p.locator('canvas').getAttribute('data-zip'),'Main')
  await p.mouse.move(x,end,{steps:12});await p.mouse.up()
  await p.waitForTimeout(320)
  return +await p.inputValue('#Main')
 }
 const opened=await pull(598,316,770)
 console.log('opened',opened)
 await p.screenshot({path:'atelier/drag-open.jpg'})
 assert.equal(opened,100)
 let found=false
 for(let y=640;y<=740;y+=5){
  await p.mouse.move(598,y)
  if(await p.locator('#zipHint').isVisible()){
   console.log('regrab',y)
   const closed=await pull(598,y,210)
   assert.equal(closed,0);found=true;break
  }
 }
 assert(found)
 await p.click('#inspect');await p.click('#view-inside');await p.waitForTimeout(1250)
 await p.screenshot({path:'atelier/drag-inside.jpg'})
 await p.click('#full')
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
