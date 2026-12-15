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
 float height=smoothstep(.204,.41,p.y),rim=smoothstep(.032,.108,p.z);
 float fold=sin(82.*p.y+24.*p.z+12.*p.x+1.25*sin(36.*p.y+28.*p.x-11.*p.z))*sin(3.14159*height);
 float crown=smoothstep(.32,.395,p.y);
 float gather=c*rim*(1.-crown*.54);
 float rear=1.-smoothstep(-.1,.05,p.z);
 p.x*=1.-height*.075-gather*.32*height-down*.13*height+fold*(.014+.047*down+.039*gather);
 p.z+=rear*(.029*height+.009*down*fold)-height*down*.055-.014*gather*height;
 p.y-=height*(.073*down+.018*rear+.009*c)+.0012*fold*down;
 p.y-=max(0.,p.z-.085)*crown*(.19+.25*down);
 p.y-=.010*height*smoothstep(.035,.092,abs(p.x));
 return p;
}`
