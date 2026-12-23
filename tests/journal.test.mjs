import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Journal,MISSIONS,ACCESSORIES} from '../web/journal.js'

function memory(){
 const data=new Map()
 return {getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,String(v)),data}
}

test('小区档案：初次游玩、委托奖励与重复领取保护',()=>{
 const storage=memory(),j=new Journal(storage)
 assert.equal(j.level,1);assert.equal(j.coins,24);assert.equal(j.doneCount,0)
 const r=j.complete('food')
 assert.ok(r&&r.coins===10&&r.xp===12)
 assert.equal(j.doneCount,1);assert.equal(j.complete('food'),null)
 assert.equal(j.coins,34);assert.equal(j.data.xp,12)
})

test('小区档案：升级、全部委托奖励金桂叶，并写入本地存档',()=>{
 const storage=memory(),j=new Journal(storage)
 let bonus=null
 for(const m of MISSIONS){const r=j.complete(m.id);if(r?.bonus)bonus=r}
 assert.ok(bonus,'全部委托应触发一次总奖励')
 assert.equal(j.allDone,true);assert.equal(j.champion,true)
 assert.ok(j.owns('gold'));assert.equal(j.data.achievements.champion,true)
 assert.ok(j.level>1);assert.equal(j.data.xp<j.nextXp,true)
 const reloaded=new Journal(storage)
 assert.equal(reloaded.champion,true);assert.ok(reloaded.owns('gold'));assert.equal(reloaded.doneCount,MISSIONS.length)
})

test('小区档案：换装购买、余额校验、社交奖励不会重复',()=>{
 const storage=memory(),j=new Journal(storage)
 const poor=j.buy('daisy');assert.equal(poor.ok,false);assert.match(poor.msg,/还差/)
 const gold=j.buy('gold');assert.equal(gold.ok,false)
 assert.equal(j.equip('daisy'),false)
 for(const m of MISSIONS)j.complete(m.id)
 const before=j.coins
 const bought=j.buy('daisy');assert.equal(bought.ok,true);assert.equal(j.coins,before-36);assert.ok(j.owns('daisy'))
 assert.equal(j.equip('daisy'),true);assert.equal(j.data.accessory,'daisy')
 assert.equal(j.buy('daisy').ok,false);assert.equal(j.equip('gold'),true)
 const f=j.syncFriends(2);assert.ok(f&&f.added===2&&f.first)
 assert.equal(j.syncFriends(2),null);assert.equal(j.syncFriends(1),null)
 const f3=j.syncFriends(3);assert.equal(f3.first,false);assert.equal(f3.added,1)
 const t=j.teamPatrol();assert.equal(t.first,true);assert.equal(j.teamPatrol().first,false)
 assert.equal(j.data.records.patrols,2)
 const reloaded=new Journal(storage);assert.equal(reloaded.data.accessory,'gold');assert.equal(reloaded.data.records.patrols,2)
})

test('小区档案：旧存档和非法值会被整理到安全范围',()=>{
 const j=new Journal(null,{level:-4,coins:-9,xp:'x',accessory:'evil',owned:['daisy','hack'],missions:{food:true,worse:true},records:{wins:-2}})
 assert.equal(j.level,1);assert.equal(j.coins,0);assert.equal(j.data.accessory,'none')
 assert.ok(j.owns('daisy')&&!j.owns('hack'))
 assert.equal(j.doneCount,1);assert.equal(j.data.records.wins,0)
 assert.equal(ACCESSORIES.find(a=>a.id==='gold').special,true)
})

test('小区档案：存储不可用时不抛错',()=>{
 const storage={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}}
 const j=new Journal(storage)
 assert.doesNotThrow(()=>j.complete('food'))
 assert.equal(j.doneCount,1)
})
