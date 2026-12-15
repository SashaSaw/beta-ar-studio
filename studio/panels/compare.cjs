// Place the first seam-pass captures in atelier/before, then run inspect-details.cjs.
const fs=require('fs'),image=f=>'data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64')
const sections=[
 ['slider','Slider','Two plates carry the bridge, axle and swinging ring.'],
 ['teeth','Teeth','The opposing rows nest into each other along the curved zip.'],
 ['cord','Drawcord','Opposing braided strands wind into a grooved barrel lock.'],
 ['pull','Pull tab','A cord loop threads through the ring and returns into a ribbed grip.'],
 ['label','Neck label','The single collar patch follows both sides of the neckline.'],
 ['seam','Topstitch','Arched threads enter the fabric on either side of the bound edge.'],
 ['pocket','Pocket','The pocket slider follows the moving tape.'],
 ['cuff','Cuff','Look for the curved corners and edge stitching. Zoom closer in the viewer for the individual hooks.'],
 ['mark','Embroidery','Curved rows of satin stitches follow the chest panel as the zipper opens.']
].map(([key,title,caption])=>({title,caption,before:image('atelier/before/detail-'+key+'.jpg'),after:image('detail-'+key+'.jpg')}))
fs.writeFileSync('Beta-Comparison.html',`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Beta AR · Detail comparison</title>
<style>
body{background:#f3f1eb;color:#22241f;margin:0 auto;padding:4vw;max-width:1510px;font:16px system-ui}
header{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ccc8bd;padding-bottom:20px}
small{letter-spacing:.14em;font-weight:650;font-size:11px}
h1{margin:0;font-size:clamp(26px,3vw,52px);letter-spacing:-.05em}
nav{display:flex;flex-wrap:wrap;gap:6px;margin:22px 0}
button{border-radius:22px;background:#e8e5dd;font:inherit;font-size:14px;padding:9px 15px;cursor:pointer;border:0}
button:hover{background:#ddd8cd}button[aria-pressed=true]{background:#252720;color:white}
main{display:grid;grid-template-columns:1fr 1fr;gap:15px}figure{margin:0}
img{display:block;width:100%;border-radius:10px;aspect-ratio:4/3}figcaption{margin:8px 0;font-size:14px;color:#54584d}
p{font-size:clamp(17px,1.6vw,23px);letter-spacing:-.025em;line-height:1.35}
@media(max-width:650px){main{grid-template-columns:1fr}header small{display:none}button{font-size:12px;padding:7px 10px}}
</style><header><h1>Beta AR / Detail study</h1><small>13 &nbsp; · &nbsp; LARCH</small></header><nav></nav>
<main><figure><img id="before"><figcaption>Earlier build</figcaption></figure><figure><img id="after"><figcaption>Revised build</figcaption></figure></main>
<p aria-live="polite"></p><script>
const shots=${JSON.stringify(sections)},nav=document.querySelector('nav')
let active=0
function select(i){
 active=i;const s=shots[i]
 for(const id of ['before','after']){
  const el=document.getElementById(id);el.src=s[id];el.alt=s.title+' '+id
 }
 document.querySelector('p').textContent=s.caption
 Array.from(nav.children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
}
shots.forEach((s,i)=>{const b=document.createElement('button');b.textContent=s.title;b.onclick=()=>select(i);nav.append(b)})
onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft')select((active+(e.key==='ArrowRight'?1:-1)+shots.length)%shots.length)}
select(0)
</script>`)
