const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1200,height:900}}),errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 await p.goto((process.argv[2]||'file://'+process.cwd()+'/Beta-Field.html')+'#film')
 await p.waitForFunction(()=>window.ready)
 for(const name of ['Main','L_pocket','R_pocket','L_vent','R_vent','Internal','R_bicep']){
  const [x,y,track]=await p.evaluate(name=>{
   const {models,draw,weather,fit,setPose}=testRig,model=models[0]
   const vent=name.endsWith('vent'),inside=name==='Internal'
   const a=vent?(name[0]==='R'?-.38:.38):inside?Math.PI:0,b=vent?-.95:0
   Object.assign(weather,{rain:0,wind:0})
   Object.assign(fit,{Main:0,L_lift:+vent,R_lift:+vent,[name]:0})
   testRig.isolate(inside);setPose({x:0,y:0,z:1,a,b});draw()
   const center=s=>{
    const p=model.getObjectByName(name+s).geometry.attributes.position
    const v=model.position.clone().set(0,0,0)
    for(let j=0;j<p.count;j++)v.add(model.position.clone().fromBufferAttribute(p,j))
    v.divideScalar(p.count).applyMatrix4(model.matrixWorld)
    return [600+v.x*900/1.18,450-v.y*900/1.18]
   }
   const start=center('_slider'),grip=center('_pull_ring_grip'),track=[]
   for(let j=1;j<=12;j++){
    fit[name]=j/12;draw()
    track.push(center('_slider').map((v,k)=>v-start[k]))
   }
   fit[name]=0;draw()
   return [...(vent||inside?start:grip),track]
  },name)
  await p.mouse.move(x,y);await p.mouse.down()
  const key=await p.locator('canvas').getAttribute('data-zip')
  const move=async([dx,dy])=>{await p.mouse.move(x+dx,y+dy);await p.evaluate(()=>testRig.draw())}
  for(const pt of track)await move(pt)
  await move(track.at(-1).map(v=>v*1.1))
  const open=Number(await p.inputValue('#'+name))
  for(const pt of track.slice().reverse())await move(pt)
  await move([0,0]);await p.mouse.up()
  const shut=Number(await p.inputValue('#'+name))
  console.log(name,key,open,shut)
  if(key!==name||open<96||shut>4)errors.push(name)
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
