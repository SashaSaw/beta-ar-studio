import * as T from 'three'
// Local warp and weft coordinates in metres, measured along each surface.
export function cloth(obj){
 const g=obj.geometry, pos=g.attributes.position
 const w=({Shell:145,Left_sleeve:81,Right_sleeve:81,Storm_hood:105})[obj.name]
 if(!w)return
 let xy=new Float32Array(pos.count*2),d=0
 const P=i=>new T.Vector3().fromBufferAttribute(pos,i)
 for(let i=0;i<pos.count;i+=w){
   let arc=0
   for(let j=0;j<w;j++){
     let k=i+j
     if(j)arc+=P(k).distanceTo(P(k-1))
     xy[k*2]=arc
   }
   if(i)d+=P(i+w/2-.5).distanceTo(P(i-w+w/2-.5))
   for(let j=0;j<w;j++){
    let k=i+j
    xy[k*2]=(xy[k*2]/arc-.5)*(w===145?.86:w===81?.36:.37)
    xy[k*2+1]=w===145?-pos.getY(k):d
   }
 }
 g.setAttribute('loom',new T.BufferAttribute(xy,2))
 const mat=obj.material=obj.material.clone()
 mat.onBeforeCompile=s=>{
 s.vertexShader='attribute vec2 loom; varying vec2 yarn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nyarn=loom*4100.;')
 s.fragmentShader=String.raw`
 varying vec2 yarn;
 float hash21(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 float coarse(vec2 p){
  vec2 f=fract(p);f=f*f*(3.-2.*f);vec2 k=floor(p);
  return mix(mix(hash21(k),hash21(k+vec2(1,0)),f.x),mix(hash21(k+vec2(0,1)),hash21(k+1.),f.x),f.y);
 }
 // Distance to two crossing cylinders. Their centrelines rise on alternate picks.
 vec4 strands(vec3 p,vec2 radius,vec2 pitch,float amt){
  vec2 c=floor(p.xy+.5),d=p.xy-c;
  vec2 z=vec2(1,-1)*.213*cos((p.yx+c)*3.14159265);
  vec2 a=p.z-z;
  vec2 theta=atan(d,max(a,vec2(.001)));
  vec2 phase=(theta+p.yx*pitch)*8.;
  vec2 dist=sqrt(d*d+a*a)-radius+amt*(.015*cos(phase)+.005*cos(phase*3.));
  return vec4(dist,d);
 }
 vec3 textile(vec2 st,vec3 V,float footprint,vec3 base){
  vec2 warp=vec2(coarse(st*vec2(.54,.185)),coarse(st*vec2(.14,.53)));
  st+=(warp-.5)*.34;
  vec2 id2=floor(st+.5);
  vec2 rnd=vec2(hash21(vec2(id2.x,1.)),hash21(vec2(id2.y,-1.)));
  vec2 radius=.382+.060*(rnd-.5)+.067*(warp-.5);
  vec2 pitch=.96+rnd*.58;
  float fine=1.-smoothstep(.014,.10,footprint);
  V.z=max(.38,V.z);
  vec3 p=vec3(st+.65*V.xy/V.z,.65);
  vec4 hit;
  for(int i=0;i<16;i++){
   hit=strands(p,radius,pitch,fine);float sd=min(hit.x,hit.y);
   if(sd<.002||p.z<-.34)break;
   p-=V*sd*.84;
  }
  bool vert=hit.x<hit.y;
  vec2 q=vert?p.xy:p.yx;
  float id=floor(q.x+.5),u=q.x-id;
  float phase=3.14159265*(q.y+id);
  float signY=vert?1.:-1.;
  float h=p.z-signY*.213*cos(phase);
  float theta=atan(u,max(.01,h));
  float seed=hash21(vec2(id,signY));
  float twist=theta+q.y*(0.96+seed*.58)+.042*sin(2.2*q.y+id);
  float plies=twist*8.;
  float micro=twist*32.+.72*sin(plies)+1.7*sin(q.y*4.+seed*33.)+1.8*warp.x;
  float microAmt=1.-smoothstep(.012,.06,footprint);
  float strandAmt=1.-smoothstep(.08,.28,footprint);
  float ang=theta+-.38*sin(plies)*strandAmt+.27*sin(micro)*microAmt+.109*sin(micro*2.36)*microAmt;
  vec3 N=normalize(vec3(sin(ang),.67*signY*sin(phase)*cos(ang)+.08*sin(plies),cos(ang)));
  if(!vert)N=N.yxz;
  vec3 L=normalize(vec3(-.52,-.68,.72));
  float spec=pow(max(0.,dot(N,normalize(L+V))),14.);
  float ao=smoothstep(-.32,.59,p.z);
  float tone=(.43+.82*max(0.,dot(N,L)))*(.19+.97*ao);
  float fiber=1.+-.208*cos(plies)*strandAmt+.17*cos(micro)*microAmt+.04*sin(micro*2.36)*microAmt;
  float stain=.64+.62*seed+.34*(coarse(q*vec2(.8,.3))-.5);
  float grain=hash21(floor(q*vec2(115.,73.)));
  float coverage=smoothstep(-.34,-.13,p.z);
  vec3 albedo=base*(vert?vec3(1.08,1.04,1.):vec3(.96,.92,.87));
  vec3 shaded=albedo*(tone*stain*fiber*1.36)+vec3(.185*spec+.024*ao)*fiber;
  return mix(base*.075,shaded,coverage)*(1.+.08*(grain-.5)*microAmt);
 }
 `+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 dx=dFdx(yarn),dy=dFdy(yarn);
 float footprint=max(length(dx),length(dy));
 float amount=1.-smoothstep(.28,1.62,footprint);
 if(amount>0.001){
  vec3 v=normalize(vViewPosition);
  vec3 Tx=normalize(dFdx(-vViewPosition)*dy.y-dFdy(-vViewPosition)*dx.y);
  vec3 Ty=normalize(dFdy(-vViewPosition)*dx.x-dFdx(-vViewPosition)*dy.x);
  float orientation=sign(dx.x*dy.y-dx.y*dy.x);
  vec3 V=vec3(dot(Tx,v)*orientation,dot(Ty,v)*orientation,abs(dot(normal,v)));
  outgoingLight=mix(outgoingLight,textile(yarn,normalize(V),footprint,outgoingLight),amount);
 }
 #include <opaque_fragment>
 `)
 }
}
