import * as T from 'three'
import {mergeGeometries} from './merge.js'
export const {PI,sin,cos}=Math
const materials=new Map(), geos=new Map()
export function mat(c){if(c?.isMaterial)return c
 if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.78,metalness:.015}))
 return materials.get(c)}
export const vert=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82,metalness:.01})
export function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g
}
export function mesh(g,geo,c,x=0,y=0,z=0){
 const o=new T.Mesh(geo,mat(c));o.castShadow=true;o.receiveShadow=true;o.position.set(x,y,z);g.add(o);return o
}
function geo(k,fn){if(!geos.has(k))geos.set(k,fn());return geos.get(k)}
export function block(g,c,x,y,z,w,h,d){
 const o=mesh(g,geo('cube',()=>new T.BoxGeometry(1,1,1)),c,x,y,z);o.scale.set(w,h,d);return o}
export function oval(g,c,x,y,z,w,h,d,n=12){
 const o=mesh(g,geo('s'+n,()=>new T.SphereGeometry(1,n,Math.max(5,Math.round(n*.67)))),c,x,y,z);o.scale.set(w,h,d);return o}
export function cyl(g,c,x,y,z,r,h,b=r,n=14){
 const o=mesh(g,geo('c'+n+'-'+b/r,()=>new T.CylinderGeometry(1,b/r,1,n)),c,x,y,z);o.scale.set(r,h,r);return o}
export function rod(g,c,start,end,r,r2=r,n=9){
 const a=new T.Vector3(...start),b=new T.Vector3(...end),v=b.clone().sub(a)
 const mid=a.lerp(b,.5)
 const o=cyl(g,c,mid.x,mid.y,mid.z,r2,v.length(),r,n);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o
}
export function tube(g,c,ps,r,n=10,seg=7){
 return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(ps.map(p=>new T.Vector3(...p))),n,r,seg,false),c)
}
export function hoop(g,c,x,y,z,r,th){return mesh(g,geo('r'+r+'/'+th,()=>new T.TorusGeometry(r,th,6,32)),c,x,y,z)}
export function texture(w,h,paint){
 const a=document.createElement('canvas');a.width=w;a.height=h
 paint(a.getContext('2d'),w,h)
 const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export function plane(g,m,x,y,z,w,h){
 const o=mesh(g,geo('p',()=>new T.PlaneGeometry(1,1)),m,x,y,z);o.scale.set(w,h,1);o.castShadow=false;return o
}
export function freeze(g){
 // Bake colors and transforms once, while keeping joint groups independent.
 g.updateWorldMatrix(true,true)
 const inv=g.matrixWorld.clone().invert(),batch=[],parts=[]
 g.traverse(o=>{
  if(!o.isMesh||o.material.map||o.material.transparent||o.material.isMeshBasicMaterial)return
  const b=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  b.applyMatrix4(inv.clone().multiply(o.matrixWorld));b.deleteAttribute('uv')
  if(!b.attributes.normal)b.computeVertexNormals()
  if(!b.attributes.color){
   const a=new Float32Array(b.attributes.position.count*3)
   for(let i=0;i<a.length;i+=3)o.material.color.toArray(a,i)
   b.setAttribute('color',new T.BufferAttribute(a,3))
  }
  batch.push(b);parts.push(o)
 })
 if(!parts.length)return g
 for(const o of parts)o.removeFromParent()
 const merged=mergeGeometries(batch)
 mesh(g,merged,vert)
 for(const b of batch)b.dispose()
 return g
}
const shade=new T.MeshBasicMaterial({map:null,transparent:true,opacity:.69,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
export function shadow(g,x,z,w,d,strength=.75){
 if(!shade.map)shade.map=texture(128,128,(a)=>{const gr=a.createRadialGradient(64,64,0,64,64,64)
 gr.addColorStop(0,'rgba(47,28,29,.8)');gr.addColorStop(.5,'rgba(50,25,24,.44)');gr.addColorStop(1,'rgba(53,30,31,0)')
 a.fillStyle=gr;a.fillRect(0,0,128,128)})
 const m=shade.clone();m.opacity=strength;const o=plane(g,m,x,.019,z,w,d);o.rotation.x=-PI/2;o.receiveShadow=false;return o
}
export function seeded(s=91){return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)}

