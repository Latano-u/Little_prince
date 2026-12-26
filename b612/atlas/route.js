import * as T from 'three'
import {trails,bridge,footbridge} from './layout.js'

// Keep the itinerary in world space so it follows the paper relief during orbit.
export function itinerary(world){
  const marks=new T.Group()
  const stops=[]
  for(const [i,ps] of trails.entries()){
    for(const [x,z] of ps){
      if(world.blocked(x,z))continue
      stops.push([x,world.height(x,z)+0.084,z,i>=2])
    }
  }
  if(world.state.shortcut===1){
    for(let z=5.8;z<8.5;z+=.29)stops.push([-3,world.height(-3,z)+.084,z,true])
  }
  for(let j=-4;j<=4;j++){
    const t=j/4
    stops.push([bridge[0]+1.36*t,0.63-0.35*t*t,bridge[1],false])
  }
  for(let j=-3;j<=3;j++){
    const t=j/3
    stops.push([footbridge[0],0.11-0.093*t*t,footbridge[1]+0.866*t,false])
  }
  for(const outline of [true,false]){
    const dots=new T.InstancedMesh(new T.SphereGeometry(1,9,6),
      new T.MeshBasicMaterial({color:outline?'#763921':'#ffe69a'}),stops.length)
    stops.forEach(([x,y,z,minor],i)=>{
      const r=(minor?0.72:1)*(outline?0.102:0.064)
      dots.setMatrixAt(i,new T.Matrix4().makeScale(r,0.024,r).setPosition(x,y+(outline?0:0.029),z))
    })
    marks.add(dots)
  }
  return marks
}
