export const fit={volume:.67,cinch:.24}
export function control(key,label){
 const el=document.createElement('label')
 el.textContent=label
 const out=document.createElement('output'),slider=document.createElement('input')
 Object.assign(slider,{id:key,type:'range',min:0,max:100,value:Math.round(fit[key]*100)})
 slider.oninput=()=>{fit[key]=slider.value/100;out.value=slider.value+'%'}
 slider.oninput();el.append(out,slider);document.querySelector('#settings').append(el)
}
const button=document.querySelector('#fit'),settings=document.querySelector('#settings')
button.onclick=()=>{
 settings.hidden=!settings.hidden;button.classList.toggle('sel',!settings.hidden)
 document.querySelector('#drawer').hidden=true;document.querySelector('#wind').classList.remove('sel')
}
document.querySelector('#wind').addEventListener('click',()=>{settings.hidden=true;button.classList.remove('sel')})
control('volume','Hood volume');control('cinch','Drawcord tension')
// Common space for the shell, lining, cord channels and binding.
// The peak pivots as a unit around the brow while the cheeks gather.
export const hoodGLSL=`
uniform vec2 hoodFit;
uniform float hoodPiece;
vec3 tailor(vec3 p){
 if(hoodPiece<.5)return p;
 float down=1.-hoodFit.x,c=hoodFit.y;
 // Shared neckline ends at 223 mm above the origin. Keep it pinned.
 float height=smoothstep(.228,.41,p.y),rim=smoothstep(.032,.108,p.z);
 float fold=sin(82.*p.y+24.*p.z+12.*p.x+1.25*sin(36.*p.y+28.*p.x-11.*p.z))*sin(3.14159*height);
 float crown=smoothstep(.32,.395,p.y);
 float gather=c*rim*(1.-crown*.54);
 float rear=1.-smoothstep(-.1,.05,p.z);
 p.x*=1.-height*.015-gather*.32*height-down*.13*height+fold*(.006+.019*down+.023*gather);
 p.z+=rear*(.008*height+.004*down*fold+.028*down*height)-height*down*.032-.014*gather*height;
 p.y-=height*(.063*down+.005*rear+.009*c)+.0012*fold*down;
 p.y-=max(0.,p.z-.085)*crown*(.05+.19*down);
 p.y-=.002*height*smoothstep(.035,.092,abs(p.x));
 return p;
}`
