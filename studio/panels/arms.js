import * as T from 'three'
import {fit,control} from './fit'

for(const [id,label] of [['L_lift','Left sleeve lift'],['R_lift','Right sleeve lift']]){
 fit[id]=0
 control(id,label)
}

const {smoothstep}=T.MathUtils
const maxLift=72*Math.PI/180
const ax=.206,ay=.124, travel=.059
const lift=s=>s<0?fit.L_lift:fit.R_lift

// The elbow, forearm and cuff share a single rigid transform. Above the
// upper arm, continue its displacement and first derivative to the fixed
// neckline with a Hermite patch. Both garment branches share the same
// coordinate map until they split at the underarm seam.
export function changedArms(model,rig){
 return rig.leftLift!==fit.L_lift||rig.rightLift!==fit.R_lift
}
export function poseArms(model,rig,movingOnly=false){
 rig.leftLift=fit.L_lift;rig.rightLift=fit.R_lift
 if(!(fit.L_lift||fit.R_lift))return
 const lifts=[fit.L_lift,fit.R_lift].map(f=>({
  f,co:Math.cos(maxLift*f)-1,si:Math.sin(maxLift*f)
 }))
 for(const {o,p,move} of rig.parts){
  if(movingOnly&&!move)continue
  if(/^[LR]_vent_/.test(o.name))continue
  const sleeve=/^[LR]_(outer|rear)_/.test(o.name)
  for(let i=0;i<p.count;i++){
   const sx=p.getX(i),y=p.getY(i),x=Math.abs(sx)
   if(x<=.095||y>=.207||(!sleeve&&y<=-.14))continue
   const s=sx<0?-1:1,{f,co,si}=lifts[sx<0?0:1]
   if(!f)continue
   const t=smoothstep(x,.105,.25)
   const u=smoothstep(-y,.012,sleeve?.078:.085)
   const weight=t+u*((sleeve?1:0)-t)
   if(!weight)continue
   const h=Math.max(0,(y-.015)/.192)
   const tail=(1-h)*(1-h),start=tail*(1+2*h)
   const dx=(x-ax)*start,dy=y<.015?y-ay:(.015-ay)*start+(y-.015)*tail
   // The cap arch fades with zero slope at both ends of the raglan.
   p.setXY(i,s*(x+weight*(dx*co-dy*si-travel*f*f*start)),
     y+weight*(dx*si+dy*co+.017*f*f*16*h*h*tail))
  }
  p.needsUpdate=true
  o.geometry.boundingSphere=null
 }
}

// Rigid distal branch of poseArms for separately instanced cuff hardware.
export function wrist(side){
 const f=lift(side),a=side*maxLift*f
 const x=side*ax,y=ay
 return new T.Matrix4().makeTranslation(x-side*travel*f*f,y,0)
  .multiply(new T.Matrix4().makeRotationZ(a)).multiply(new T.Matrix4().makeTranslation(-x,-y,0))
}

// Keep both cuffs inside the initial frame on phone and square displays.
export function armFrame(aspect,span,zoom){
 const q=Math.max(fit.L_lift,fit.R_lift)
 const width=.86+.59*Math.sin(maxLift*q)
 return 1+(1-smoothstep(zoom,1,2))*Math.max(0,width/(aspect*span)-1)
}
