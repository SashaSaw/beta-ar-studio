const fs=require('fs'),{chromium}=require('playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:920,height:1020}})
p.on('pageerror',e=>console.log(e));p.on('console',e=>console.log(e.text().slice(0,1200)))
await p.goto('file://'+process.cwd()+'/Beta-Field.html#film');await p.waitForFunction(()=>window.ready)
let shots=[[0,0,0],[0,-.4,.8],[0,.55,2],[0,1.4,1],[0,3.14,.8],[1,0,.4],[2,0,1],[3,-.18,2],[4,.1,.5],[0,0,1.45],[0,0,2.15]]
for(let [j,args] of shots.entries()){
let jpg=await p.evaluate(args=>inspectShot(...args),args)
fs.writeFileSync('shot'+j+'.jpg',Buffer.from(jpg,'base64'))
}
}finally{await b.close()}
})()
