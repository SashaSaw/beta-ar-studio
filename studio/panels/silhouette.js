// A small allowance at the inner elbow prevents the bent forearm and
// underarm extension from entering the side of the torso in the rest pose.
// Use the same function on the sleeve panels, seam guides and wrist details.
export function shapeSleeve(o){
 if(!/^[LR]_(outer|rear)_/.test(o.name))return
 const p=o.geometry.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),s=x<0?-1:1
  const ease=Math.exp(-(((y+(s<0?.107:.136))/.066)**2)-((Math.abs(x)-.164)/.078)**2)
  const spike=Math.exp(-(((y+.114)/.019)**2)-((Math.abs(x)-.161)/.042)**2)
  if(y<-.012)p.setX(i,x+s*((s<0?.018:.006)*ease+(s<0?.004:0)*spike)*Math.min(1,(-y-.012)/.048))
 }
 p.needsUpdate=true
}
