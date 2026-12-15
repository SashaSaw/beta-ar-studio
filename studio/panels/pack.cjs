const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8')
let bundle=require('esbuild').buildSync({entryPoints:['viewer.js'],bundle:true,minify:true,write:false}).outputFiles[0].text
fs.writeFileSync('Beta-Field.html',read('template.html').replace('FILES',()=>JSON.stringify(['Larch','Black','Cloud','Jade','Stratus'].map(n=>fs.readFileSync((process.env.MODELS||'atelier')+'/'+n+'.glb').toString('base64')))).replace('script>CODE</script>',()=>'script>'+bundle+'</script>'))
