import {group,strip,card,folded} from '../src/geometry.js'
import {spineRows,cuts,openedHeight} from './folds.js'
import {ground,buds,peaks,R,radial,shelves} from './layout.js'

// Strata along both faces of the crescent. The section over the return
// path concertinas into the soil as the last spread opens.
export function paperPasses(scene,paper){
  // The inner bank has stepped cut edges and a grass cap. Sample the
  // same relief as the feet of the pines, so the layers climb with the path.
  for(const {x,z,rx,rz,lift} of shelves){
    const ring=(r,h)=>Array.from({length:40},(_,i)=>{
      const a=i*Math.PI/20,u=x+rx*r*Math.cos(a),v=z+rz*r*Math.sin(a)
      return [u,ground(u,v)+h,v,u+.53*v,v+h]
    })
    let prev=ring(1,-.28)
    for(const [r,h,ink] of [[.98,.44,'#a76a46'],[.97,.69,'#d5925f'],[.93,.74,'#815134'],
      [.94,.91,'#edc48c'],[.96,.955,'#88613b'],[.96,1,'#d5b25c']]){
      const next=ring(r,h*lift)
      strip(scene,[prev,next],paper(ink))
      prev=next
    }
    const cap=strip(scene,[prev,...Array.from({length:10},(_,i)=>ring(.096*(9-i),lift))],paper('#a9ad53'))
    cap.userData.printShadow=true
  }
  const moving=[],rows=spineRows(),seam=group(scene)
  const inks=['#955f43','#b27d56','#d2a26e','#70442c','#e1c379','#a9ad53']
  const profile=[[-1,0],[-.94,.52],[-.88,.79],[-.92,.91],[-.89,.94],[-.91,1],[.91,1],[.89,.94],[.92,.91],[.88,.79],[.94,.52],[1,0]]
  // Keep the exact height fraction through strip triangulation. The top of a
  // slice is shared across its width, even where the bank slopes steeply.
  const drop=new Map()
  const vertexKey=(x,z)=>Math.fround(x)+','+Math.fround(z)
  const edge=rows.map(({x,z,nx,nz,y,base})=>profile.map(([w,t])=>{
    const a=x+w*nx,b=z+w*nz
    drop.set(vertexKey(a,b),t*(openedHeight(a,b,1)-y))
    return [a,(base-.85)*(1-t)+y*t,b,x+z*.41,y*t+w*.5]
  }))
  // Batch each stratum as a continuous band, including both end caps.
  for(let j=0;j<11;j++)strip(seam,edge.map(row=>row.slice(j,j+2)),paper(inks[Math.min(j,10-j)]),false)
  for(const i of [0,rows.length-1]){
    strip(seam,[edge[i].slice(0,6),edge[i].slice(6).reverse()],paper('#ba794b'),false)
  }
  const tufts=[]
  for(let i=1;i<rows.length;i+=3){
    const {x,z,y}=rows[i]
    const tuft=group(scene,x,y-.04,z)
    tufts.push(tuft)
    for(let n=-2;n<=2;n++){
      const leaf=card(tuft,[[-.068,0],[.072,0],[.085,.18],[0,.32],[-.08,.16]],paper(n%2?'#828637':'#c6bd52'),.019)
      leaf.rotation.set(.2*n,i*.36,-n*.47)
    }
  }
  // Scalloped silhouettes on the inside lip break up the long straight cut.
  // These fold with the grass, outside the returning player's walking lane.
  for(const [x,z,size,yaw] of [[-.36,6.52,1.52,0],[-1.07,6.63,1.12,.18],
    [-1.85,6.73,.84,.28],[-2.65,6.36,.67,.35],[-3.34,6.12,.82,.56],[-4.87,5.73,.85,.75],[-4.86,4.9,.69,1.3],[-4.93,3.7,.72,1.5]]){
    const tuft=group(scene,x,openedHeight(x,z,0)-.04,z)
    tuft.rotation.y=yaw
    tufts.push(tuft)
    for(let i=-2;i<=2;i++){
      const leaf=card(tuft,[[-.18,-.19],[.18,-.19],[.27,.53],[.24,.82],[.14,.97],
        [0,1],[-.14,.96],[-.26,.79],[-.26,.54]],paper(['#797731','#a59d41','#b7ad54'][Math.abs(i)]),.042)
      leaf.scale.setScalar(size*(1-.12*Math.abs(i)))
      leaf.rotation.z=i*.38
      leaf.position.z=-.057*Math.abs(i)
    }
  }
  // Lower the folds continuously, including their cut edges. Bend each
  // layer onto the same soil used by walking and camera probes.
  const panels=seam.children.filter(m=>m.isMesh).map(m=>{
    const p=m.geometry.attributes.position
    const rest=p.array.slice(),fall=[]
    for(let j=0;j<p.count;j++){
      fall.push(drop.get(vertexKey(p.getX(j),p.getZ(j))))
    }
    return {m,p,rest,fall}
  })
  let amount=-1
  for(const {key,a,b,opening} of cuts){
    const h=a[1]===b[1],lo=h?a[0]:a[1],hi=h?b[0]:b[1]
    for(const [l,r,open] of [[lo,opening[0],false],[...opening,true],[opening[1],hi,false]]){
      const count=Math.ceil((r-l)/.44),w=(r-l)/count
      for(let i=0;i<count;i++){
        const k=l+(i+.5)*w,x=h?k:a[0],z=h?a[1]:k
        if(radial(x,z)>R-.07)continue
        const g=group(scene,x,ground(x,z)-.06,z)
        g.rotation.y=h?0:-Math.PI/2
        if(!open){
          g.rotation.y+=Math.sin(k)*.65
          const height=.53+.14*Math.cos(k*2.4)
          folded(g,6,.34,.48,height+.48,paper('#bc865a'),0,-.48)
          folded(g,6,.32,.37,.12,paper('#abb35d'),0,height)
        }else{
          const joint=group(g),length=(key==='pasture'?.86:1.13)+.16*Math.sin(i*2.33)
          const leaf=card(joint,[[-w*.68,0],[w*.66,0],[w*.71,length*.62],[.04,length],[-w*.62,length*.74]],
            paper(key!=='roots'?(i%2?'#959645':'#c7b554'):(i%2?'#d39a57':'#edbf80')),.059)
          card(leaf,[[-.019,0],[.019,0],[.025,length*.88]],paper('#f8db98'),.014,0,0,.034)
          moving.push({key,joint,i})
        }
      }
    }
  }
  const creases=buds.map(([x,z],i)=>{
    const g=group(scene,x,ground(x,z)+.043,z)
    g.rotation.y=[.18,0,1.1][i]
    for(const sign of [-1,1]){
      const flap=card(g,[[-.32,0],[.35,0],[.26,.51],[-.26,.56]],paper('#efbf83'),.026,0,0,.48)
      flap.rotation.x=sign*1.57
    }
    return g
  })
  const ash=peaks.map(([x,z,s])=>Array.from({length:6},(_,i)=>{
    const a=1.047*i
    return folded(scene,6,.086*s,.145*s,.16*s,paper('#806156'),x+.45*s*Math.sin(a),ground(x,z)+1.98*s,z+.45*s*Math.cos(a))
  }))
  let last=''
  return (state,progress)=>{
    const pose=[state.roots,state.wind,state.shortcut,state.pasture,...progress].join()
    if(pose===last)return false
    last=pose
    if(amount!==state.shortcut){
      amount=state.shortcut
      for(const tuft of tufts){
        const {x,z}=tuft.position
        tuft.position.y=openedHeight(x,z,amount)-.04
        tuft.rotation.x=amount*(z>5.9?1.52:.18)
        tuft.scale.y=1-amount*(z>4.55?.89:.14)
      }
      for(const {m,p,rest,fall} of panels){
        for(let j=0;j<p.count;j++)p.setY(j,rest[3*j+1]+amount*fall[j])
        p.needsUpdate=true
        m.geometry.computeVertexNormals()
        m.geometry.computeBoundingSphere()
      }
    }
    for(const {joint,key,i} of moving){
      const t=state[key]
      joint.rotation.x=.19+.05*Math.sin(i)+t*1.53+Math.sin(3*Math.PI*t)*.12
    }
    creases.forEach((g,i)=>g.children.forEach((leaf,n)=>{
      const angle=(1-progress[i])*.37
      leaf.position.y=.51*Math.sin(angle)-.14*progress[i]
      leaf.rotation.x=(n?1:-1)*(Math.PI/2+angle)
    }))
    ash.forEach((pieces,j)=>pieces.forEach((m,i)=>{
      const t=Math.min(1,Math.max(0,progress[j+3]*2-i/5))
      m.rotation.z=t*2
      m.position.y=ground(...peaks[j])+(1.98-t*.62)*peaks[j][2]
    }))
    return true
  }
}
