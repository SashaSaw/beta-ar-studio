// Twenty seconds at 24 fps. Anchor each macro move to live geometry so the
// camera follows the moving slider, even at the top of its travel.
export function feature(t,fit,weather,inspect){
 const ease=x=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,x)))
 const orbit=(id,t,z1,z2,turn=.25)=>inspect(id,z1*(z2/z1)**ease(t),turn*(ease(t)-.5))
 weather.wind=.36;weather.from=270
 weather.rain=t<14.6?0:.93*(1-ease((t-18)/1.7))
 weather.tilt=63;weather.azimuth=16
 fit.Main=.67*ease((t-.34)/1.99)*(1-ease((t-4.15)/1.24))
 fit.R_pocket=.85*ease(t/1.3)*(1-ease((t-2)/1.4))
 if(t<2.5)return {x:0,y:.094*ease(t/2.5),a:-.43+.61*ease(t/2.5),b:.06,z:1.05+.47*ease(t/2.5)}
 if(t<4.15)return orbit('label',(t-2.5)/1.65,8.6,13,.13)
 if(t<5.65)return orbit('slider',(t-4.15)/1.5,27,54,.35)
 if(t<7.05)return orbit('teeth',(t-5.65)/1.4,106,201,.23)
 if(t<8.55)return orbit('pull',(t-7.05)/1.5,19,28,.4)
 if(t<10.25)return orbit('cord',(t-8.55)/1.7,36,72,.53)
 if(t<11.75)return orbit('cuff',(t-10.25)/1.5,32,121,.18)
 if(t<14.6)return orbit('seam',(t-11.75)/2.85,64,595,.27)
 if(t<16.15)return orbit('mark',(t-14.6)/1.55,11,38,.29)
 if(t<18.35)return orbit('rain',(t-16.15)/2.2,19,64,.27)
 const u=ease((t-18.35)/1.65)
 weather.wind=.74
 return {x:0,y:.058*(1-u),a:.46-.6*u,b:.04,z:1.45-.42*u}
}
