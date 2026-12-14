import {CanvasTexture,SRGBColorSpace} from 'three'
import {rng} from '../vendor/paperkit-3d.js'

// Offstage scenery painted specifically for the low lens.
export function backdrop(dusk){
  const canvas=document.createElement('canvas'),w=canvas.width=2048,h=canvas.height=1152
  const g=canvas.getContext('2d'),random=rng(159)
  function fill(gradient,colors){
    for(const [t,c] of colors)gradient.addColorStop(t,c)
    g.fillStyle=gradient;g.fillRect(0,0,w,h)
  }
  if(!dusk){
    fill(g.createRadialGradient(1024,420,25,1024,420,1170),[[0,'#ffedcc'],[0.65,'#fbe1bf'],[1,'#e1bfa0']])
  }else{
    fill(g.createLinearGradient(0,0,0,h),[[0,'#925288'],[0.094,'#eb7774'],[0.167,'#ffb658'],[0.24,'#ffc990'],[0.45,'#a47083'],[1,'#684e66']])
    fill(g.createLinearGradient(0,35,1670,0),[[0,'#3d476cd9'],[0.7,'#88547c44'],[1,'#ff92441a']])
    const sx=1502,sy=148
    fill(g.createRadialGradient(sx,sy,36,sx,sy,578),[[0,'#ffe979'],[0.23,'#ff9d48e8'],[0.55,'#ff86557c'],[1,'#ff947000']])
    function oval(x,y,a,b,col){
      g.fillStyle=col;g.beginPath();g.ellipse(x,y,a,b,0,0,2*Math.PI);g.fill()
    }
    g.shadowColor='#fff088';g.shadowBlur=46
    oval(sx,sy,64,64,'#ffffe6')
    g.shadowBlur=0
    // Parallel, torn-edged wisps break up the sky above the ridge.
    for(const [x,y,s] of [[1580,119,0.85],[1143,64,1.13],[460,92,1.47],[1804,58,0.85],[804,157,0.8]]){
      for(let j=0;j<32;j++){
        const u=j/32
        oval(x+u*s*322,y-s*(Math.sin(u*6)+random())*6,s*(44+random()*31),s*(4+random()*8)*Math.sin(Math.PI*u),'#ffe2ad1b')
      }
    }
    for(let i=0;i<36;i++){
      const x=random()*w,y=random()*223-32
      if(x>1260&&x<1740&&y>73&&y<177)continue
      for(let j=0;j<11;j++){
        const f=Math.sin(j/11*Math.PI)
        oval(x+j*24,y-5*f+random()*4,30+random()*65,2+f*random()*22,i%3?'#ffb78924':'#9b64872c')
      }
    }
    for(let j=0;j<5;j++){
      g.beginPath();g.moveTo(-50,h)
      for(let x=-50;x<w+65;x+=24){
        const y=211+48*j+35*Math.sin(x*0.016+j*3)+26*Math.sin(x*0.006-j*1.21)+random()*12
        g.lineTo(x,y)
      }
      g.lineTo(w+60,h);g.closePath()
      g.fillStyle=['#ab506cbb','#925f79bb','#785470b5','#624862bc','#58425cc9'][j];g.fill()
    }
    fill(g.createRadialGradient(sx,sy,20,sx,sy,530),[[0,'#ffac4933'],[1,'#ff845300']])
  }
  const tex=new CanvasTexture(canvas)
  tex.colorSpace=SRGBColorSpace
  return tex
}
