import * as T from 'three'
import {buds,peaks,rose,bank,ridge,footbridge,bridge,R,cx,cz} from './layout.js'
import {cross} from './folds.js'

// A small ground-space flood, rebuilt only after moving a cell or opening a fold.
// The print can reach the edges of props, but not cross a ridge or a river.
export function colourMemory(post,actor,state){
  const step=.18,n=2*Math.ceil((R+2)/step),data=new Uint8Array(n*n),pass=new Int8Array(n*n)
  const texture=new T.DataTexture(data,n,n,T.RedFormat)
  texture.magFilter=texture.minFilter=T.LinearFilter
  const u=post.grade.uniforms
  const spots=[...buds,...peaks,rose].map(([x,z],i)=>new T.Vector4(x,z,0,i<3?2.32:i<6?3.52:3.66))
  Object.assign(u,{reach:{value:texture},spots:{value:spots},fullInk:{value:0},paperSize:{value:n*step},mapCenter:{value:new T.Vector2(cx,cz)}})
  const close=(x,z,[a,b],w,h)=>Math.abs(x-a)<w&&Math.abs(z-b)<h
  let previous=-1,revision=-1
  post.grade.fragmentShader='uniform sampler2D reach; uniform vec4 spots[7]; uniform float fullInk,paperSize; uniform vec2 mapCenter;\n'+post.grade.fragmentShader.replace(
    'gl_FragColor = vec4( clamp( col, 0.0, 1.0 ), 1.0 );',`
    vec3 paperPoint=worldAt(vUv,rawDepth(vUv));
    float memory=fullInk;
    if(rawDepth(vUv)<.999999){
      vec2 p=paperPoint.xz;
      memory=max(memory,texture2D(reach,(p-mapCenter)/paperSize+.5).r);
      for(int i=0;i<7;i++){
        vec4 s=spots[i];
        memory=max(memory,s.z*(1.-smoothstep(.67*s.w,s.w,length(p-s.xy))));
      }
    }
    float light=dot(col,vec3(.26,.66,.08));
    vec3 fibre=vec3(1.045,1.,.963)*(.305+.73*light);
    gl_FragColor=vec4(clamp(mix(fibre,col,memory),0.,1.),1.);`)
  return (progress,full)=>{
    u.fullInk.value=full
    const {x,z}=actor.pos
    const start=Math.floor((x-cx)/step+n/2)+n*Math.floor((z-cz)/step+n/2)
    if(revision!==state.revision){pass.fill(0);revision=state.revision;previous=-1}
    const temp=(i,r)=>T.MathUtils.smoothstep(r-Math.hypot(x-spots[i].x,z-spots[i].y),0,.9)
    spots.forEach((s,i)=>{
      const nearby=i<3?(z>4.55&&x< -3.6&&z<9.1?temp(i,4.6):0):i<6?(state.roots>.98&&x< -2?temp(i,5.84):0):
        (state.wind>.98&&z<6.35&&x> -4.25?temp(i,3.5):0)
      s.z=Math.max(progress[i],nearby)
    })
    if(start===previous||full>=1)return
    previous=start
    data.fill(0)
    const queue=[start]
    data[start]=255
    for(let j=0;j<queue.length;j++){
      const k=queue[j]
      for(const q of [k-1,k+1,k-n,k+n,k-n-1,k+n+1,k+n-1,k-n+1]){
        if(data[q]||q<0||q>=data.length)continue
        const a=cx+(q%n+.5-n/2)*step,b=cz+(Math.floor(q/n)+.5-n/2)*step,d=Math.hypot(x-a,z-b)
        if(d>1.94)continue
        if(!pass[q])pass[q]=ridge(a,b)<0||cross(a,b,state)||
          (bank(a,b)<0&&!close(a,b,bridge,1.8,.67)&&!close(a,b,footbridge,.68,1.22))?-1:1
        if(pass[q]<0)continue
        data[q]=Math.max(1,Math.round(255*(1-T.MathUtils.smoothstep(d,.93,1.9))))
        queue.push(q)
      }
    }
    texture.needsUpdate=true
  }
}
