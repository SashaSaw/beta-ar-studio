import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
export function studio(renderer,scene){
 const room=new RoomEnvironment(),generator=new T.PMREMGenerator(renderer)
 const map=generator.fromScene(room,.045)
 scene.environment=map.texture;scene.environmentIntensity=.205
 room.dispose();generator.dispose()
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 const source=(x,y,z,intensity,color)=>{
  const l=new T.DirectionalLight(color,intensity)
  l.position.set(x,y,z);scene.add(l);return l
 }
 const key=source(-1.25,2.35,1.6,2.02,0xfff3de)
 key.castShadow=true
 Object.assign(key.shadow.camera,{left:-.69,right:.69,bottom:-.69,top:.69,near:.3,far:6})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.mapSize.set(1536,1536)
 key.shadow.normalBias=.0017;key.shadow.bias=-.00012;key.shadow.radius=7
 source(1.2,1,-1.7,1.55,0xd2e5ff)
 source(-2,.1,-2,1.1,0xfff5e4)
 scene.add(new T.HemisphereLight(0xfff9f0,0xffddc2,.51))
 // White shadow coverage is composited against the cyclorama in the final pass.
 const floor=new T.Mesh(new T.PlaneGeometry(5,4),new T.ShadowMaterial({color:0xffffff,opacity:.23,depthWrite:false}))
 floor.receiveShadow=true;floor.rotation.x=-Math.PI/2+.16;floor.position.y=-.464
 scene.add(floor)
 return floor
}
