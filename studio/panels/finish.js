import * as T from 'three'
// Arc lengths on both axes of each rectangular pattern grid. Distances from
// opposite edges are interpolated separately to avoid jumps at corners.
export function finish(o){
 const g=o.geometry,m=o.material
 const gloss={seal:.34,tape:.61,alloy:.23,braid:.77,teeth:.36,rubber:.48,binding:.68,yoke:.56,face:.63,lining:.74,inside:.8}
 if(m.name in gloss)m.roughness=gloss[m.name]
 if(!g.attributes.uv1)return
 const p=g.attributes.position,w=Math.max(...g.index.array.slice(0,3)),h=p.count/w
 if(!Number.isInteger(h))throw Error('Unexpected pattern grid '+o.name)
 const data=new Float32Array(4*p.count),a=new T.Vector3(),b=a.clone()
 function run(start,stride,count,k){
  for(let i=1;i<count;i++){
   const j=start+stride*i
   data[j*4+k]=data[(j-stride)*4+k]+1000*a.fromBufferAttribute(p,j).distanceTo(b.fromBufferAttribute(p,j-stride))
  }
 }
 for(let y=0;y<h;y++){run(y*w,1,w,0);run(y*w+w-1,-1,w,1)}
 for(let x=0;x<w;x++){run(x,w,h,2);run(x+(h-1)*w,-w,h,3)}
 g.setAttribute('hemDistance',new T.BufferAttribute(data,4))
}
export function shade(s,m){
 s.uniforms.finishWeight={value:m.name==='yoke'?1:m.name==='face'?.71:.32}
 s.vertexShader='attribute vec4 hemDistance; varying vec4 edges;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nedges=hemDistance;')
 s.fragmentShader='varying vec4 edges; uniform float finishWeight;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
 #include <normal_fragment_maps>
 vec2 mm=yarn/4.1;
 vec2 ex=dFdx(mm),ey=dFdy(mm);
 vec3 warp=normalize(dFdx(-vViewPosition)*ey.y-dFdy(-vViewPosition)*ex.y);
 vec3 weft=cross(normal,warp);
 float px=max(length(ex),length(ey));
 float ridge=coarse(mm*vec2(.065,.024)+coarse(mm*.035)*2.7);
 float wrinkle=(coarse(mm*vec2(.32,.067)+ridge*2.)-.5)*1.45;
 float grainDetail=(coarse(mm*vec2(1.2,.44))-.5)*(1.-smoothstep(.2,1.,px));
 normal=normalize(normal+finishWeight*(warp*(.093*wrinkle+.16*grainDetail)+weft*.07*(ridge-.5)));
 roughnessFactor=clamp(roughnessFactor+finishWeight*(.067*wrinkle+.09*grainDetail),.17,.99);
 vec2 margin=min(edges.xz,edges.yw);
 float edge=min(margin.x,margin.y);
 float runLength=margin.x<margin.y?edges.z:edges.x;
 float stitch=abs(fract(runLength/2.85)-.5);
 float aa=max(.025,.5*px);
 float line=1.-smoothstep(.14-aa,.14+aa,abs(edge-2.25));
 float thread=line*(1.-smoothstep(.29,.45,stitch))*(1.-smoothstep(.38,1.25,px));
 diffuseColor.rgb*=1.-.19*exp(-edge*.93)-.35*thread;
 diffuseColor.rgb+=thread*.07;
 `).replace('#include <opaque_fragment>',`
 float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 float directional=1.-abs(dot(warp,normalize(vViewPosition)));
 outgoingLight+=finishWeight*(.016+.13*grazing)*directional*directional*(.82+.18*wrinkle);
 outgoingLight+=thread*.085;
 #include <opaque_fragment>`)
}
