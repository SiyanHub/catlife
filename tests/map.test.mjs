import {test} from 'node:test'
import assert from 'node:assert/strict'
import {boxes,points,bounds,nearBox,areas,treasures,partySpots} from '../web/town.js'

const STEP=.2
const spawn={x:.1,z:4.35}
const blocked=(x,z)=>boxes.some(b=>b.h>.4&&nearBox(x,z,b,0))
function walkable(){
 const W=Math.ceil((bounds.maxX-bounds.minX)/STEP),H=Math.ceil((bounds.maxZ-bounds.minZ)/STEP)
 const seen=new Uint8Array(W*H)
 const cell=(x,z,a)=>[Math.round((x-bounds.minX)/STEP),Math.round((z-bounds.minZ)/STEP)]
 const [sx,sz]=cell(spawn.x,spawn.z)
 const q=[[sx,sz]];seen[sz*W+sx]=1
 while(q.length){
  const [i,j]=q.pop()
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=i+a,y=j+b
   if(x<0||y<0||x>=W||y>=H||seen[y*W+x])continue
   if(bounds.minX+x*STEP>=bounds.maxX||bounds.minZ+y*STEP>=bounds.maxZ)continue
   if(blocked(bounds.minX+x*STEP,bounds.minZ+y*STEP))continue
   seen[y*W+x]=1;q.push([x,y])
  }
 }
 return (x,z)=>{
  const [i,j]=cell(x,z)
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
   const xx=i+a,yy=j+b
   if(xx>=0&&yy>=0&&xx<W&&yy<H&&seen[yy*W+xx])return true
  }
  return false
 }
}

test('每个互动点都能从出生点走到',()=>{
 const reach=walkable()
 const lost=points.filter(o=>!reach(o.x,o.z)).map(o=>o.title)
 assert.deepEqual(lost,[],'unreachable: '+lost.join(','))
})

test('互动点不在碰撞体内部且不在边界外',()=>{
 for(const o of points){
  assert.ok(o.x>bounds.minX&&o.x<bounds.maxX&&o.z>bounds.minZ&&o.z<bounds.maxZ,o.title+' out of bounds')
  const solid=boxes.find(b=>b.h>.2&&nearBox(o.x,o.z,b,.05))
  assert.equal(solid,undefined,o.title+' inside '+solid?.kind)
 }
})

test('碰撞尺寸按世界坐标填写，旋转只能是 90 度的整数倍',()=>{
 for(const b of boxes){
  assert.ok(Math.abs(Math.sin(b.rot*2))<1e-6,b.kind+' has a non-orthogonal rotation at '+b.x+','+b.z)
  assert.ok(b.w>0&&b.d>0&&b.h>0,b.kind+' has an invalid size')
 }
})

test('地面分区与巡逻点、玩具数据一致',()=>{
 // The park the map draws must cover the party patrol stop and its pavilion.
 assert.ok(areas.lawn.x-areas.lawn.w/2<26&&areas.lawn.x+areas.lawn.w/2>26)
 assert.ok(areas.lawn.z-areas.lawn.d/2<11.15&&areas.lawn.z+areas.lawn.d/2>11.15)
 for(const s of partySpots){
  assert.ok(s.x>bounds.minX&&s.x<bounds.maxX&&s.z>bounds.minZ&&s.z<bounds.maxZ,s.id+' out of bounds')
 }
 assert.equal(treasures.length,2)
 for(const t of treasures)assert.equal(t.type,'treasure')
})

test('出生点没有卡在碰撞体里',()=>{
 assert.equal(blocked(spawn.x,spawn.z),false)
})
