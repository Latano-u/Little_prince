import {tuning} from './config.js'

export function bindInput(canvas,actions){
  const keys=new Set(),cfg=tuning.input
  let drag=null,middle=null
  function clear(){keys.clear();drag=null;middle=null}
  window.addEventListener('blur',clear)
  document.addEventListener('visibilitychange',clear)
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(['KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
      keys.add(e.code);e.preventDefault()
    }else if(!e.repeat)actions.key(e)
  })
  window.addEventListener('keyup',e=>{
    keys.delete(e.code)
    if(e.code==='KeyE')actions.release()
  })
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('auxclick',e=>e.preventDefault())
  canvas.addEventListener('pointerdown',e=>{
    e.preventDefault()
    if(e.button===1){
      if(middle&&e.timeStamp-middle.timeStamp<cfg.doubleMs&&
        Math.hypot(e.clientX-middle.clientX,e.clientY-middle.clientY)<cfg.slop){
        actions.reset();middle=null
      }else middle=e
      return
    }
    if(drag)return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,
      orbit:e.button===2||!actions.playing()||e.pointerType==='touch',moved:false}
  })
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<cfg.slop)return
    drag.moved=true
    if(drag.orbit)actions.rotate(dx-drag.dx,dy-drag.dy)
    drag.dx=dx;drag.dy=dy
  })
  canvas.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return
    if(!drag.moved&&e.button===0&&actions.playing())actions.click(e.clientX,e.clientY)
    drag=null
  })
  canvas.addEventListener('lostpointercapture',()=>{drag=null})
  canvas.addEventListener('dblclick',e=>{if(!actions.playing()&&e.button===0)actions.reset()})
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    actions.zoom(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1))
  },{passive:false})
  return {clear,axes:()=>({x:Number(keys.has('KeyD'))-Number(keys.has('KeyA')),
    z:Number(keys.has('KeyS'))-Number(keys.has('KeyW'))})}
}
