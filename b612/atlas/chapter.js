import {buds,peaks,rose,seat,prince} from './layout.js'
import {closedState} from './folds.js'
import {MathUtils} from 'three'

export const chapterConfig={saveKey:'B612.chapter01.v1',pull:1.2,sweep:1.8,watch:5,restore:3.2,
  ranges:[1.92,1.92,1.92,3.2,3.48,3.6,2.64]}
const cfg=chapterConfig,targets=[...buds,...peaks,rose]
const choices=['我去清理猴面包树和火山了。','我在看看这颗星球。','我现在想在这里陪你一会儿。']
const replies=['你的袖口还沾着灰呢。坐一会儿吧。','那你也看见我了吗？','好。陪我等太阳落下去吧。']
export function chapter(){
  const state=closedState()
  let saved
  try{saved=JSON.parse(localStorage.getItem(cfg.saveKey))}catch{}
  const done=targets.map((_,i)=>saved?.done?.[i]===true)
  const all=i=>done.slice(i,i+3).every(Boolean)
  const complete=()=>done.every(Boolean)
  state.removed=done.slice(0,3)
  state.roots=+all(0)
  state.wind=+(all(0)&&all(3))
  const start=Array.isArray(saved?.pos)&&saved.pos.length===2&&saved.pos.every(Number.isFinite)?saved.pos:prince
  const progress=done.map(Number)
  const ch={state,done,start,progress,unlocked:complete()&&saved?.unlocked===true,
    dialogue:0,held:false,active:-1,sitting:false,full:+complete(),dusk:0,choice:-1}
  ch.dusk=state.shortcut=state.pasture=+ch.unlocked
  let actor,rig,watch=0,hold=-1,message='',timer=0,last='',lastSave=0
  const dist=([x,z])=>Math.hypot(x-actor.pos.x,z-actor.pos.z)
  const panel=document.querySelector('#story')
  const tell=(s,t=3)=>{message=s;timer=t}
  let restarting=false
  const save=()=>{
    // Reload also fires pagehide. Never write the discarded run back.
    if(restarting)return
    try{localStorage.setItem(cfg.saveKey,JSON.stringify({done,pos:[actor.pos.x,actor.pos.z],yaw:actor.yaw,unlocked:ch.unlocked}))}
    catch{tell('当前浏览器无法保存进度')}
  }
  ch.restart=()=>{
    try{localStorage.removeItem(cfg.saveKey)}
    catch{return false}
    restarting=true
    location.reload()
    return true
  }
  ch.attach=(a,r)=>{
    actor=a;rig=r
    if(!actor.world.blocked(...start)){
      actor.pos.set(start[0],actor.world.height(...start),start[1])
      if(Number.isFinite(saved?.yaw))actor.yaw=saved.yaw
      rig.play=rig.standard();rig.current=rig.play;rig.update(0)
    }
    window.addEventListener('pagehide',save)
    window.addEventListener('blur',()=>ch.release())
    if(complete()&&!ch.unlocked)tell('玫瑰身旁还有一处空地。',4)
  }
  function eligible(i){
    return !done[i]&&(i<3||i<6&&state.roots>=.98||i===6&&state.wind>=.98)
  }
  function nearby(){
    let result=-1,best=Infinity
    targets.forEach((p,i)=>{
      if(i===6&&(actor.pos.z>6.35||actor.pos.x< -4.25))return
      const d=dist(p)
      if(eligible(i)&&d<cfg.ranges[i]&&d<best){best=d;result=i}
    })
    return result
  }
  function finish(i){
    if(!eligible(i))return
    done[i]=true
    if(i<3){state.removed[i]=true;state.revision++}
    if(i===6)tell('一起看日落吧。到花台西南侧坐下。',5)
    else if(i<3&&all(0))tell('脚下的纸路平了。')
    else if(i>=3&&all(3))tell('风吹开了山口的纸叶。')
    save()
  }
  ch.stand=()=>{
    if(rig.transition?.kind==='watch')rig.rotate(0,0)
    const leaving=ch.sitting
    actor.stop();ch.sitting=false;watch=0;ch.dialogue=0;ch.release()
    if(leaving&&!ch.unlocked)tell('随时可以再坐下。')
  }
  ch.press=()=>{
    if(!rig.playing||rig.switching)return
    if(ch.sitting){ch.stand();return}
    if(ch.dialogue===2){ch.dialogue=0;finish(6);return}
    if(ch.dialogue)return
    const i=nearby()
    if(i===6){actor.stop();ch.dialogue=1;return}
    if(i>=0){actor.stop();ch.held=true;hold=i;return}
    if(complete()&&dist(seat)<1.08){
      actor.stop()
      ch.sitting=dist(seat)<.06||actor.goTo({x:seat[0],z:seat[1]})
      watch=0;timer=0
    }
  }
  ch.reply=i=>{
    if(ch.dialogue!==1||i<0||i>2)return
    ch.choice=i;ch.dialogue=2
  }
  ch.release=()=>{ch.held=false;hold=-1}
  ch.update=(dt,axes)=>{
    if(!rig.playing){panel.textContent=last='';return}
    if(axes.x||axes.z){
      if(ch.sitting||ch.dialogue)ch.stand()
      ch.release()
    }
    const i=ch.active=nearby()
    if(i!==hold)ch.release()
    progress.forEach((p,j)=>{
      if(done[j])progress[j]=Math.min(1,p+dt*1.7)
      else if(j===hold){
        progress[j]=Math.min(1,p+dt/(j<3?cfg.pull:cfg.sweep))
        if(progress[j]>=1){finish(j);ch.release()}
      }else progress[j]=Math.max(0,p-dt*2)
    })
    if(ch.sitting&&!actor.path.length&&dist(seat)>.1)ch.stand()
    const sit=ch.sitting&&!actor.path.length
    actor.seated=MathUtils.damp(actor.seated||0,+sit,6,dt)
    if(sit){
      const delta=Math.PI-.98-actor.yaw
      actor.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-6*dt))
      watch+=dt
      if(watch>=cfg.watch&&!ch.unlocked){ch.unlocked=true;save();tell('V　看一看整颗星球',5)}
    }
    for(const [key,ready] of [['roots',all(0)],['wind',all(0)&&all(3)],['shortcut',sit||ch.unlocked],['pasture',ch.unlocked]]){
      const before=state[key]
      // Keep the passage closed to walking until the shared viewing time
      // has elapsed, even if the player stands mid-unfold.
      const limit=key==='shortcut'&&!ch.unlocked?.96:1
      state[key]=MathUtils.clamp(before+(ready?dt:-dt)*.89,0,limit)
      if((before>=.98)!==(state[key]>=.98))state.revision++
    }
    ch.full=Math.min(1,ch.full+(complete()?dt/cfg.restore:0))
    ch.dusk=MathUtils.clamp(ch.dusk+(sit||ch.unlocked?dt:-dt)/3.6,0,1)
    if((lastSave+=dt)>3){save();lastSave=0}
    timer-=dt
    const {x,z}=actor.pos
    let text=''
    if(ch.dialogue===1)text='你刚才去了哪里？'+choices.map((s,j)=>'<button data-choice="'+j+'">'+(j+1)+'　'+s+'</button>').join('')
    else if(ch.dialogue===2)text=replies[ch.choice]+'　 E　回应'
    else if(ch.sitting)text=timer>0?message:'F　望向落日　　　 E　起身'
    else if(i>=0&&i<6)text='按住 E　'+(i<3?'拔起幼苗':'清扫火山口')+'<i style="width:'+Math.round(progress[i]*100)+'%"></i>'
    else if(i===6)text='E　听玫瑰说话'
    else if(timer>0)text=message
    else if(complete()&&dist(seat)<1.08)text='E　坐下看日落'
    else if(!all(0)&&z<5.84&&x< -6)text='还有幼苗的根顶着纸路。'
    else if(!all(3)&&x> -3.46&&z< -5)text='山口的风还在等，三座火山都要清扫。'
    else if(!ch.unlocked&&dist([2.49,1.96])<1.4)text='等到日落，桥边的纸叶才会展开。'
    else if(complete()&&!ch.unlocked&&dist(rose)<4)text='绕到花台西南侧的草地上。'
    if(last!==text){panel.innerHTML=text;last=text}
  }
  panel.onclick=e=>{if(e.target.dataset.choice!=null)ch.reply(+e.target.dataset.choice)}
  return ch
}
