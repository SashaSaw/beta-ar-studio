const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8')
let bundle=require('esbuild').buildSync({entryPoints:['viewer.js'],bundle:true,minify:true,write:false}).outputFiles[0].text
fs.writeFileSync('Beta-Macro.html',read('template.html').replace('FILES',()=>JSON.stringify(['Larch','Black','Cloud','Jade','Stratus'].map(n=>fs.readFileSync('../models/'+n+'.glb').toString('base64')))).replace('CODE',()=>bundle))
