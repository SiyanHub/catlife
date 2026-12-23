import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {WebSocket} from 'ws'
import {hostGame} from '../server.mjs'
const pause=ms=>new Promise(r=>setTimeout(r,ms))
const wait=async(fn,t=4500)=>{for(let i=0;i<t;i+=15){if(fn())return;await pause(15)}throw Error('等不到 '+fn)}
test('真实 WebSocket 八席共用时间、猫叫与移动，房间隔离，满房、重连、退出、二维码',async t=>{
 const srv=hostGame(0,'127.0.0.1'),all=[]
 await once(srv,'listening')
 const url='127.0.0.1:'+srv.address().port
 t.after(async()=>{for(const c of all)c.ws.terminate();srv.closeAllConnections();srv.close();await once(srv,'close')})
 async function join(code='',token=''){
  const ws=new WebSocket('ws://'+url+'/live')
  const c={ws,events:[],history:new Map(),send:m=>ws.send(JSON.stringify(m))};all.push(c)
  ws.on('message',buf=>{const m=JSON.parse(buf)
   if(m.welcome)Object.assign(c,{code:m.code,token:m.token,id:m.id})
   if(m.error)c.error=m.error
   if(m.state){c.s=m.state;c.history.set(m.state.t,m.state)}
   c.events.push(...(m.events||[]))
  })
  await once(ws,'open');c.send({op:'enter',code,token,name:'猫'+all.length,skin:all.length%5})
  await wait(()=>c.id||c.error)
  return c
 }
 const first=await join(),code=first.code
 const room=[first,...await Promise.all(Array.from({length:7},()=>join(code)))]
 assert.equal(new Set(room.map(o=>o.id)).size,8)
 const other=await join(),full=await join(code)
 assert.match(full.error,/住满/);assert.notEqual(other.code,code)
 await wait(()=>room.every(q=>q.s.players.length===8))
 first.send({op:'act',key:'wu'});first.send({op:'move',x:0,z:-1})
 await wait(()=>room.every(q=>q.events.some(e=>e.id===first.id&&e.kind==='wu')))
 await wait(()=>room.every(q=>q.s.players.find(x=>x.id===first.id).z<=3.2))
 first.send({op:'move',x:0,z:0})
 assert.equal(other.events.some(e=>e.kind==='wu'),false)
 const at=Math.min(...room.map(q=>q.s.t))
 for(const q of room)assert.deepEqual(q.history.get(at),first.history.get(at))
 const link=await (await fetch('http://'+url+'/link?code='+code)).text()
 assert.ok(link.endsWith('/?room='+code))
 const svg=await (await fetch('http://'+url+'/room.svg?code='+code)).text();assert.match(svg,/<svg/)
 const b=room[1];b.ws.close();await wait(()=>first.s.players.length===7)
 const again=await join(code,b.token);assert.equal(b.id,again.id)
 await wait(()=>first.s.players.length===8)
 again.send({op:'leave'});await wait(()=>first.s.players.length===7)
 const add=await join(code);assert.ok(add.id&&add.id!==b.id)
 await wait(()=>first.s.players.length===8)
 assert.ok((await join('0000')).error)
})

test('手绘花色随进场同步给同房玩家，笔画不塞进每帧快照',async t=>{
 const srv=hostGame(0,'127.0.0.1'),all=[]
 await once(srv,'listening');const url='127.0.0.1:'+srv.address().port
 t.after(async()=>{for(const c of all)c.ws.terminate();srv.closeAllConnections();srv.close();await once(srv,'close')})
 const look={strokes:[{layer:'body',color:'#4d9b8f',r:.03,points:[.15,.35,.42,.32,.7,.4]}]}
 async function join(code='',extra={}){
  const ws=new WebSocket('ws://'+url+'/live'),c={ws,events:[],looks:null,send:m=>ws.send(JSON.stringify(m))};all.push(c)
  ws.on('message',buf=>{const m=JSON.parse(buf);if(m.welcome){c.code=m.code;c.id=m.id;c.looks=m.looks}if(m.state)c.s=m.state;c.events.push(...(m.events||[]))})
  await once(ws,'open');c.send({op:'enter',code,name:'画师'+all.length,skin:0,...extra})
  await wait(()=>c.id);return c
 }
 const host=await join(''),guest=await join(host.code,{look})
 assert.equal(guest.looks[guest.id].strokes[0].color,'#4d9b8f')
 await wait(()=>host.events.some(e=>e.kind==='look'&&e.id===guest.id&&e.look.strokes[0].color==='#4d9b8f'))
 await wait(()=>host.s?.players.filter(p=>!p.bot).length===2)
 assert.ok(!JSON.stringify(host.s.players).includes('"strokes"'))
 assert.equal(host.s.players.find(p=>p.id===guest.id).paintId,guest.id)
 // Live wardrobe and repaint messages update the same room without re-entering.
 guest.send({op:'appearance',accessory:'straw'})
 await wait(()=>host.s.players.find(p=>p.id===guest.id).accessory==='straw')
 guest.send({op:'appearance',accessory:'gold',look:{strokes:[{layer:'tail',color:'#ffffff',r:.04,points:[.5,.2,.5,.4]}]}})
 await wait(()=>host.s.players.find(p=>p.id===guest.id).accessory==='gold')
 await wait(()=>host.events.some(e=>e.kind==='look'&&e.id===guest.id&&e.look?.strokes?.[0]?.layer==='tail'))
 assert.equal(host.s.players.find(p=>p.id===guest.id).paintId,guest.id)
})
