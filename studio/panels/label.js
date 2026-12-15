import {wovenTrim} from './bindings'
import * as T from 'three'
// Continuous woven neck facing across the two collar pieces. The original
// split photo crop remains in the source GLBs for the Atelier comparison.
let textile
function artwork(mark){
 if(textile)return textile
 const canvas=document.createElement('canvas')
 canvas.width=3072;canvas.height=1536
 const c=canvas.getContext('2d')
 c.fillStyle='#303338';c.fillRect(0,0,3072,1536)
 const icon=document.createElement('canvas')
 icon.width=512;icon.height=260
 const k=icon.getContext('2d')
 k.drawImage(mark,0,0,512,260);k.globalCompositeOperation='source-in'
 k.fillStyle='#eae9df';k.fillRect(0,0,512,260)
 c.drawImage(icon,1080,126,912,456)
 c.fillStyle='#eeeae2';c.textAlign='center'
 c.font='500 200px Helvetica, Arial, sans-serif';c.letterSpacing='28px'
 c.fillText('ARC’TERYX',1550,817)
 c.fillStyle='#858887';c.fillRect(420,958,2232,6)
 c.font='500 113px Helvetica, Arial, sans-serif';c.letterSpacing='19px'
 c.fillStyle='#d3d5d2';c.fillText('BETA  AR',1540,1190)
 c.fillStyle='#adafad';c.font='500 61px Helvetica, Arial, sans-serif';c.letterSpacing='11px'
 c.fillText('SHELL   /   COQUILLE',1540,1330)
 textile=new T.CanvasTexture(canvas);textile.colorSpace=T.SRGBColorSpace;textile.anisotropy=8
 return textile
}
export function neckLabel(model,surface){
 const left=model.getObjectByName('L_neck_printing'),right=model.getObjectByName('R_neck_printing')
 const rows=12,cols=29,points=[],uv=[],faces=[],edge=[]
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const src=(x<14?left:right).geometry.attributes.position
  const v=new T.Vector3().fromBufferAttribute(src,y*15+Math.abs(x-14))
  const i=x+y*cols,s=x/28,t=y/11
  if(x<28&&y<11)faces.push(i,i+cols,i+1,i+1,i+cols,i+cols+1)
  const lip=Math.min(s,1-s,t,1-t)
  v.z+=.00038*Math.exp(-lip*32)+.00048*Math.sin(s*13)*Math.sin(t*Math.PI)
  if((x===0||x===28)&&(y===0||y===11)){v.x*=.966;v.y+=y? .001:-.001}
  points.push(...v);uv.push(s,1-t)
  edge.push(s*80,(1-s)*80,t*42,(1-t)*42)
 }
 left.visible=false;right.visible=false
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('hemDistance',new T.Float32BufferAttribute(edge,4))
 geo.setIndex(faces);geo.computeVertexNormals()
 const map=artwork(model.getObjectByName('Chest_embroidery').material.map.image)
 const tag=new T.Mesh(geo,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.76}))
 tag.name='Woven_label';tag.userData.offset=new T.Vector3(0,0,-.074)
 tag.userData.skipHardware=true
 const loom=uv.map((t,i)=>t*(i%2?250:470)/4100)
 wovenTrim(tag,surface,loom)
 const material=tag.material,base=material.onBeforeCompile
 material.onBeforeCompile=s=>{
  base(s)
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   vec2 t=vMapUv*vec2(470.,250.);
   float f=1.-smoothstep(.33,1.1,length(fwidth(t)));
   float fil=sin(t.x*6.283+sin(t.y*3.14159)*.63)*cos(t.y*3.14159);
   float twill=sin(2.0944*(t.x+t.y));
   vec2 m=min(vMapUv,1.-vMapUv)*vec2(80.,42.);
   float border=min(m.x,m.y);
   diffuseColor.rgb*=1.+f*(.16*fil+.12*twill)+.21*exp(-border*1.7)-.26*exp(-pow(abs(border-2.25),2.)*2.);
   roughnessFactor-=.12*f*fil;
  `)
 }
 material.customProgramCacheKey=()=>'neck-twill'
 model.add(tag)
}
