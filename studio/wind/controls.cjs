const {chromium}=require('playwright-core')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1100,height:720}})
 p.on('pageerror',e=>console.log(e));p.on('console',e=>console.log(e.text().slice(0,500)))
 await p.goto('file://'+process.cwd()+'/Beta-Wind.html');await p.waitForFunction(()=>window.ready)
 await p.screenshot({path:'hero.jpg'})
 for(let k=0;k<3;k++){await p.click("#wind");console.log(await p.textContent("#wind"))}
 await p.click('#thread')
 await p.waitForFunction(()=>document.querySelector('#meter').textContent==='610.0×')
 await p.screenshot({path:'thread.jpg'})
 for(const sw of await p.locator('nav button').all()){await sw.click();console.log(await p.textContent('#name'))}
 await p.click('#lens');await p.click('#lens');await p.screenshot({path:'blue.jpg'})
 await p.mouse.click(540,320);await p.mouse.wheel(0,-80);await p.waitForTimeout(400);console.log(await p.textContent('#meter'))
 await p.click('#full');await p.waitForFunction(()=>document.querySelector('#meter').textContent==='1.0×')
 await p.click('#auto');await p.waitForTimeout(500);console.log(await p.textContent('#auto'))
 }finally{await b.close()}
})()
