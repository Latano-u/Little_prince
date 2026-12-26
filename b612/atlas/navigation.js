import {R,cx,cz} from './layout.js'
import {tuning} from './config.js'

// Cache visited grid cells across clicks. Test edges as well as nodes so a
// diagonal cannot squeeze between a bridge post and a cut bank.
export function navigatorFor(world){
  const {cell,sampleStep}=tuning.navigation
  const half=Math.ceil(R/cell),size=2*half+1
  const index=(x,z)=>Math.round((x-cx)/cell)+half+(Math.round((z-cz)/cell)+half)*size
  const point=id=>({x:cx+(id%size-half)*cell,z:cz+(Math.floor(id/size)-half)*cell})
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  let revision=-1
  const valid=new Int8Array(size*size)
  function clear(a,b){
    const steps=Math.max(1,Math.ceil(distance(a,b)/sampleStep))
    for(let i=1;i<=steps;i++){
      const t=i/steps
      if(world.blocked(a.x+t*(b.x-a.x),a.z+t*(b.z-a.z)))return false
    }
    return true
  }
  function nearest(p){
    const center=index(p.x,p.z)
    let best=-1,d=Infinity
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const id=center+i+j*size,q=point(id)
      if(distance(q,p)<d&&clear(p,q)){best=id;d=distance(q,p)}
    }
    return best
  }
  return (start,goal)=>{
    if(revision!==world.state.revision){valid.fill(0);revision=world.state.revision}
    if(world.blocked(goal.x,goal.z))return []
    if(clear(start,goal))return [goal]
    const from=nearest(start),to=nearest(goal)
    if(from<0||to<0)return []
    const parent=new Int32Array(valid.length).fill(-1)
    const cost=new Float64Array(valid.length).fill(Infinity)
    const closed=new Uint8Array(valid.length),open=new Set([from])
    const priority=new Float64Array(valid.length)
    cost[from]=0
    while(open.size){
      let id
      for(const k of open)if(id===undefined||priority[k]<priority[id])id=k
      if(id===to){
        const path=[goal]
        for(let k=id;k!==-1;k=parent[k])path.push(point(k))
        path.push(start)
        const result=[]
        for(let i=path.length-1;i>0;){
          let j=0
          while(j<i-1&&!clear(path[i],path[j]))j++
          result.push(path[j]);i=j
        }
        return result
      }
      open.delete(id)
      closed[id]=1
      const a=point(id)
      for(const off of [1,-1,size,-size,size+1,size-1,1-size,-1-size]){
        const k=id+off
        if(closed[k]||valid[k]<0)continue
        const b=point(k),g=cost[id]+distance(a,b)
        if(g>=cost[k])continue
        if(!valid[k])valid[k]=world.blocked(b.x,b.z)?-1:1
        if(valid[k]<0||!clear(a,b))continue
        parent[k]=id
        cost[k]=g
        priority[k]=g+distance(b,point(to))
        open.add(k)
      }
    }
    return []
  }
}
