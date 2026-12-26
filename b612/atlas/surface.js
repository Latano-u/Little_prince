import {Vector3,Matrix4} from 'three'

// Index triangles by XZ instead of raycasting the entire planet every substep.
// Barycentric interpolation follows the final paving, irregular edges and deck slats.
export function sampleSurface(meshes){
  const cells=new Map(),cell=x=>Math.floor(x*3),key=(i,j)=>i*128+j
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),matrix=new Matrix4()
  for(const mesh of meshes){
    const kind=mesh.userData.surface
    if(kind==='water')continue
    const {index,attributes:{position:p}}=mesh.geometry
    if(mesh.isInstancedMesh){
      mesh.getMatrixAt(0,matrix)
      matrix.premultiply(mesh.matrixWorld)
    }else matrix.copy(mesh.matrixWorld)
    function read(v,j){v.fromBufferAttribute(p,index?index.getX(j):j).applyMatrix4(matrix)}
    for(let k=0;k<(index?.count??p.count);k+=3){
      read(a,k);read(b,k+1);read(c,k+2)
      const loX=cell(Math.min(a.x,b.x,c.x)),hiX=cell(Math.max(a.x,b.x,c.x))
      const loZ=cell(Math.min(a.z,b.z,c.z)),hiZ=cell(Math.max(a.z,b.z,c.z))
      b.sub(a);c.sub(a)
      const det=b.x*c.z-b.z*c.x
      if(Math.abs(det)<1e-8)continue
      const tri={x:a.x,z:a.z,y:a.y,ux:c.z/det,uz:-c.x/det,vx:-b.z/det,vz:b.x/det,
        dy:b.y,dv:c.y}
      for(let i=loX;i<=hiX;i++)for(let j=loZ;j<=hiZ;j++){
        const id=key(i,j)
        if(!cells.has(id))cells.set(id,[])
        cells.get(id).push(tri)
      }
    }
  }
  return (x,z)=>{
    const triangles=cells.get(key(cell(x),cell(z)))
    let top
    if(triangles)for(const t of triangles){
      const dx=x-t.x,dz=z-t.z
      const u=dx*t.ux+dz*t.uz,v=dx*t.vx+dz*t.vz
      if(u< -1e-6||v< -1e-6||u+v>1.000001)continue
      const y=t.y+u*t.dy+v*t.dv
      if(top===undefined||y>top)top=y
    }
    return top
  }
}
