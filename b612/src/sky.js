import { CanvasTexture, SRGBColorSpace } from 'three'
import { rng } from '../vendor/paperkit-3d.js'

// A separate painted cyclorama. Positions use fractions of the C01 frame.
export function sky() {
  const rand=rng(801)
  const canvas=document.createElement('canvas')
  canvas.width=1448
  canvas.height=1086
  const ctx=canvas.getContext('2d')
  const grad=ctx.createLinearGradient(0,0,440,1086)
  grad.addColorStop(0,'#343644')
  grad.addColorStop(0.55,'#383c4e')
  grad.addColorStop(1,'#423e51')
  ctx.fillStyle=grad
  ctx.fillRect(0,0,1448,1086)
  for(let i=0;i<2600;i++){
    ctx.globalAlpha=0.013*rand()
    ctx.fillStyle=rand()<0.5?'#17192d':'#9892aa'
    ctx.beginPath()
    ctx.arc(rand()*1448,rand()*1086,3+rand()*58,0,Math.PI*2)
    ctx.fill()
  }
  function star(x,y,r,alpha,round=false) {
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(rand()*0.9-0.45)
    ctx.globalAlpha=alpha
    ctx.fillStyle='#ffb96e'
    ctx.shadowColor='#ed9349'
    ctx.shadowBlur=r*0.42
    ctx.beginPath()
    if(round)ctx.arc(0,0,r,0,Math.PI*2)
    else for(let i=0;i<10;i++){
      const a=i*Math.PI/5, b=i%2?r*0.51:r
      ctx.lineTo(Math.sin(a)*b,-Math.cos(a)*b)
    }
    ctx.fill()
    ctx.restore()
  }
  for(let i=0;i<210;i++) star(rand()*1448,rand()*1086,rand()**3*6+1,0.08+0.65*rand(),true)
  for(const [x,y,r] of [[118,292,22],[385,103,27],[163,879,25],[1032,77,19],[1292,347,25],[1408,715,20],[87,428,14],[586,30,8]]) star(x,y,r,0.94)
  ctx.save()
  ctx.globalAlpha=0.93
  ctx.translate(1313,128)
  ctx.rotate(-0.43)
  ctx.lineWidth=12
  ctx.strokeStyle='#f8c58f'
  ctx.beginPath()
  ctx.ellipse(0,0,89,19,0,0,Math.PI*2)
  ctx.stroke()
  const moon=ctx.createLinearGradient(-25,-47,10,47)
  moon.addColorStop(0,'#ffdab1')
  moon.addColorStop(1,'#bc9276')
  ctx.fillStyle=moon
  ctx.beginPath()
  ctx.arc(0,0,50,0,Math.PI*2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(0,0,89,19,0,0,Math.PI)
  ctx.stroke()
  ctx.restore()
  // Defocused ornaments at opposite corners of the viewing window.
  ctx.filter='blur(10px)'
  for(const [x,y,r] of [[18,69,61],[99,31,29],[178,14,42],[270,-18,32],[1440,914,65],[1372,967,38],[1300,1027,47],[1240,1098,36]]){
    star(x,y,r,0.86)
    star(x+29,y+18,r*0.56,0.67,true)
  }
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace
  return texture
}
