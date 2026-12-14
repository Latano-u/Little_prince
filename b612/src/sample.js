import {card,ellipse,group} from './geometry.js'

export function sample(scene,paper) {
  for(let i=0;i<3;i++) {
    const s=2.2-i*0.13
    card(scene,ellipse(s,s,17,i*0.13),paper(['#957468','#e6af7c','#b4b16d'][i]),0.055,0,-0.16+i*0.065,0,paper('#cc9259')).rotation.x=-Math.PI/2
  }
  for(let i=0;i<2;i++){
    const plant=group(scene,-0.24+0.4*i,0,-0.25+i*0.34)
    plant.rotation.y=0.4-i*0.85
    const leaf=[[-0.58,0],[-0.55,0.55],[-0.3,0.84],[0,0.93],[0.4,0.79],[0.55,0.51],[0.62,0]]
    card(plant,leaf,paper(i?'#908d45':'#687339'),0.038,0,0,0,paper('#e3bb75'))
    card(plant,[[0,0],[-0.24,0.43],[-0.23,0.6],[-0.05,0.52],[0,0.15],[0.21,0.43],[0.32,0.43],[0.29,0.31]],paper('#c8b557'),0.023,0,0,0.035)
  }
}
