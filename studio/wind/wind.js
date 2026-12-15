import * as T from 'three'
export const gust={value:0},clock={value:0}
export function flutter(o){
 const m=o.material=o.material.clone()
 m.roughness=.86
 const prior=o.userData.weave
 m.onBeforeCompile=shader=>{
 if(prior)prior(shader)
 shader.uniforms.uGust=gust;shader.uniforms.uTime=clock
 shader.vertexShader=`
 uniform float uGust,uTime;
 vec3 flow(vec3 p){
 float t=uTime;
 float down=(1.-smoothstep(-.39,.22,p.y));
 float arm=smoothstep(.176,.248,abs(p.x))*(1.-smoothstep(-.27,.24,p.y));
 float tip=(1.-smoothstep(-.395,-.25,p.y));
 float hood=smoothstep(.27,.407,p.y);
 float phase=t*3.08-clamp(p.x,-.235,.235)*9.+p.y*5.;
 float wave=sin(phase)+.36*sin(phase*1.62+.8);
 float wind=.51+.26*sin(t*1.65)+.16*sin(phase*.73)+.07*sin(phase*1.77);
 float billow=sin(phase*1.55+p.y*7.+2.*p.z)+.48*sin(phase*2.48+3.*p.z-4.*p.y);
 float flex=down*(.72+.28*sin(p.y*13.))*(.25+.75*smoothstep(.01,.105,abs(p.x+.032)));
 vec3 d=vec3(.035*wind*down+.013*arm*wave+.008*hood*wave,.012*arm*sin(phase+1.2)+.008*tip*wave+.003*hood*wave,
 .013*arm*wave+.012*down*wind+.009*flex*billow+.009*tip*wave+.004*hood*wave);
 float edge=(1.-smoothstep(-.388,-.246,p.y))*(1.-smoothstep(.18,.212,abs(p.x)));
 float zipper=.21+.79*smoothstep(.008,.091,abs(p.x+.033));
 float travel=t*5.4-p.x*23.+p.y*6.+.47*sin(t*1.8+p.x*5.);
 float energy=.58+.42*sin(1.74*t+.9);
 float lift=pow(.5+.5*sin(travel),2.);
 float flutter=sin(travel*1.83+p.y*20.)*.28+sin(travel);
 float crown=hood*smoothstep(.002,.068,p.z);
 d.y+=edge*zipper*(.014*lift*energy+.003*sin(travel*1.86))+.0045*crown*sin(t*5.8-8.*p.x);
 d.z+=edge*zipper*.012*flutter*(.45+.55*energy)+.003*crown*sin(5.7*t-13.*p.x);
 d.x+=.006*edge*zipper*sin(travel-.46);
 d.z+=.005*flex*sin(18.*p.x+33.*p.y-5.*t+sin(t*1.61))*wind;
 return p+uGust*d;
 }
 `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
 #include <beginnormal_vertex>
 if(uGust>.0001){
 vec3 a=normalize(cross(abs(normal.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.),normal));
 vec3 b=cross(normal,a);
 vec3 pp=flow(position);
 objectNormal=normalize(cross(flow(position+.001*a)-pp,flow(position+.001*b)-pp));
 }`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=flow(position);')
 }
 m.customProgramCacheKey=()=>prior?'wovenWind':'trimWind'
}
