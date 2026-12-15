import * as T from 'three'

// Resolve the already shaded shell once and refract that image. Three's
// default transmissive path would shade the whole opaque jacket a second time.
export const backdrop={value:null},pixelScale={value:1}
let copy
export function waterPass(R,target,scene,cam,beads){
 const wet=beads?.visible&&beads.count>0
 if(wet)beads.visible=false
 R.setRenderTarget(target);R.clear();R.render(scene,cam);R.setRenderTarget(null)
 if(!wet)return
 beads.visible=true
 if(!copy||copy.width!==target.width||copy.height!==target.height){
  copy?.dispose()
  copy=new T.WebGLRenderTarget(target.width,target.height,{depthBuffer:false,type:target.texture.type})
  R.initRenderTarget(copy)
 }
 R.copyTextureToTexture(target.texture,copy.texture)
 backdrop.value=copy.texture
 pixelScale.value=target.height/(cam.top-cam.bottom)
 const clear=R.autoClear,shadows=R.shadowMap.enabled,previous=cam.layers.mask
 const lights=[]
 // Reserve one camera layer during the single extra instanced draw.
 scene.traverse(o=>{if(o.isLight&&!o.layers.isEnabled(30)){o.layers.enable(30);lights.push(o)}})
 try{
  R.shadowMap.enabled=false;R.autoClear=false
  cam.layers.set(30);beads.layers.enable(30)
  R.setRenderTarget(target);R.render(scene,cam)
 }finally{
  R.setRenderTarget(null);R.autoClear=clear;R.shadowMap.enabled=shadows
  cam.layers.mask=previous;beads.layers.disable(30)
  for(const l of lights)l.layers.disable(30)
 }
}

// Orthographic rays expressed in units of the bead radius. The fragment
// stage intersects the true instance quadric and writes its front depth.
// The coarse rectangle only bounds the pixels in which we cast rays.
export function beadOptics(hood,displace){
 const common=`
 uniform float waterPPM;
 varying vec2 xy;
 flat varying mat3 toUnit;
 flat varying vec3 floorN;
 flat varying vec4 bead;
 `
 const vertex=common+`
 attribute vec4 triA,triB,triC,waterInfo;
 uniform highp sampler3D motion;
 uniform float amount;
 ${hood.replace('uniform float hoodPiece;','#define hoodPiece waterInfo.x')}
 ${displace}
 void main(){
  vec3 a=moveFabric(triA.xyz),b=moveFabric(triB.xyz),c=moveFabric(triC.xyz);
  vec3 shift=(a-triA.xyz)*triA.w+(b-triB.xyz)*triB.w+(c-triC.xyz)*triC.w;
  float r=waterInfo.z;
  mat3 frame=mat3(instanceMatrix)/r;
  vec3 center=instanceMatrix[3].xyz+shift;
  if(waterInfo.y<=0.){
   vec3 before=cross(triB.xyz-triA.xyz,triC.xyz-triA.xyz);
   vec3 after=cross(b-a,c-a);
   // The offset comes from the same barycentric contact used for the
   // runoff integration. Rotate it with the actual wind-deflected face.
   vec3 n=normalize(after)*sign(dot(before,frame[2]));
   center+=.23*r*(n-normalize(frame[2]));
   vec3 t=normalize(frame[0]-n*dot(n,frame[0]));
   frame=mat3(t*length(frame[0]),cross(n,t)*length(frame[1]),n*length(frame[2]));
  }
  frame=mat3(modelViewMatrix)*frame;
  floorN=normalize(frame[2]);
  toUnit=inverse(frame);
  mat3 rows=transpose(frame);
  vec2 bounds=vec2(length(rows[0]),length(rows[1]));
  vec4 eye=modelViewMatrix*vec4(center,1.);
  float pixels=waterPPM*r;
  xy=position.xy*(bounds+vec2((waterInfo.y>0.?0.:.76)+.91/pixels));
  eye.xy+=xy*r;
  gl_Position=projectionMatrix*eye;
  bead=vec4(.5+.5*gl_Position.z,projectionMatrix[2][2]*.5*r,pixels,waterInfo.y);
 }`
 const fragment=common+`
 uniform sampler2D shellImage;
 void main(){
  vec3 p=toUnit*vec3(xy,0.);
  vec3 ray=toUnit[2];
  float inv=1./dot(ray,ray);
  float t=-dot(ray,p)*inv;
  vec3 nearest=p+t*ray;
  float radial=length(nearest);
  float pixels=bead.z;
  float aa=.52/max(.42,pixels);
  float hit=1.-smoothstep(1.-aa,1.+aa,radial);
  bool falling=bead.w>0.;
  float floorZ=(-.23-dot(xy,floorN.xy))/max(.06,floorN.z);
  float z=t+sqrt(max(.0,1.-radial*radial)*inv);
  vec3 plane=vec3(xy,floorZ);
  vec3 lamp=normalize(vec3(-1.7,2.1,2.));
  float lit=clamp(dot(floorN,lamp),0.,1.);
  float distanceToFoot=length(toUnit*plane);
  float shade=0.;
  if(!falling){
   hit*=smoothstep(-.12,.08,z-floorZ)*smoothstep(-.01,.09,floorN.z);
   vec3 lightRay=normalize(toUnit*lamp);
   vec3 pt=toUnit*plane;
   float shadow=length(pt+lightRay*max(0.,-dot(pt,lightRay)));
   shade=(.38+.16*lit)*(1.-smoothstep(.7,1.63+aa,shadow));
   shade*=1.-smoothstep(1.24,1.86+aa,distanceToFoot);
  }
  if(hit+shade<.002)discard;
  gl_FragDepth=bead.x+bead.y*(hit>.001?z:floorZ+.055);
  if(hit<.001){gl_FragColor=vec4(.0,.0,.0,shade);return;}
  // Shade a filtered central ray for beads smaller than a pixel to avoid
  // sparkling as the viewer moves. Larger beads use the exact surface normal.
  float resolved=smoothstep(.68,4.5,pixels);
  vec3 ng=normalize(transpose(toUnit)*(p+z*ray));
  vec3 n=normalize(mix(vec3(0.,0.,1.),ng,.42+.58*resolved));
  float ndv=clamp(n.z,0.,1.);
  vec3 eyeRay=vec3(.0,.0,-1.);
  vec3 bent=refract(eyeRay,n,1./1.333);
  float travel=clamp((.23+dot(vec3(xy,z),floorN))/max(.08,-dot(bent,floorN)),0.,2.2);
  vec2 uv=gl_FragCoord.xy/vec2(textureSize(shellImage,0));
  vec2 offset=bent.xy*travel*pixels/vec2(textureSize(shellImage,0));
  vec3 ground=texture2D(shellImage,uv).rgb;
  vec3 sampleRGB=texture2D(shellImage,uv+offset).rgb;
  float delta=abs(dot(sampleRGB-ground,vec3(.22,.7,.08)));
  vec3 fabric=mix(sampleRGB,ground,smoothstep(.34,.73,delta));
  // Studio key and strip reflections widen by the angular pixel footprint.
  vec3 mirror=reflect(eyeRay,n);
  vec3 rim=normalize(vec3(2.1,1.15,-2.));
  float key=dot(mirror,lamp);
  float strip=dot(mirror,rim);
  vec2 card=vec2(dot(mirror,normalize(vec3(2.,0.,1.7))),dot(mirror,cross(lamp,normalize(vec3(2.,0.,1.7)))));
  vec2 spread=abs(card)/vec2(.285,.394);
  float soft=.065+1./max(pixels,2.);
  float panel=step(.5,key)*(1.-smoothstep(1.-soft,1.+soft,max(spread.x,spread.y)));
  float spec=.34*panel+.78*smoothstep(.966,.999,key)+.13*smoothstep(.69,.93,key);
  float second=.47*smoothstep(.84,.995,strip)+.5*smoothstep(.98,.994,dot(mirror,normalize(vec3(2.55,.45,1.65))));
  float fresnel=.02037+.97963*pow(1.-ndv,5.);
  float edge=pow(1.-ndv,1.3);
  float focus=pow(max(0.,dot(n,normalize(vec3(.41,-.65,.63)))),8.);
  vec3 transmission=fabric*vec3(.94,.975,1.)*(.51+.31*ndv+.53*focus);
  vec3 studio=mix(vec3(.08,.065,.05),vec3(.65,.76,.9),smoothstep(-.4,.7,mirror.y));
  vec3 color=mix(transmission,studio,fresnel)+vec3(.99,.99,1.)*(.64*spec+.35*second+.11*edge);
  // Integral of the key glint and dark contact rim over a pixel. A
  // separate lobe keeps each tiny lens directional at full jacket scale.
  vec2 keyOffset=xy*min(1.,pixels)-vec2(-.32,.37);
  float spark=exp(-dot(keyOffset,keyOffset)*3.8)*(.61+.52*lit);
  vec3 filtered=fabric*(.46+.29*ndv)+vec3(.67,.76,.88)*spark;
  color=mix(filtered,color,resolved);
  color*=.81+.19*smoothstep(.0,.59,lit);
  float opacity=hit*(falling?.39:1.);
  gl_FragColor=vec4(color*opacity/max(.001,opacity+shade*(1.-opacity)),opacity+shade*(1.-opacity));
 }`
 return {vertex,fragment}
}
