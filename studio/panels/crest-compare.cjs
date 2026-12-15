// Run crest-check.cjs first. Build the 0.17 Bond / 0.18 Crest comparison page.
const fs=require('fs')
const views={front:'Front, still air',side:'Profile, still air',windL:'Left wind',windR:'Right wind',arms:'Arms raised',under:'Underarm',hood:'Helmet hood',open:'Open panels',panels:'Separated panels',thread:'Thread zoom',mark:'Chest mark',pocket:'Harness chest pocket',wet:'Directional rain',shower:'Shower'}
const jpg=id=>'data:image/jpeg;base64,'+fs.readFileSync('atelier/'+id+'.jpg').toString('base64')
const pairs=Object.entries(views).map(([id,name])=>[name,jpg('old'+id),jpg('new'+id)])
fs.writeFileSync('Beta-Crest-comparison.html',`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${fs.readFileSync('template.html','utf8').match(/<link rel="icon"[^>]+>/)[0]}<title>Alpha SV · Crest comparison</title>
<style>
body{margin:3vh auto;padding:0 3vw;max-width:960px;background:#f7f6f2;color:#252522;font:15px system-ui}
h1{letter-spacing:-1px;font-weight:550}nav{display:flex;gap:5px;flex-wrap:wrap}
button{border:none;font:inherit;border-radius:40px;padding:.46em .84em;background:#e7e6e1;cursor:pointer}
button[aria-pressed=true]{background:#272722;color:white}
figure{position:relative;margin:16px 0;overflow:hidden;border-radius:14px;touch-action:none;cursor:ew-resize}
img{display:block;width:100%;pointer-events:none}#now{position:absolute;inset:0;clip-path:inset(0 0 0 var(--cut))}
figure:after{content:'';position:absolute;left:var(--cut);top:0;bottom:0;width:2px;background:white}
footer{display:flex;gap:18px;align-items:center}input{min-width:0;flex:1;accent-color:#ac550c}
</style>
<h1>Arc’teryx &nbsp;·&nbsp; Alpha SV &nbsp;·&nbsp; Crest</h1><nav></nav>
<figure><img id="then" alt="Beta AR Bond"><img id="now" alt="Alpha SV Crest"></figure>
<footer>0.17 Beta AR Bond<input type="range" value="50" aria-label="Comparison divider">0.18 Alpha SV Crest</footer>
<p>Drag across the jacket to compare the Beta AR reference with the Alpha SV reconstruction. Views use the same colourway, camera, pose and weather. Individual rain drops vary.</p>
<script>
const q=s=>document.querySelector(s),f=q('figure'),r=q('input')
for(const [label,left,right] of ${JSON.stringify(pairs)}){
 const b=document.createElement('button')
 b.textContent=label
 b.onclick=()=>{
  q('#then').src=left;q('#now').src=right
  for(const el of q('nav').children)el.setAttribute('aria-pressed',el===b)
 }
 q('nav').append(b)
}
r.oninput=()=>f.style.setProperty('--cut',r.value+'%')
function move(e){r.value=100*(e.clientX-f.getBoundingClientRect().left)/f.clientWidth;r.oninput()}
f.onpointerdown=e=>{f.setPointerCapture(e.pointerId);move(e)}
f.onpointermove=e=>{if(f.hasPointerCapture(e.pointerId))move(e)}
q('button').click();r.oninput()
</script>`)
