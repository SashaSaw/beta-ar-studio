const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8')
let bundle=require('esbuild').buildSync({entryPoints:['viewer.js'],bundle:true,minify:true,write:false}).outputFiles[0].text
// The five GLBs have identical vertex and index buffers after the JPEGs.
let geometry
const variants=['Larch','Black','Cloud','Jade','Stratus'].map(n=>{
 const bytes=fs.readFileSync((process.env.MODELS||'atelier')+'/'+n+'.glb')
 const end=20+bytes.readUInt32LE(12),meta=JSON.parse(bytes.subarray(20,end))
 const start=end+8+meta.bufferViews[meta.images.length].byteOffset
 const tail=bytes.subarray(start)
 geometry??=tail
 if(!geometry.equals(tail))throw Error('Unshared geometry in '+n)
 return bytes.subarray(0,start).toString('base64')
})
const data=JSON.stringify([geometry.toString('base64'),...variants])
fs.writeFileSync('Beta-Field.html',read('template.html').replace('FILES',()=>data).replace('script>CODE</script>',()=>'script>'+bundle+'</script>'))
