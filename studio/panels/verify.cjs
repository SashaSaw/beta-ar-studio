const {chromium}=require('playwright-core')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:900}})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)));p.on('console',e=>{if(e.type()==='error'||/INVALID_|context lost/i.test(e.text()))errors.push(e.text().slice(0,350))})
 await p.goto('file://'+process.cwd()+'/Beta-Field.html');await p.waitForFunction(()=>window.ready,null,{timeout:60000})
 for(const key of ['seam','slider','label','cord','rain']){
  await p.click('#inspect');await p.click('#view-'+key)
  await p.waitForTimeout(1300);await p.screenshot({path:'ui-'+key+'.jpg'})
 }
 await p.click('#full');await p.waitForTimeout(1800);await p.click('#wind');await p.click('#dry')
 await p.click("#fit");await p.locator("#volume").fill("5");await p.locator("#cinch").fill("90");await p.waitForTimeout(250);await p.screenshot({path:"fit.jpg"});await p.locator("#volume").fill("67");await p.locator("#cinch").fill("24")
 for(const key of ['Main','L_pocket','R_pocket','L_vent','R_vent','Internal'])await p.locator('#'+key).fill('92')
 await p.waitForTimeout(350);await p.screenshot({path:'open.jpg'})
 for(const key of ['Main','L_pocket','R_pocket','L_vent','R_vent','Internal'])await p.locator('#'+key).fill('0')
 await p.click('#wind')
 const set=async(k,v)=>p.locator('#s'+k).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},v)
 await set('wind',85);await set('from',270)
 for(let a of [270,90]){
 await set('from',a);await p.waitForTimeout(1600);await p.screenshot({path:'wind'+a+'.jpg'})}
 await set('wind',0);await set('rain',0)
 for(let a of [308,52]){
 await p.click('#dry');await set('azimuth',a);await set('tilt',53);await set('rain',95);await p.waitForTimeout(2400);await p.screenshot({path:'rain'+a+'.jpg'})}
 await p.click("#fit");await p.locator("#cinch").fill("86");await p.locator("#volume").fill("26");await p.waitForTimeout(420);await p.screenshot({path:"wet-hood.jpg"});await p.locator("#volume").fill("67");await p.locator("#cinch").fill("24");await p.click("#wind")
 const water=await p.evaluate(()=>window.waterStats);console.log(water)
 if(!water?.count||!water.merges)throw Error('No runoff')
 await p.click('#dry');await p.click('#wind');await p.click('#pieces');await p.waitForTimeout(1300);await p.screenshot({path:'explode.jpg'})
 await p.click('#full');await p.waitForTimeout(950)
 for(const sw of await p.locator('nav button').all()){await sw.click();console.log(await p.textContent('#name'))}
 await p.click('#thread');await p.waitForFunction(()=>document.querySelector('#meter').textContent==='610.0×')
 await p.click('#lens');await p.click('#lens')
 await p.screenshot({path:'thread-test.jpg'})
 await p.click('#full'); await p.waitForTimeout(2400);await p.click('#auto');await p.waitForTimeout(300);console.log(await p.textContent('#auto'))
 if(errors.length)throw new Error(errors.slice(0,3).join())
 }finally{await b.close()}
})()
