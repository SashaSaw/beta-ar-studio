// Project stretch, second-neighbour curvature and nonlocal contact on the
// occupied skin of the wind lattice. All distances in metres.
export function drape(samples,S,W,H,d,v){
 const skin=[...samples.values()],edges=[],bends=[],near=new Map()
 for(const p of skin){
   p.free=.05+.95*Math.min(1,Math.abs(p.y-.18)*10+Math.max(0,Math.abs(p.x)-.18)*8)
   for(const k of [4,4*W,4*W*H]){
     const a=samples.get(p.id-k),b=samples.get(p.id+k)
     if(b)edges.push([p,b])
     if(a&&b)bends.push([a,p,b])
   }
 }
 function separate(a,b,rest,k){
   const i=a.id,j=b.id,x=a.x-b.x+d[i]-d[j],y=a.y-b.y+d[i+1]-d[j+1],z=a.z-b.z+d[i+2]-d[j+2]
   const r=Math.sqrt(x*x+y*y+z*z)||1e-6
   if(k===1&&r>=rest)return
   const f=k*(rest-r)/(r*(a.free+b.free))
   for(let l=0;l<3;l++){
     const delta=f*(l===0?x:l===1?y:z)
     d[i+l]+=delta*a.free;d[j+l]-=delta*b.free
   }
 }
 return h=>{
   near.clear()
   for(const a of skin){
     const i=a.id
     // Shoulder suspension and partial support from shell stiffness.
     v[i+1]-=h*9.81*a.free*.53
     const key=Math.floor((a.x+d[i])/S)+64*Math.floor((a.y+d[i+1])/S)+4096*Math.floor((a.z+d[i+2])/S)
     for(let x=-1;x<=1;x++)for(let y=-64;y<=64;y+=64)for(let z=-4096;z<=4096;z+=4096){
       for(let b=near.get(key+x+y+z);b;b=b.next){
         if((a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2>3.1*S*S)separate(a,b,.84*S,1)
       }
     }
     a.next=near.get(key);near.set(key,a)
   }
   for(const [a,b] of edges)separate(a,b,S,.32)
   for(const [a,p,b] of bends)for(let j=0;j<3;j++){
     const f=.036*(d[a.id+j]+d[b.id+j]-2*d[p.id+j])
     d[p.id+j]+=2*f*p.free;d[a.id+j]-=f*a.free;d[b.id+j]-=f*b.free
   }
 }
}
