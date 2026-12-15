const {chromium}=require('playwright-core')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:900}})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)));p.on('console',e=>{if(e.type()==='error'||/INVALID_|context lost/i.test(e.text()))errors.push(e.text().slice(0,350))})
 await p.addInitScript(()=>{
  const Base=AudioContext
  window.AudioContext=class extends Base {
   constructor(){super();window.audioContext=this}
   createDynamicsCompressor(){
    const n=super.createDynamicsCompressor()
    window.meterNode=this.createAnalyser()
    n.connect(window.meterNode)
    return n
   }
  }
 })
 await p.goto(process.argv[2]||'file://'+process.cwd()+'/Beta-Field.html');await p.waitForFunction(()=>window.ready,null,{timeout:60000})
 await p.click('#wind');await p.click('#sound')
 const rms=async()=>p.evaluate(()=>{
  const buf=new Float32Array(meterNode.fftSize)
  meterNode.getFloatTimeDomainData(buf)
  return Math.sqrt(buf.reduce((sum,x)=>sum+x*x,0)/buf.length)
 })
 await p.waitForTimeout(620);const wind=await rms()
 await p.click('#storm');await p.waitForTimeout(850);const storm=await rms()
 await p.click('#sound');await p.waitForTimeout(650);const muted=await rms()
 console.log({wind,storm,muted})
 if(wind<.001||storm<.001||muted>.0005)throw Error('Sound levels')
 await p.click('#dry');await p.click('#wind')
 for(const key of ['vent','hood','eyelet','seam','slider','label','cord','rain']){
  await p.click('#inspect');await p.click('#view-'+key)
  await p.waitForTimeout(1350);await p.screenshot({path:'ui-'+key+'.jpg'})
  if(key==='vent'){
   if(await p.inputValue('#R_lift')!=='95'||await p.inputValue('#R_vent')!=='76')throw Error('Underarm preset')
   for(const k of ['R_lift','R_vent'])await p.locator('#'+k).evaluate(el=>{el.value=0;el.oninput()})
  }
  if(key==='cord'){
   await p.mouse.move(640,450);await p.mouse.down();await p.mouse.move(640,665,{steps:8});await p.mouse.up()
   const value=Number(await p.inputValue('#cinch'))
   console.log('Barrel drag',value)
   if(value<20)throw Error('Barrel drag failed')
  }
 }
 await p.click('#full');await p.waitForTimeout(1800);await p.click('#wind');await p.click('#dry')
 await p.click("#fit");await p.locator("#volume").fill("5");await p.locator("#cinch").fill("90");await p.waitForTimeout(250);await p.screenshot({path:"fit.jpg"});await p.locator("#volume").fill("100");await p.locator("#cinch").fill("8")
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
 await p.click("#fit");await p.locator("#cinch").fill("86");await p.locator("#volume").fill("26");await p.waitForTimeout(420);await p.screenshot({path:"wet-hood.jpg"});await p.locator("#volume").fill("100");await p.locator("#cinch").fill("8");await p.click("#wind")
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
