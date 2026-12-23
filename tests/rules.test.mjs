import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from '../game.mjs'
import {points,dist,to,inFrontOfCat,boxes,partySpots} from '../web/town.js'
function step(r,d){for(let i=0;i<Math.round(d*20);i++)r.tick()}
function setup(n=1){
 const r=new Scene(),ps=Array.from({length:n},(_,i)=>r.enter('猫'+i,i%5))
 step(r,.1)
 return [r,...ps]
}
function place(p,{x,z},yaw=0){Object.assign(p,{x,z,y:0,vy:0,ground:true,yaw,_move:{x:0,z:0}})}
function ring(){
 const [r,a,b]=setup(2)
 place(a,{x:0,z:2});place(b,{x:0,z:0},Math.PI);step(r,1.51)
 assert.ok(a.duel);assert.equal(a.duel,b.duel)
 return [r,a,b]
}
const kinds=r=>r.log.map(e=>e.kind)
const slap=(r,a)=>{r.act(a,'attack');r.act(a,'release')}
test('进房位置、玩家上限和房间隔离',()=>{
 const [r,...ps]=setup(8)
 assert.equal(r.enter('满员',0),undefined)
 assert.equal(r.active.length,8)
 assert.equal(new Set(ps.map(p=>p.x)).size,8)
 assert.equal(r.snapshot().players.some(x=>Object.keys(x).some(k=>k.startsWith('_'))),false)
 const [r2,p]=setup();assert.equal(p.x,.1);assert.equal(p.z,4.35);assert.equal(r2.humans.length,1)
})
test('吃喝睡、取消动作、雨天和低状态送回窝',()=>{
 const [r,p]=setup()
 place(p,points[0]);r.act(p,'use');step(r,1.5)
 assert.ok(p.food>99)
 place(p,points[1]);r.act(p,'use');step(r,1.5);assert.ok(p.thirst>99)
 p.rest=20;place(p,points[2]);r.act(p,'use');step(r,1)
 assert.ok(p.rest>38);r.input(p,1,0);r.tick();assert.equal(p.act,'')
 r.t=330;place(p,points[8]);r.tick();r.act(p,'use');assert.equal(p.act,'')
 place(p,points[2]);step(r,.4);r.act(p,'use');step(r,6);assert.ok(p.rest>99)
 place(p,points[0]);p.food=0;step(r,25.2)
 assert.equal(p.act,'faint');assert.equal(dist(p,points[2]),0);step(r,3)
 assert.ok(!p.act&&p.food>39)
})
test('移动封顶、跳上矮墙、长时间无输入自动刹车',()=>{
 const [r,p]=setup();place(p,{x:-7,z:3})
 r.input(p,-200,0);step(r,.5)
 assert.ok(p.x>-8.6&&p.x<-8.1)
 r.act(p,'jump');r.input(p,-1,0);step(r,.35)
 assert.ok(p.y>1.16);r.input(p,0,0);step(r,1)
 assert.ok(p.ground)
 r.input(p,0,1);step(r,1);const z=p.z;step(r,1);assert.equal(p.z,z)
})
test('喊老吴引开摊主、叼鱼变音、楼上回应、哈气掉鱼',()=>{
 const [r,p]=setup()
 place(p,points[11]);r.act(p,'attack');assert.equal(p.carry,'')
 r.act(p,'wu');step(r,.55);r.act(p,'attack');assert.equal(p.carry,'鱼')
 assert.equal(r.dog.target,p.id);r.act(p,'jump');step(r,.25);assert.equal(r.dog.target,0)
 step(r,1.05);r.act(p,'wu');assert.ok(kinds(r).includes('mumble'))
 assert.ok(kinds(r).includes('window'));assert.ok(kinds(r).includes('vendor'))
 r.act(p,'hiss');assert.ok(!p.carry);assert.ok(r.drops.some(o=>o.from===p.id))
})
test('两猫分鱼后成为饭搭子，放回窝的鱼可以留到下次',()=>{
 const [r,a,b]=setup(2);a.carry='鱼';place(a,{x:0,z:4});place(b,{x:.3,z:3.5})
 r.act(a,'use');r.act(b,'use');assert.equal(a.social[b.id],1);assert.equal(b.social[a.id],1);assert.ok(a.food>80&&b.food>80)
 step(r,.4);place(a,points[7]);a.carry='鱼';r.act(a,'use');assert.ok(a.stash);assert.equal(a.home,7)
 step(r,.4);r.act(a,'use');assert.ok(!a.stash);assert.equal(a.act,'sleep');assert.equal(a.food,100)
})
test('叼玩具、装饰、埋便便和居民互动',()=>{
 const [r,p]=setup()
 place(p,points[13]);r.act(p,'use');assert.equal(p.carry,'毛线球')
 place(p,points[8]);step(r,.4);r.act(p,'use');assert.equal(p.decoration,'毛线球')
 r.act(p,'poop');step(r,1.9);assert.ok(r.drops.some(x=>x.kind==='便便'))
 place(p,r.npcs[0]);r.act(p,'hiss');assert.ok(kinds(r).includes('feed'))
})
test('对视一秒触发，可主动走开，长按逃跑后短时间免战',()=>{
 const [r,a,b]=setup(2)
 place(a,{x:0,z:2});place(b,{x:0,z:0},Math.PI);step(r,.6)
 assert.ok(a.eye>0&&!a.duel);r.input(a,.7,0);r.tick();assert.equal(a.eye,0)
 place(a,{x:0,z:2});step(r,1.1);assert.ok(a.duel)
 r.act(a,'flee');step(r,1.2);assert.ok(!a.duel&&!b.duel);assert.equal(b.face,1);step(r,3);assert.ok(!b.duel)
})
test('格挡、反击和口香糖',()=>{
 const [r,a,b]=ring()
 slap(r,a);step(r,.2);r.act(b,'hiss');step(r,.25);assert.equal(b.hp,100);assert.ok(b.counter>r.t)
 slap(r,b);step(r,.7);assert.equal(a.hp,83)
 r.act(a,'gum');step(r,1.65);assert.equal(a.hp,100);assert.equal(a.treat,0)
})
test('喊叫攒气，重爪打断敌方喊话，血量归零结束',()=>{
 const [r,a,b]=ring()
 for(let i=0;i<3;i++){r.act(a,'wu');step(r,1.5)}
 assert.equal(a.rage,100);r.act(b,'nei');slap(r,a);step(r,.5)
 assert.equal(b.hp,52);assert.equal(b._speak,0);assert.ok(kinds(r).includes('cut'))
 for(let i=0;i<7;i++){step(r,.85);slap(r,a)}step(r,.5)
 assert.equal(b.face,-1);assert.equal(a.face,1);assert.ok(!b.duel&&!a.duel)
})
test('同时出爪撞车、两秒连点、掉线结算、恢复上线',()=>{
 const [r,a,b]=ring()
 slap(r,a);slap(r,b);step(r,.45)
 const m=r.matches.get(a.duel);assert.ok(m.clash)
 for(let i=0;i<5;i++){step(r,.15);slap(r,a)}
 assert.equal(m.clash.taps[a.id],5);step(r,1.3);assert.equal(b.hp,77)
 r.disconnect(b);assert.equal(a.duel,0);assert.ok(!r.active.includes(b));r.wake(b);assert.ok(r.active.includes(b))
})
test('单人可找花卷对战，第五位玩家进入不能打断战斗',()=>{
 const [r,a]=setup();place(a,{x:3,z:1});a.yaw=to(a,r.bot);step(r,1.3)
 assert.equal(a.look,-1);assert.ok(a.duel)
 for(let i=0;i<4;i++)r.enter('猫咪',3)
 r.tick();assert.ok(r.active.includes(r.bot))
 r.act(a,'flee');step(r,1.4);assert.ok(!r.active.includes(r.bot))
})
test('球场四猫报名、换目标、三猫继续、超时散场',()=>{
 const [r,...ps]=setup(4)
 for(const [i,p] of ps.entries()){place(p,{x:9+i*.5,z:9});r.act(p,'join')}
 step(r,3.7);const d=r.matches.get(ps[0].duel);assert.equal(d.ids.length,4)
 r.input(ps[0],0,1);r.tick();assert.equal(ps[0].look,ps[2].id)
 r.disconnect(ps[3]);assert.equal(d.ids.length,3)
 step(r,35);assert.equal(r.matches.size,0)
})
test('房间走两个整日，状态有限，不残留战斗，离线玩家会过期',()=>{
 const [r,p,b]=setup(2);r.disconnect(b)
 for(let i=0;i<28820;i++){
  if(i%213===0)r.act(p,'wu')
  r.tick()
 }
 assert.ok(!r.players.has(b.id));assert.ok(r.drops.length<=40);assert.equal(r.matches.size,0)
 for(const q of r.active)for(const v of Object.values(q))if(typeof v==='number')assert.ok(Number.isFinite(v))
})


test('雨后积水限时可喝，共用干窝时两只猫分开睡，次日降雨时间改变',()=>{
 const [r,a,b]=setup(2)
 place(a,points[17]);r.act(a,'use');assert.equal(a.act,'')
 r.t=446;r.tick();assert.ok(!r.rain)
 r.act(a,'use');step(r,1.6);assert.ok(a.thirst>99)
 r.t=720+257;r.tick();assert.ok(r.rain)
 for(const p of [a,b]){place(p,points[2]);r.act(p,'use');assert.equal(p.act,'sleep')}
 assert.ok(dist(a,b)>.5)
})

test('用爪把篮球拍出球场边线后反弹，后续房间照常运行',()=>{
 const [r,p]=setup()
 place(p,{x:9,z:5});slap(r,p)
 step(r,.28)
 assert.ok(r.ball.vz>0&&r.ball.z>=3)
 step(r,8);assert.ok(r.ball.z<15&&r.snapshot().players.length===2)
})


test('练手按钮只在单人房生效，退出后可再打，不改动朋友的位置',()=>{
 const [r,p]=setup()
 r.act(p,'spar')
 const original=p.duel
 assert.ok(original&&p.look===r.bot.id)
 assert.ok(dist(p,r.bot)>1.7&&dist(p,r.bot)<2.3)
 r.act(p,'flee');step(r,1.3);assert.ok(!p.duel)
 step(r,1.8);r.act(p,'spar');assert.ok(p.duel&&p.duel!==original)
 const [s,x,y]=setup(2),botPos=[s.bot.x,s.bot.z]
 s.act(x,'spar')
 assert.deepEqual([s.bot.x,s.bot.z],botPos)
 assert.ok(!x.duel&&!y.duel&&!s.bot.duel)
})
test('轻拍后提前按下的补爪在收招时接上，换爪且不多扣血',()=>{
 const [r,a,b]=ring()
 slap(r,a);const hand=a.hand
 step(r,.45);assert.equal(b.hp,92)
 slap(r,a);assert.ok(a._pending?.up)
 step(r,.2);assert.equal(a.hand,-hand);assert.equal(a.stroke,'second')
 step(r,.45);assert.equal(b.hp,79);assert.deepEqual(r.log.filter(e=>e.kind==='hit').map(e=>e.amount),[8,13])
})
test('举爪九个服务器帧可重拍，八帧仍是轻拍，取消不残留',()=>{
 for(const [duration,dmg] of [[.4,8],[.45,18],[.8,18]]){
  const [r,a,b]=ring()
  r.act(a,'attack');step(r,duration);r.act(a,'release')
  assert.equal(a.stroke,dmg===18?'heavy':'jab')
  step(r,.65);assert.equal(b.hp,100-dmg)
  r.act(a,'attack');step(r,.5);r.act(a,'cancel');r.act(a,'release');step(r,.6)
  assert.equal(b.hp,100-dmg);assert.equal(a.holding,0)
 }
})
test('重爪打断蓄力，暴击击倒期间不能再出爪或回血，结算一次',()=>{
 const [r,a,b]=ring()
 r.act(b,'attack');r.act(a,'attack');step(r,.55);r.act(a,'release');step(r,.35)
 assert.equal(b.hp,82);assert.equal(b.holding,0)
 step(r,.7);a.rage=100;b.hp=48;slap(r,a);step(r,.4)
 assert.equal(b.hp,0);assert.equal(r.matches.get(a.duel).ko,b.id)
 r.act(b,'gum');slap(r,b);slap(r,a);step(r,.25)
 assert.equal(b.treat,1);assert.equal(a.hp,100);assert.equal(b.hp,0)
 step(r,.45);assert.equal(a.duel,0);assert.equal(a.face,1);assert.equal(b.face,-1)
 assert.equal(kinds(r).filter(k=>k==='win').length,1)
})

test('两只猫共用一个饭盆，站在盆外且都朝向食物',()=>{
 const [r,a,b]=setup(2),bowl=points[0]
 for(const p of [a,b]){
  place(p,bowl);r.act(p,'use')
  assert.ok(Math.abs(dist(p,bowl)-.905)<.001)
  assert.equal(p.yaw,to(p,bowl))
 }
 assert.ok(dist(a,b)>.61)
 step(r,1.6);assert.ok(a.food>99&&b.food>99)
})

test('东巷打通、公园可到达，边界限制仍然生效',()=>{
 const [r,p]=setup()
 place(p,{x:18.4,z:0});r.input(p,1,0);step(r,.48)
 assert.ok(p.x>20.5,'旧东墙中间应能走进新街区')
 const park=points.find(o=>o.title==='凉亭里的猫窝');assert.ok(park&&park.x>24)
 place(p,park);r.act(p,'use');assert.equal(p.act,'sleep')
 step(r,.2);assert.equal(p.act,'sleep')
 place(p,{x:29.8,z:0});r.input(p,1,0);step(r,1)
 assert.ok(p.x<30.36&&p.x>29.5)
})

test('组队邀请、加入、队长交接、同队免误战和巡查奖励',()=>{
 const [r,a,b,c]=setup(3)
 place(a,{x:0,z:4});place(b,{x:.2,z:3.5});place(c,{x:2,z:3.6});step(r,.2)
 r.act(a,'team')
 assert.equal(a.party,0);assert.equal(b.teamInvite?.from,a.id);assert.ok(r.snapshot().parties.length===0)
 r.act(b,'team')
 assert.ok(a.party&&a.party===b.party);assert.equal(a.party,b.party)
 const party=r.parties.get(a.party)
 assert.equal(party.leader,a.id);assert.deepEqual(party.members,[a.id,b.id]);assert.equal(b.teamInvite,null)
 // Members may not invite; the leader may.
 r.act(b,'team');assert.equal(c.teamInvite?.from,undefined)
 step(r,.5);r.act(a,'team');assert.equal(c.teamInvite?.from,a.id)
 r.act(c,'team');assert.deepEqual(party.members,[a.id,b.id,c.id])
 // Party members standing nose-to-nose do not start an accidental duel.
 place(a,{x:0,z:4});place(b,{x:.2,z:3.6});b.yaw=to(b,a);a.yaw=to(a,b);step(r,1.5)
 assert.ok(!a.duel&&!b.duel&&!c.duel)
 // Everyone walks the three patrol stops, earning the shared reward once.
 for(const p of [a,b,c])p.food=p.thirst=p.rest=40
 for(const spot of partySpots){
  place(c,spot);step(r,.1)
 }
 assert.equal(party.spots.length,partySpots.length);assert.equal(party.done,true)
 assert.ok([a,b,c].every(p=>p.food>55&&p.title==='巡逻搭子'))
 assert.ok(kinds(r).includes('teamDone'))
 // Leader leaving promotes the next member and keeps the team alive.
 r.act(a,'leaveTeam');assert.equal(a.party,0);assert.equal(party.leader,b.id);assert.ok(party.members.includes(b.id))
 r.act(b,'leaveTeam');r.act(c,'leaveTeam');assert.equal(r.parties.size,0)
})

test('手绘花色按压缩笔画保存，快照不重复传输大字段',()=>{
 const [r,p]=setup()
 const look={strokes:[{layer:'body',color:'#ff4400',r:.03,points:[.1,.2,.3,.4]}]}
 const artist=r.enter('画师',0,look)
 assert.ok(artist.paintId);assert.equal(r.looks.get(artist.id).strokes.length,1)
 const snapPlayer=r.snapshot().players.find(x=>x.id===artist.id)
 assert.equal(snapPlayer.paintId,artist.id)
 assert.ok(!Object.values(snapPlayer).some(v=>v&&typeof v==='object'&&v.strokes),'快照不携带笔画数组')
 const rejected=r.enter('乱画',0,{strokes:[{layer:'body',color:'alert(1)',r:99,points:[0,0,1,1]}]})
 assert.equal(rejected.paintId,0)
})

test('蝴蝶和小老鼠能被出爪捉到，老鼠加餐并按时重新出现',()=>{
 const [r,p]=setup()
 const fly=r.critters.find(c=>c.kind==='蝴蝶'),mouse=r.critters.find(c=>c.kind==='老鼠')
 place(p,fly);r.act(p,'attack')
 assert.ok(kinds(r).includes('catch'));assert.equal(fly.alive,false)
 assert.ok(!r.snapshot().critters.some(c=>c.id===fly.id))
 p.food=40;place(p,mouse);step(r,.5);r.act(p,'attack')
 assert.equal(mouse.alive,false);assert.ok(p.food>55)
 step(r,16);assert.equal(fly.alive,true)
 step(r,12);assert.equal(mouse.alive,true)
})

test('饰品与实时外观更新会校验并同步进快照',()=>{
 const [r,p]=setup()
 r.setAppearance(p,{strokes:[{layer:'body',color:'#4d9b8f',r:.03,points:[.1,.2,.3,.4]}]},'straw')
 assert.equal(p.accessory,'straw');assert.ok(p.paintId);assert.ok(r.looks.has(p.id))
 assert.ok(r.log.some(e=>e.kind==='look'&&e.id===p.id&&e.look.strokes.length===1))
 assert.equal(r.snapshot().players.find(q=>q.id===p.id).accessory,'straw')
 r.setAppearance(p,{strokes:[{layer:'body',color:'not-a-color',r:1,points:[0,0,1,1]}]},'evil')
 assert.equal(p.accessory,'none');assert.equal(p.paintId,0);assert.ok(!r.looks.has(p.id))
 assert.ok(r.log.some(e=>e.kind==='look'&&e.id===p.id&&e.look===null))
 const newcomer=r.enter('新猫',1,null,'daisy');assert.equal(newcomer.accessory,'daisy')
 assert.equal(r.enter('坏饰品',1,null,'rocket').accessory,'none')
})

test('镜头前挡住第二位玩家的路灯应避让，猫身后和侧面的路灯正常显示',()=>{
 const lamp=boxes.find(o=>o.kind==='lamp'&&o.x===3&&o.z===2.5)
 const camera={x:2.995,y:1.47,z:1.62},cat={x:1.8,y:0,z:5.14}
 assert.ok(inFrontOfCat(lamp,camera,cat))
 assert.ok(!inFrontOfCat({...lamp,x:6},camera,cat))
 assert.ok(!inFrontOfCat({...lamp,z:7},camera,cat))
 assert.ok(!inFrontOfCat({...lamp,z:0},camera,cat))
})
