// Capture the assembled dry inspection pose, before any wind displacement.
const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:960,height:720}})
 p.on('pageerror',e=>console.error(e))
 await p.goto('file://'+process.cwd()+'/Beta-Field.html#film')
 await p.waitForFunction(()=>window.ready,null,{timeout:60000})
 const manifest=await p.evaluate(()=>{
  const {models,setPose,draw,weather}=window.testRig
  weather.wind=0;setPose({a:0,b:0,x:0,y:.1,z:14});draw();window.testRig.uncull()
  const buffers=[],parts=[],images=new Map()
  function blob(array){
   const n=buffers.length
   buffers.push(new Uint8Array(array.buffer,array.byteOffset,array.byteLength));return n
  }
  function tex(map){
   if(!map?.image||map.image.data)return null
   if(!images.has(map.image)){
    const canvas=document.createElement('canvas')
    canvas.width=map.image.width;canvas.height=map.image.height
    const c=canvas.getContext('2d');c.drawImage(map.image,0,0)
    images.set(map.image,blob(Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]),c=>c.charCodeAt(0))))
   }
   return images.get(map.image)
  }
  models[0].traverseVisible(o=>{
   if(!o.isMesh||!o.material.visible)return
   const g=o.geometry,a=g.attributes,m=o.material
   if(a.hemDistance&&['face','yoke'].includes(m.name))return
   const part={name:o.name,color:m.color.toArray(),rough:m.roughness,metal:m.metalness}
   if(a.stA){
    part.count=g.instanceCount
    part.thread=['stA','stB','stC','stN'].map(k=>blob(a[k].array.subarray(0,3*part.count)))
    part.color=o.parent.name==='Woven_label'?[.12,.13,.14]:['lining','inside'].includes(o.parent.material.name)?[.068,.059,.05]:[.68,.28,.03]
   }else{
    if(o.isInstancedMesh)part.instances=blob(o.instanceMatrix.array.subarray(0,16*o.count))
    else if(g.isInstancedBufferGeometry)return
    part.pos=blob(a.position.array)
    if(g.index)part.idx=blob(new Uint32Array(g.index.array))
    if(a.uv&&m.map){
     part.texture=tex(m.map);part.uv=blob(a.uv.array);part.flip=m.map.flipY
    }
   }
   parts.push(part)
  })
  window.arrays=buffers
  return {parts,sizes:buffers.map(a=>a.length)}
 })
 fs.mkdirSync('atelier/details',{recursive:true})
 fs.writeFileSync('atelier/details/manifest.json',JSON.stringify(manifest))
 for(let first=0;first<manifest.sizes.length;){
  let end=first,len=0
  while(end<manifest.sizes.length&&len<2e6)len+=manifest.sizes[end++]
  const entries=await p.evaluate(([first,end])=>window.arrays.slice(first,end).map(a=>{
   let r='';for(let i=0;i<a.length;i+=16384)r+=String.fromCharCode(...a.subarray(i,i+16384))
   return btoa(r)
  }),[first,end])
  entries.forEach((s,i)=>fs.writeFileSync('atelier/details/'+(first+i)+'.bin',Buffer.from(s,'base64')))
  first=end
 }
 console.log(manifest.parts.length,'parts',manifest.parts.reduce((n,p)=>n+(p.count||0),0),'stitches')
 }finally{await b.close()}
})()
