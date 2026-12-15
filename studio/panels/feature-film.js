// Film and inspection share the same slider, cord and vent coordinates.
export function feature(t,fit,weather,inspect){
 const ease=x=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,x)))
 const orbit=(id,t,z1,z2,turn=.25)=>inspect(id,z1*(z2/z1)**ease(t),turn*(ease(t)-.5))
 weather.wind=.29;weather.from=270
 weather.rain=t<13.5?0:.94*(1-ease((t-18)/1.7))
 weather.tilt=53;weather.azimuth=16
 fit.Main=.89*ease((t-10.5)/1.46)*(1-ease((t-12.04)/1.42))
 fit.R_lift=.97*ease((t-1)/1.74)*(1-ease((t-5.75)/1.1))
 fit.R_vent=.91*ease((t-2.95)/1.72)*(1-ease((t-4.9)/1.15))
 fit.cinch=.08+.88*ease((t-7.15)/1.4)*(1-ease((t-9)/1.35))
 if(t<2.8)return {x:0,y:.018,a:-.46+.49*ease(t/2.8),b:.06,z:1.04}
 if(t<5.98)return orbit('vent',(t-2.8)/3.18,4.6,7.4,.28)
 if(t<7)return orbit('hood',t-6,2.9,3.6,.51)
 if(t<8.65)return orbit('eyelet',(t-7)/1.65,33,68,.34)
 if(t<10.5)return orbit('hood',(t-8.65)/1.85,4.3,3.1,.63)
 if(t<12.04)return orbit('pull',(t-10.5)/1.54,13,19,.28)
 if(t<13.5)return orbit('slider',(t-12.04)/1.46,29,16,.32)
 if(t<15.8)return orbit('seam',(t-13.5)/2.3,58,480,.21)
 if(t<18.35)return orbit('rain',(t-15.8)/2.55,4,38,.27)
 const u=ease((t-18.35)/1.65)
 weather.wind=.74
 return {x:0,y:.058*(1-u),a:.46-.6*u,b:.04,z:1.45-.42*u}
}
