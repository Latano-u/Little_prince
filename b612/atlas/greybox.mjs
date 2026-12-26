import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {prince,rose,ground,crest,ridge,bridge,seat} from './layout.js'
import {makeWorld} from './world.js'
import {navigatorFor} from './navigation.js'
import {closedState} from './folds.js'
export function walk(layout=[]){
  const state=closedState(),world=makeWorld(layout,undefined,state),plan=navigatorFor(world)
  const p=new Vector3(prince[0],0,prince[1])
  const path=([x,z])=>plan(p,{x,z})
  function go(dest){
    const route=path(dest)
    assert(route.length,'No route '+JSON.stringify([p.x,p.z,dest,world.blocked(...dest)]))
    for(const q of route){
      const n=Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/.024)
      for(let i=n;i;i--)world.move(p,(q.x-p.x)/i,(q.z-p.z)/i)
      assert(Math.hypot(q.x-p.x,q.z-p.z)<.01,'stuck '+JSON.stringify(q))
    }
  }
  function open(key){state[key]=1;state.revision++}
  for(const point of [seat,bridge,[-7.36,3.18],[3.46,1.89]])assert(!path(point).length,'bypass '+point)
  for(const q of [[-3,8.46],[-4.37,8.14],[-6.32,7.78],[-8.39,6.13]])go(q)
  state.removed.fill(true);open('roots')
  for(const q of [[-7.36,3.18],[-6,-2.6],[-3.65,-5.83]])go(q)
  assert(!path(seat).length,'pass bypass')
  open('wind')
  for(const q of [[.73,-4.76],[.36,-1.44],[-1.62,2.9],seat])go(q)
  assert(!path([3.46,1.89]).length,'pasture bypass')
  open('shortcut');open('pasture')
  assert(path([-3,8.5]).length===1)
  go([-3,8.5]);go([3.46,1.89])
  console.log('Walked valley, three peaks, pass, garden, shortcut and pasture')
  for(const [x,z] of [prince,[-3,8.46],[-8.39,6.13],[-7.36,3.18],[-6,-2.6],[-3.65,-5.83]]){
    const blocked=Array.from({length:99},(_,i)=>(i+1)/100).some(t=>{
      const a=x+(rose[0]-x)*t,b=z+(rose[1]-z)*t
      return ridge(a,b)<-.15&&crest(a,b)>(ground(x,z)+1.75)*(1-t)+1.4*t
    })
    assert(blocked,'rose visible from '+[x,z])
  }
  console.log('Six eye-level rose sightlines blocked')
}
if(process.argv[1].endsWith('greybox.mjs'))walk()
