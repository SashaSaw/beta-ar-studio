import * as T from 'three'
import {fit,control} from './fit'

for(const [id,label] of [['L_lift','Left sleeve lift'],['R_lift','Right sleeve lift']]){
 fit[id]=0
 control(id,label)
}

const {smoothstep}=T.MathUtils
const maxLift=72*Math.PI/180
const ax=.194,ay=.093
const lift=s=>s<0?fit.L_lift:fit.R_lift

// Rotate the shoulder progressively across the raglan, carrying the side seam
// with it. Below the junction the two branches have separate falloffs. The
// wrist and forearm follow a rigid transform, preserving cuff circumference.
export function changedArms(model,rig){
 return rig.leftLift!==fit.L_lift||rig.rightLift!==fit.R_lift
}
export function poseArms(model,rig,movingOnly=false){
 rig.leftLift=fit.L_lift;rig.rightLift=fit.R_lift
 if(!(fit.L_lift||fit.R_lift))return
 for(const {o,p,move} of rig.parts){
  if(movingOnly&&!move)continue
  if(/^[LR]_vent_/.test(o.name))continue
  const sleeve=/^[LR]_(outer|rear)_/.test(o.name)
  for(let i=0;i<p.count;i++){
   const sx=p.getX(i),y=p.getY(i),x=Math.abs(sx)
   if(x<=.105||y>=.202||(!sleeve&&y<=-.16))continue
   const s=sx<0?-1:1,f=lift(s)
   if(!f)continue
   const distal=smoothstep(-y,.011,.16)
   const shoulder=smoothstep(x,.134,.249)*(1-.78*smoothstep(y,.027,.162))
   const weight=(shoulder*(1-distal)+(sleeve?distal:0))*(1-smoothstep(y,.169,.202))
   const angle=maxLift*f*weight,co=Math.cos(angle),si=Math.sin(angle)
   const pull=sleeve?distal:0
   const rise=.012*f*f*smoothstep(x,.118,.17)*(1-smoothstep(x,.18,.225))*smoothstep(y,.06,.15)*(1-smoothstep(y,.171,.202))
   const reach=ax+(x-ax)*co-(y-ay)*si-.03*pull*f*f
   const support=.052*f*f*smoothstep(reach,.14,.235)*(1-smoothstep(reach,.235,.34))
   p.setXY(i,s*reach,
     ay+(x-ax)*si+(y-ay)*co+rise+support-.005*pull*f*f)
  }
  p.needsUpdate=true
  o.geometry.boundingSphere=null
 }
}

// Rigid distal branch of poseArms for separately instanced cuff hardware.
export function wrist(side){
 const f=lift(side),a=side*maxLift*f
 const x=side*ax,y=ay
 return new T.Matrix4().makeTranslation(x-side*.03*f*f,y-.005*f*f,0)
  .multiply(new T.Matrix4().makeRotationZ(a)).multiply(new T.Matrix4().makeTranslation(-x,-y,0))
}

// Keep both cuffs inside the initial frame on phone and square displays.
export function armFrame(aspect,span,zoom){
 const q=Math.max(fit.L_lift,fit.R_lift)
 const width=.86+.59*Math.sin(maxLift*q)
 return 1+(1-smoothstep(zoom,1,2))*Math.max(0,width/(aspect*span)-1)
}
