import { group,ellipse,strip,card,folded,tau } from './geometry.js'
import { ground } from './planet.js'
import { leaf } from './foliage.js'
import { rng } from '../vendor/paperkit-3d.js'

function volcano(scene,paper,x,z,s,smoke) {
  const g=group(scene,x,ground(x,z),z)
  g.scale.setScalar(s)
  const rand=rng(721+Math.round(x*100))
  const panels=Array.from({length:10},(_,i)=>[i*tau/10,rand()*0.12,rand()*0.35])
  function rim(r,h,noise=0) {
    return panels.map(([a,w,t])=>{
      const radius=r*(1+w)
      return [radius*Math.sin(a),h+w*0.7-t*noise,radius*Math.cos(a),a,h]
    })
  }
  const base=rim(1.55,-0.39), fold=rim(0.91,0.65,0.5), lip=rim(0.49,1.8)
  const colors=['#926e60','#a78171','#b2947d','#876761']
  strip(g,[base,fold,lip],paper('#895344'))
  for(let i=0;i<10;i++){
    // Cut each trapezoid separately to leave an exposed folded seam.
    const segment=row=>[i,(i+1)%10].map((j,k)=>{
      const [a,b,c]=row[j]
      return [a*1.02,b,c*1.02,k,b]
    })
    const wall=[base,fold,lip].map(segment)
    strip(g,wall,paper(colors[i%4]),false)
    strip(g,wall.map((row,j)=>[row[0],[base,fold,lip][j][i]]),paper('#e3b182'),false)
    const band=wall[2].map(([u,v,w],k)=>{
      const depth=0.09+panels[(i+k)%10][2]
      return [u*(1+depth*0.72),v-depth,w*(1+depth*0.72),k,0]
    })
    strip(g,[band,wall[2]],paper(smoke?'#d78050':'#d49c72'),false)
  }
  strip(g,[rim(0.509,1.81),rim(0.414,1.8)],paper('#ffce8d'))
  strip(g,[rim(0.414,1.8),rim(0.36,1.46)],paper(smoke?'#ac4231':'#703b30'))
  folded(g,10,0.397,0.4,0.04,paper(smoke?'#ff8427':'#ad462f',smoke?0.68:0.12),0,1.66)
  if(!smoke)return
  const plume=group(g,0,1.54,0)
  plume.scale.setScalar(smoke)
  plume.rotation.x=-0.27
  card(plume,[[-0.02,0],[-0.12,0.5],[0.06,0.84],[0.22,0.78],[0.03,0.48],[0.05,0]],paper('#ffce92',0.22),0.04)
  for(const [i,[u,v,r]] of [[0,0.49,0.12],[0.1,0.7,0.17],[0,0.87,0.24],[0.24,1.04,0.27],[0.52,1.26,0.34],[0.96,1.35,0.4],[1.42,1.61,0.31]].entries()) {
    card(plume,ellipse(r*1.07,r,19),paper(i%2?'#f9dfbe':'#ffedce',0.17),0.04,u,v,0.064*i,paper('#f4bf8d'))
  }
}

function rose(scene,paper,x,z) {
  const g=group(scene,x,ground(x,z)-0.025,z)
  folded(g,7,0.035,0.051,1.03,paper('#526230'))
  leaf(g,paper,0.62,0.28,0.15,'#646f34')
  leaf(g,paper,0.56,3.1,0.29,'#6f7431')
  const bud=group(g,0,0.91)
  bud.rotation.x=0.21
  for(let layer=0;layer<4;layer++){
    const n=[6,5,4,3][layer],radius=[0.49,0.37,0.235,0.127][layer]
    for(let i=0;i<n;i++) {
      const petal=group(bud)
      petal.rotation.y=i*tau/n+layer*0.69
      function edge(t,d=0){
        return Array.from({length:15},(_,k)=>{
          const u=k/7-1,a=u*4.08/n
          const wave=0.092*(1-u*u)+0.016*Math.cos(7*u+layer)
          const y=(0.274+0.085*layer+wave)*t
          const r=radius*(0.25+0.75*t)+0.026*u*t+d
          return [r*Math.sin(a),y,r*Math.cos(a),r*a,y]
        })
      }
      const red=paper(['#d33b54','#ee5058','#bc253c','#e8534a'][layer])
      strip(petal,[edge(0),edge(0.62),edge(1)],red,false,true)
      strip(petal,[edge(1),edge(1,-0.016)],paper('#ff9575'),false)
      strip(petal,[edge(1,-0.016),edge(0,-0.016)],red,false,true)
    }
  }
  folded(bud,7,0.07,0.039,0.51,paper('#862032'))
}

export function landmarks(scene,paper) {
  volcano(scene,paper,0.5,-2.78,1.04,0.91)
  volcano(scene,paper,-2.70,-2.39,0.77,0.51)
  volcano(scene,paper,3.05,-1.15,0.67,0)
  rose(scene,paper,0.75,2.24)
}
