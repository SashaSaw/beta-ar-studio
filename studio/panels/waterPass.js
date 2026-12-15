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
