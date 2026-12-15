// Measured at each free end. One pull operates both sides symmetrically.
export const travelMM=36
export const fit={volume:1,cinch:.08}
export function control(key,label){
 const el=document.createElement('label')
 el.textContent=label
 const out=document.createElement('output'),slider=document.createElement('input')
 Object.assign(slider,{id:key,type:'range',min:0,max:100,value:Math.round(fit[key]*100)})
 if(/^(Main|Internal|[LR]_(pocket|vent|bicep))$/.test(key))slider.step=.01
 slider.oninput=()=>{fit[key]=slider.value/100;out.value=key==='cinch'?Math.round(fit.cinch*travelMM)+' mm':Math.round(slider.value)+'%'}
 slider.oninput();el.append(out,slider);document.querySelector('#settings').append(el)
}
const button=document.querySelector('#fit'),settings=document.querySelector('#settings')
button.onclick=()=>{
 settings.hidden=!settings.hidden;button.classList.toggle('sel',!settings.hidden)
 document.querySelector('#drawer').hidden=true;document.querySelector('#wind').classList.remove('sel')
}
document.querySelector('#wind').addEventListener('click',()=>{settings.hidden=true;button.classList.remove('sel')})
control('volume','Hood volume');control('cinch','Drawcord pull')
// Common space for the shell, lining, cord channels and binding.
// The peak pivots as a unit around the brow while the cheeks gather.
export const hoodGLSL=`
uniform vec2 hoodFit;
uniform float hoodPiece;
vec3 tailor(vec3 p){
 if(hoodPiece<.5)return p;
 float down=1.-hoodFit.x;
 // The first two millimetres take up slack at the barrel.
 float travel=hoodFit.y*${travelMM}.0;
 float c=max(0.,travel-2.)/(${travelMM}.0-2.);
 float takeup=c*${(travelMM-2)/1000};
 // Shared neckline ends at 223 mm above the origin. Keep it pinned.
 float height=smoothstep(.228,.49,p.y),rim=smoothstep(.032,.108,p.z);
 float fold=sin(82.*p.y+24.*p.z+12.*p.x+1.25*sin(36.*p.y+28.*p.x-11.*p.z))*sin(3.14159*height);
 float crown=smoothstep(.39,.47,p.y);
 // A stiff brow shares the load across both cheeks. The lower channel
 // slides down while the outer cheek folds towards the opening.
 float edge=smoothstep(.235,.305,p.y)*rim;
 float gather=c*edge*(1.-crown*.72);
 float pleats=sin(185.*p.y+31.*p.z+sin(83.*p.y))*sin(3.14159*height);
 p.x*=1.-gather*.244;
 p.z+=gather*(.004*pleats-.011);
 p.y-=takeup*(.38*height+.35*edge*(1.-crown));
 float rear=1.-smoothstep(-.1,.05,p.z);
 float nape=smoothstep(.228,.269,p.y)*(1.-smoothstep(.269,.385,p.y));
 p.z+=.022*nape*rear;
 p.y-=.013*smoothstep(.012,.155,p.z)*crown;
 float temple=(p.y-.395-.16*p.z)*40.;
 p.x*=1.-.033*exp(-temple*temple)*smoothstep(-.08,.063,p.z);
 p.x*=1.-height*.015-down*.13*height+fold*(.006+.019*down+.023*gather);
 p.z+=rear*(.008*height+.004*down*fold+.028*down*height)-height*down*.032;
 p.y-=height*(.063*down+.005*rear)+.0012*fold*down;
 p.y-=max(0.,p.z-.085)*crown*(.05+.19*down);
 p.y-=.002*height*smoothstep(.035,.092,abs(p.x));
 return p;
}`
