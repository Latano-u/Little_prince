import * as T from 'three'

export const tau = 2*Math.PI
export function group(parent,x=0,y=0,z=0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  return g
}

export function mesh(parent, geo, mat, x=0,y=0,z=0) {
  const m = new T.Mesh(geo,mat)
  parent.add(m)
  m.position.set(x,y,z)
  m.castShadow = m.receiveShadow = true
  return m
}

export function ellipse(rx,ry,n=20,phase=0) {
  return Array.from({length:n},(_,i)=>[rx*Math.cos(tau*i/n+phase),ry*Math.sin(tau*i/n+phase)])
}

// Extrude a silhouette in local XY. The short bevel catches the key on the cut.
export function card(parent,points,mat,d=0.03,x=0,y=0,z=0,core=mat) {
  const shape = new T.Shape(points.map(p=>new T.Vector2(...p)))
  const b = Math.min(d*0.23,0.009)
  const geo = new T.ExtrudeGeometry(shape,{
    depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:1
  })
  geo.translate(0,0,b-d/2)
  return mesh(parent,geo,[mat,core],x,y,z)
}

// Build connected rings, including open strips, from 3D vertices with local print coordinates.
export function strip(parent,rows,mat,closed=true,smooth=false) {
  const pos=[], uv=[], index=[]
  const n=rows[0].length
  rows.forEach((row,j)=>row.forEach(([x,y,z,u,v],i)=>{
    pos.push(x,y,z)
    uv.push(u ?? x, v ?? y)
    if (!j || (!closed && !i)) return
    const a=j*n+i, b=j*n+(i+n-1)%n
    index.push(b-n,a-n,a,b-n,a,b)
  }))
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  const geo=smooth ? g : g.toNonIndexed()
  geo.computeVertexNormals()
  return mesh(parent,geo,mat)
}

export function folded(parent,n,top,bottom,h,mat,x=0,y=0,z=0) {
  const g = new T.CylinderGeometry(top,bottom,h,n)
  const uv=g.attributes.uv
  for (let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*tau*Math.max(top,bottom),uv.getY(i)*h)
  const panels=g.toNonIndexed()
  panels.computeVertexNormals()
  return mesh(parent,panels,mat,x,y+h/2,z)
}
