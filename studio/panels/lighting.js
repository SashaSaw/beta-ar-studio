import * as T from 'three'

// Render the cards once into a prefiltered studio panorama. Narrow strips
// describe the curves of the metalwork, broad panels fill the ripstop.
function reflections(renderer){
 const stage=new T.Scene(),plane=new T.PlaneGeometry()
 stage.background=new T.Color(.084,.087,.092)
 function card(x,y,z,w,h,colour,power){
  const material=new T.MeshBasicMaterial({color:new T.Color(colour).multiplyScalar(power)})
  const panel=new T.Mesh(plane,material)
  panel.scale.set(w,h,1);panel.position.set(x,y,z);panel.lookAt(0,0,0)
  stage.add(panel)
 }
 card(-1.7,1.45,2,2.25,3.1,0xfff7ec,1.65)
 card(2.55,.45,1.65,1.15,3.6,0xe2edff,1.08)
 card(2.1,1.15,-2,.75,3.3,0xddeaff,2.1)
 card(-2.2,.15,-1.8,1.4,3.35,0xfff8ef,1.12)
 card(0,3,-.55,3.4,1.45,0xfcfdff,1.18)
 card(0,-2.9,.15,6,5,0xffeedc,.36)
 const generator=new T.PMREMGenerator(renderer)
 const map=generator.fromScene(stage,.035)
 for(const panel of stage.children)panel.material.dispose()
 plane.dispose();generator.dispose()
 return map.texture
}
export function studio(renderer,scene){
 scene.environment=reflections(renderer)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 const key=new T.DirectionalLight(0xfff7ed,1.61)
 key.position.set(-1.7,2.1,2)
 key.castShadow=true
 Object.assign(key.shadow.camera,{left:-.73,right:.73,bottom:-.73,top:.73,near:2.22,far:4.52})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.mapSize.set(1536,1536)
 key.shadow.normalBias=.00087;key.shadow.bias=-.000105;key.shadow.radius=4.2
 const rim=new T.DirectionalLight(0xdceaff,.92)
 rim.position.set(2.1,1.15,-2)
 scene.add(key,rim,new T.HemisphereLight(0xf5f9ff,0xffe5cb,.36))
 // White shadow coverage is composited against the cyclorama in the final pass.
 const floor=new T.Mesh(new T.PlaneGeometry(5,4),new T.ShadowMaterial({color:0xffffff,opacity:.2,depthWrite:false}))
 floor.receiveShadow=true;floor.rotation.x=-Math.PI/2+.16;floor.position.y=-.464
 scene.add(floor)
 return floor
}
