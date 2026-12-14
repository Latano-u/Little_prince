// Units match exported GLBs. Lay the bank out on a 3 x 3 grid.
export const layout=[]
for(let z=-6;z<=6;z+=3)for(let x=-6;x<=6;x+=3){
  let id='field',turn=0
  if(x===0&&z<3)id='stream'
  else if(z===3&&x===0){id='stream-elbow';turn=2}
  else if(z===3&&x<0){id='stream';turn=1}
  else if(z===0){id='path';turn=1}
  else if(z===6&&x!==0||z===3&&x===3)id='meadow'
  layout.push([id,x,z,turn*Math.PI/2])
}
layout.push(['bridge',0,0,0,-0.146],['cottage',-4.31,-3.68],['tower',3.61,-4.356],
  ['tree-gold',6.26,-1.993],['fir-small',-6.81,-6.657],['tree-green',-5.45,5.51],
  ['well',5.62,2.59],['sign',2.34,1.044],['lamp',-2.364,-0.966],['barrel',-5.6,-1.256],
  ['fence',3.48,5.94],['fence-corner',5.73,5.94],['lamb',3.41,3.214,1.12],['lamb',5,4.581,-0.643],
  ['prince',-2.61,0,0.691],['rose',-1.734,1.669],['haycart',-4.674,1.044,0.067],
  ['bush-amber',2.06,-2.73],['bush-green',-1.467,-4.15],['garden',0,5.68],
  ['outcrop',1.715,-5.496],['reed',0.923,-1.463],['reed',-3.64,3.905],
  ['wildflowers',-3.223,5.742],['poppy',-1.682,-1.78],['starflower',4.04,1.022],
  ['fir',-1.703,-6.3],['fir-small',1.316,-6.276],['flower-rock',1.153,2.332])
