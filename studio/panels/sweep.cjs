// Browser regression sweep of every macro anchor plus independent zipper travel.
const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:960,height:720}}),errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(String(e))})
 p.on('console',e=>{if(e.type()==='error'||/INVALID_|WebGL: context lost/.test(e.text())){console.error(e.text().slice(-700));errors.push(e.text())}})
 await p.goto('file://'+process.cwd()+'/Beta-Field.html#film');await p.waitForFunction(()=>window.ready,null,{timeout:60000})
 const save=(id,bytes)=>{if(errors.length)throw Error(errors[0]);fs.writeFileSync('sweep-'+id+'.jpg',Buffer.from(bytes,'base64'))}
 for(const [i,q] of [0,.06,.34,.68,.97,1,.38,0].entries()){
  save(i,await p.evaluate(([i,q])=>{
   const {fit,weather,setPose,render}=window.testRig
   Object.assign(fit,{Main:q,R_pocket:1-q,L_pocket:q,R_vent:q,L_vent:.5,Internal:q,cinch:q,volume:1-q})
   weather.wind=.84;weather.from=i%2?270:90
   setPose({x:0,y:.025,z:i===3?1.78:1.12,a:[0,-.6,.43,-.22,1.23,0,2.87,-1.48][i],b:.1})
   return render()
  },[i,q]))
 }
 await p.evaluate(()=>{Object.assign(window.testRig.fit,{Main:0,R_pocket:0,L_pocket:0,L_vent:0,volume:.67,cinch:.24})})
 for(const key of ['seam','slider','teeth','label','cord','pull','cuff','mark','pocket']){
  for(const z of [0,165,620,1100]){
   save(key+z,await p.evaluate(([id,z])=>window.detail(id,z),[key,z]))
  }
 }
 console.log('Zipper motion and macro renders completed')
 const stats=await p.evaluate(()=>{
  const {models}=window.testRig
  let rows=0,triangles=0,invalid=[]
  models[0].traverse(o=>{
   if(!o.isMesh||!o.visible)return
   const g=o.geometry
   if(g.isInstancedBufferGeometry)rows+=g.instanceCount
   triangles+=(g.index?.count||g.attributes.position.count)/3*(g.instanceCount||1)
   if(!g.attributes.position.array.every(Number.isFinite))invalid.push(o.name)
  })
  return {rows,triangles,invalid}
 })
 console.log(stats);if(stats.invalid.length)throw Error('nonfinite geometry')
 }finally{await b.close()}
})()
