import {clamp,dist,to,facing,clear,move,drive,points,weather,closest,citizens,court,door,stall,dogAt,nearBox,boxes,partySpots,bounds} from './web/town.js'
import {windTime,strokeAt,damageFor} from './web/combat.js'
import {cleanLook} from './web/look.js'
let sequence=0
const TEAM_COLORS=[0x2e8b78,0xc26a3a,0x4e7fa8,0x8e6fa8,0xb75d74,0x8a8a3c]
const TEAM_MAX=4
const ACCESSORY_IDS=['none','collar','daisy','straw','gold']
const CRITTER_DEFS=[
 {id:1,kind:'蝴蝶',x:26,z:8,radius:1.8,every:15},
 {id:2,kind:'蝴蝶',x:24.6,z:3.4,radius:1.4,every:15},
 {id:3,kind:'蝴蝶',x:4,z:2.2,radius:1.7,every:15},
 {id:4,kind:'蝴蝶',x:-3.2,z:9.5,radius:1.6,every:15},
 {id:5,kind:'蝴蝶',x:11,z:11.5,radius:1.8,every:15},
 {id:6,kind:'老鼠',x:-14.4,z:-3.3,radius:2.2,every:27},
 {id:7,kind:'老鼠',x:29,z:-3.2,radius:1.5,every:27}
]
const noInput=()=>({x:0,z:0})
const at=(p,o)=>{p.x=o.x;p.z=o.z;p.y=0;p.vy=0;p.ground=true}
const near=(a,b,d)=>dist(a,b)<d&&Math.abs(a.y-(b.y||0))<.62
function make(id,name,skin,bot=false,slot=0){
 const p={id,name,skin,bot,x:[.1,1.6,-1.1,2.9,-2.6,4,-3,5][slot],y:0,z:4.35+(slot%3)*.7,yaw:0,vy:0,ground:true,running:0,
  food:55,thirst:62,rest:78,carry:'',home:2,stash:false,decoration:'',duel:0,hp:100,rage:0,face:0,
  act:'',until:0,pose:'',poseEnd:0,look:0,eye:0,meet:0,holding:0,wind:0,block:0,counter:0,locked:0,
  immune:0,dry:0,treat:1,alone:0,joined:false,visits:0,lastFed:-50,help:0,social:{},title:'',
  party:0,teamInvite:null,paintId:0,accessory:'none',
  _move:noInput(),_mem:new Map(),_next:0,_idle:0,_cool:{},_home:false,_sent:0,_gaze:0,_lastTouch:0}
 if(bot){p.x=3;p.z=-.67;p.yaw=Math.PI}
 return p
}
export class Scene {
 constructor(code='TEST'){
  this.code=code;this.t=0;this.players=new Map();this.matches=new Map();this.drops=[];this.log=[]
  this.parties=new Map();this.partySeq=0;this.looks=new Map()
  this.critters=CRITTER_DEFS.map((c,i)=>({...c,x0:c.x,z0:c.z,alive:true,respawnAt:0,phase:i*1.73,x:c.x,z:c.z}))
  this.ball={x:9,z:4,vx:0,vz:0};this.dog=dogAt(0);this.scare=0;this.taken=0;this.crowd=0;this.bowl=0;this.signup=0;this.bark=0;this.curfew=0;this.cause=0
  this.npcs=citizens(this.t);this.bot=make(-1,'花卷',1,true);this.players.set(-1,this.bot)
 }
 get humans(){return [...this.players.values()].filter(p=>!p.bot)}
 get active(){return [...this.players.values()].filter(p=>!p.offline)}
 enter(name,skin,look=null,accessory='none'){
  if(this.humans.length>=8)return
  const occupied=new Set(this.humans.map(q=>q._slot))
  const slot=[0,1,2,3,4,5,6,7].find(i=>!occupied.has(i))
  const p=make(++sequence,name,skin,false,slot)
  p._slot=slot;p.accessory=ACCESSORY_IDS.includes(accessory)?accessory:'none'
  const paint=cleanLook(look)
  if(paint){p.paintId=p.id;this.looks.set(p.id,paint)}
  this.players.set(p.id,p)
  this.emit('join',p,p.name+' 搬进了小区')
  if(paint)this.emit('look',p,'',{look:paint})
  return p
 }
 looksForClient(){return Object.fromEntries(this.looks)}
 setAppearance(p,look,accessory){
  if(!p||p.offline)return
  if(accessory!==undefined)p.accessory=ACCESSORY_IDS.includes(accessory)?accessory:'none'
  if(look!==undefined){
   const paint=cleanLook(look)
   if(paint){p.paintId=p.id;this.looks.set(p.id,paint);this.emit('look',p,'',{look:paint})}
   else{p.paintId=0;this.looks.delete(p.id);this.emit('look',p,'',{look:null})}
  }
 }
 catchCritter(p){
  let best=null,bestD=9
  for(const c of this.critters){
   if(!c.alive||c.kind==='老鼠'&&p.y>.6)continue
   const d=Math.hypot(p.x-c.x,p.z-c.z),reach=c.kind==='蝴蝶'?1.65:1.28
   if(d<=reach&&d<bestD){best=c;bestD=d}
  }
  if(!best)return false
  best.alive=false;best.respawnAt=this.t+best.every;best.x=best.x0;best.z=best.z0
  if(best.kind==='老鼠')p.food=Math.min(100,p.food+16)
  this.pose(p,'slap',.36)
  this.emit('catch',p,best.kind==='蝴蝶'?'捉到一只蝴蝶！':'逮住一只小老鼠，加餐！',{prey:best.kind})
  return true
 }
 wildlife(dt){
  const t=this.t
  for(const c of this.critters){
   if(!c.alive){if(t>=c.respawnAt){c.alive=true;c.x=c.x0;c.z=c.z0;c.phase+=1.1}continue}
   if(c.kind==='蝴蝶'){
    c.x=c.x0+Math.sin(t*.58+c.phase)*c.radius
    c.z=c.z0+Math.cos(t*.73+c.phase*1.31)*c.radius*.78
   }else{
    let fx=0,fz=0
    for(const p of this.active){
     if(p.offline||p.y>.8||p.duel)continue
     const dx=c.x-p.x,dz=c.z-p.z,d=Math.hypot(dx,dz)
     if(d<2.8&&d>.05){fx+=dx/d;fz+=dz/d}
    }
    const m=Math.hypot(fx,fz)
    if(m>.05){c.x+=fx/m*2.05*dt;c.z+=fz/m*2.05*dt}
    else{
     const bx=c.x0+Math.sin(t*.31+c.phase)*c.radius*.55,bz=c.z0+Math.cos(t*.27+c.phase*.9)*c.radius*.45
     c.x+=(bx-c.x)*dt*.75;c.z+=(bz-c.z)*dt*.75
    }
    c.x=clamp(c.x,Math.max(bounds.minX+.4,c.x0-c.radius*1.5),Math.min(bounds.maxX-.4,c.x0+c.radius*1.5))
    c.z=clamp(c.z,Math.max(bounds.minZ+.4,c.z0-c.radius*1.5),Math.min(bounds.maxZ-.4,c.z0+c.radius*1.5))
   }
  }
 }
 emit(kind,p,msg='',more={}){
  this.log.push({kind,id:p?.id||0,x:p?.x||0,z:p?.z||0,msg,time:this.t,...more})
 }
 hint(p,msg){this.emit('info',p,msg,{private:p.id})}
 pose(p,key,d){p.pose=key;p.poseEnd=this.t+d}
 disconnect(p){
  this.finish(p,true)
  if(p.party){
   const party=this.parties.get(p.party)
   if(party&&party.leader===p.id){
    const next=party.members.map(id=>this.players.get(id)).find(q=>q&&q!==p&&!q.offline)
    if(next){party.leader=next.id;this.hint(next,'队长掉线了，你先带着大家继续巡查')}
   }
  }
  p.offline=true;p._move=noInput();p.joined=false;p.act='';p.pose='';p.holding=p.wind=p.block=p.running=0
  p.expire=this.t+75
 }
 wake(p){p.offline=false;p.immune=this.t+3;p._sent=this.t}
 leaveParty(p,quiet=false){
  const party=this.parties.get(p.party)
  p.party=0;p.teamInvite=null
  for(const q of this.players.values())if(q!==p&&q.teamInvite?.from===p.id)q.teamInvite=null
  if(!party)return
  party.members=party.members.filter(id=>id!==p.id)
  if(!party.members.length){this.parties.delete(party.id);return}
  if(party.leader===p.id){
   party.leader=party.members[0]
   const lead=this.players.get(party.leader)
   if(lead&&!quiet)this.hint(lead,'你成了队长 · 按 Y 邀请附近落单的猫')
  }
  if(!quiet)this.emit('teamLeave',p,p.name+' 离开了队伍')
 }
 teamAction(p){
  if(!p||p.offline||p.duel){if(p&&!p.offline)this.hint(p,'打完这一局再组队');return}
  const t=this.t
  if(p.teamInvite){
   if(p.teamInvite.until<=t){p.teamInvite=null;this.hint(p,'邀请过期了，靠近对方重新邀请');return}
   const inv=this.players.get(p.teamInvite.from)
   if(!inv||inv.offline||inv.duel||dist(inv,p)>4.8){p.teamInvite=null;this.hint(p,'邀请失效了，靠近对方再试一次');return}
   if(p.party){p.teamInvite=null;this.hint(p,'你已经在队伍里了');return}
   let party=inv.party?this.parties.get(inv.party):null
   if(party&&(party.leader!==inv.id||!party.members.includes(inv.id))){p.teamInvite=null;this.hint(p,'对方已经不是队长了');return}
   if(party&&party.members.length>=TEAM_MAX){p.teamInvite=null;this.hint(p,'对方队伍满了，最多 4 只');return}
   if(!party){
    const id=++this.partySeq
    party={id,leader:inv.id,members:[inv.id],spots:[],done:false,color:'#'+TEAM_COLORS[(id-1)%TEAM_COLORS.length].toString(16).padStart(6,'0')}
    this.parties.set(id,party);inv.party=id
   }
   party.members.push(p.id);p.party=party.id;p.teamInvite=null
   for(const id of party.members){const q=this.players.get(id);if(q)this.emit('team',q,inv.name+' 和 '+p.name+' 组成了搭子队',{party:party.id})}
   this.hint(p,'已加入 '+inv.name+' 的队伍 · 一起巡查三个地标')
   this.hint(inv,p.name+' 加入了队伍 · 一起巡查三个地标')
   return
  }
  if(!this.ok(p,'team',.45))return
  if(p.party){
   const party=this.parties.get(p.party)
   if(party&&party.leader!==p.id){this.hint(p,'让队长来邀请 · 点右上角队伍可以退出');return}
   if(party&&party.members.length>=TEAM_MAX){this.hint(p,'队伍满了，最多 4 只');return}
  }
  const target=this.active.filter(q=>q!==p&&!q.bot&&!q.duel&&!q.party&&near(p,q,3.15)).sort((a,b)=>dist(a,p)-dist(b,p))[0]
  if(!target){this.hint(p,p.party?'附近没有落单的猫，再靠近一点试试':'靠近一只落单的猫，按 Y 邀请组队');return}
  target.teamInvite={from:p.id,until:t+20}
  this.hint(p,'已向 '+target.name+' 发出组队邀请 · 等它按 Y')
  this.hint(target,p.name+' 邀请你组队 · 20 秒内按 Y 加入')
  this.emit('teamInvite',p,target.name+' 收到组队邀请',{to:target.id})
 }
 input(p,x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z))return
  const n=Math.max(1,Math.hypot(x,z));p._move={x:x/n,z:z/n};p._sent=this.t
 }
 drop(p,kind,where=p,tag=0){
  const o={id:++sequence,x:where.x,z:where.z,y:where.y||0,kind,from:p.id,tag,expire:this.t+65}
  if(this.drops.length>=40)this.drops.shift()
  this.drops.push(o);return o
 }
 put(p){
  if(!p.carry)return
  let x=p.x+Math.sin(p.yaw)*.68,z=p.z-Math.cos(p.yaw)*.68
  if(boxes.some(b=>b.h>p.y+.05&&nearBox(x,z,b,.1))||p.y>.25){x=p.x;z=p.z}
  this.drop(p,p.carry,{x,z,y:p.y});this.emit('drop',p,p.carry==='鱼'?'鱼掉了！':p.carry+' 放下了');p.carry=''
 }
 act(p,key){
  if(!p||p.offline)return
  let t=this.t,d=this.matches.get(p.duel)
  if(key==='spar'&&!d&&!p.act&&p.locked<=t&&p.ground&&!this.bot.duel&&this.humans.filter(a=>!a.offline).length===1&&this.ok(p,'spar',1)){
   let found=false
   if(p.y<.15)for(const angle of [1.57,-1.57,.78,-.78,0,Math.PI,2.35,-2.35]){
    const dest={x:p.x+1.98*Math.sin(angle),z:p.z-1.98*Math.cos(angle)}
    if(Math.abs(dest.x)>16.9||dest.z>16||dest.z< -13.6||!clear(p,dest)||boxes.some(b=>nearBox(dest.x,dest.z,b,.44)))continue
    at(this.bot,dest);found=true;break
   }
   if(found){this.bot.offline=false;this.start([p,this.bot]);return}
   this.hint(p,'到平地上，给花卷腾个地方');return
  }
  if(key==='team'&&!d){this.teamAction(p);return}
  if(key==='leaveTeam'){this.leaveParty(p);return}
  if(key==='cancel'){p._pending=null;p.holding=0;if(p.pose==='hold')p.pose='';if(p.act!=='faint')p.act='';p._esc=0;return}
  if(key==='flee'&&d){p._esc=t||.001;return}
  if(key==='stay'){p._esc=0;return}
  if(p.act==='faint'||d?.ko)return
  if(d&&p.locked>t&&p.locked-t<=.18&&!d.clash){
   if(key==='attack'||key==='hiss')p._pending={key,up:false}
   if(key==='release'&&p._pending?.key==='attack')p._pending.up=true
   return
  }
  if(p.locked>t)return
  if(key!=='release'&&p.holding&&key!=='attack')return
  if(d?.clash){if(key==='attack'&&this.ok(p,'tap',.085))d.clash.taps[p.id]=(d.clash.taps[p.id]||0)+1;return}
  if(key==='release'){
   if(p.holding)this.strike(p)
   return
  }
  if(p.wind||p.act==='gum')return
  if(p.act){if(['use','eat'].includes(key)){p.act='';return}p.act=''}
  if(key==='jump'&&!d&&p.ground){p.vy=7.48;p.ground=false;this.emit('jump',p)}
  if(key==='wu'||key==='nei'){
   if(!this.ok(p,'say',1.42))return
   const wu=key==='wu'
   this.pose(p,key,wu?1.55:1.3);this.emit(p.carry==='鱼'&&wu?'mumble':key,p,wu?'老吴——！':'内个内个！')
   if(d){p._speak=wu?1.3:.96;p._gain=wu?39:26;return}
   if(dist(p,stall)<6.7&&wu){this.scare=t+6;this.emit('vendor',this.npcs[2],'谁喊我？',{by:p.id})}
   if(dist(p,this.dog)<10&&wu&&p.y<.4)this.hunt(p,4)
   if(wu&&this.crowd<=t){this.crowd=t+19;this._reply=t+1.65}
   if(p.id!==-1&&dist(p,this.bot)<7&&!this.bot.duel&&!this.bot.offline)this.bot._reply=t+1.64
  }
  if(key==='hiss'&&this.ok(p,'hiss',d?1.35:1.14)){
   this.pose(p,'hiss',.83);this.emit('hiss',p,'哈——！');if(p.carry==='鱼')this.put(p)
   if(d){p.block=t+.52;p.locked=t+.91;p._speak=0;return}
   const j=this.npcs.findIndex(o=>near(p,o,2.8))
   if(j===0&&t-p.lastFed>12){p.lastFed=t;p.visits++;this.drop(p,'鱼',p);this.emit('feed',this.npcs[0],p.visits>1?'又来啦，给你留的！':'来，吃点鱼！')}
   else if(j===1){this.emit('shoo',this.npcs[1],'嘿！小家伙，吓我一跳');p.vy=4.2;p.ground=false}
   else if(j===2)this.emit('vendor',this.npcs[2],'我的鱼呢？！')
  }
  if(key==='attack'){
   if(d){if(p.counter>t){this.strike(p);return}
    if(!p.holding){p.hand=p.hand===1?-1:1;p.holding=t||.001;this.pose(p,'hold',2.2);if(p._speak>0)this.emit('cut',p);p._speak=0}
   }else if(this.ok(p,'strike',.46)){
    this.pose(p,'slap',.36)
    if(dist(p,this.ball)<1.8){this.ball.vx=Math.sin(p.yaw)*10;this.ball.vz=-Math.cos(p.yaw)*10;this.emit('hit',p,'咚！')}
    else if(near(p,points[11],2.1))this.fish(p)
    else if(!this.catchCritter(p))this.emit('swish',p)
   }
  }
  if(d){
   if(key==='gum'&&p.treat>0&&p.hp<100){p.treat--;p.act='gum';p.until=t+1.58;if(p._speak>0)this.emit('cut',p);p._speak=0;p.pose='';this.emit('gum',p,'嚼嚼嚼…')}
   return
  }
  if(key==='poop'&&p.ground){
   if(!this.ok(p,'poop',16)){this.hint(p,'还没攒够呢');return}
   p.act='poop';p.until=t+1.8;this.hint(p,'正在认真埋便便…')
  }
  if(key==='join'){
   if(!near(p,court,3.65)){this.hint(p,'去篮球场中圈报名');return}
   p.joined=!p.joined;this.hint(p,p.joined?'已报名 · 凑齐三只开打':'已退出乱斗')
  }
  if(key==='eat'&&p.carry==='鱼'){p.carry='';this.meal(p,53);return}
  if(key==='drop')this.put(p)
  if(key==='use'&&p.ground&&this.ok(p,'use',.26))this.use(p)
 }
 ok(p,key,span){if(p._cool[key]>this.t)return false;p._cool[key]=this.t+span;return true}
 meal(p,v){
  p.food=Math.min(100,p.food+v);this.pose(p,'eat',1);this.emit('food',p,'吃饱啦！')
  const party=this.parties.get(p.party)
  if(party)for(const id of party.members){
   const q=this.players.get(id)
   if(q&&q!==p&&!q.offline&&!q.duel&&dist(q,p)<3.6)q.food=Math.min(100,q.food+v*.18)
  }
 }
 fish(p){
  if(p.carry){this.hint(p,'嘴里已经叼着东西啦');return}
  const t=this.t
  if(t<this.taken){this.hint(p,'等摊主补货 · '+Math.ceil(this.taken-t)+' 秒');return}
  if(t>this.scare&&t%18<14){this.emit('vendor',this.npcs[2],'小馋猫，等我转身再来？');this.hint(p,'喊一声「老吴」引开摊主，再出爪');return}
  this.taken=t+14;p.carry='鱼';p.help++
  this.emit('market',p,'铁盘翻了！快往高处跳')
  this.hunt(p,11,true)
 }
 hunt(p,seconds,warp=false){
  if(this.dog.target&&this.dog.target!==p.id&&!warp&&this.dog.anger>this.t+5&&dist(p,this.dog)>6)return
  if(warp&&dist(p,this.dog)>11){this.dog.x=15.4;this.dog.z=-3.5}
  this.dog.target=p.id;this.dog.anger=this.t+seconds;this.emit('bark',this.dog,'汪！')
 }
 use(p){
  const obj=closest(p,this.t)
  const drop=this.drops.filter(o=>near(p,o,1.45)&&o.kind!=='便便').sort((a,b)=>dist(a,p)-dist(b,p))[0]
  if(p.carry){
   if(obj?.type==='sleep'&&(!this.rain||obj.dry)){
    if(p.carry==='鱼'){if(p.stash){this.hint(p,'窝里有早饭了');return}p.stash=true}
    else p.decoration=p.carry
    p.home=obj.id
    this.emit('save',p,'把'+p.carry+'留在了窝里');p.carry='';return
   }
   this.put(p);return
  }
  if(drop){
   this.drops.splice(this.drops.indexOf(drop),1)
   const other=this.players.get(drop.from)
   if(drop.kind==='鱼'&&other&&other.id!==p.id&&near(p,other,2.4)&&!other.offline&&!other.duel){
    this.meal(p,32);this.meal(other,32)
    for(const [a,b] of [[p,other],[other,p]]){a.social[b.id]=1;a.title='饭搭子';a.immune=this.t+6;this.pose(a,'bump',1.24)}
    this.emit('friends',p,p.name+' 和 '+other.name+' 分了一条鱼')
   } else {p.carry=drop.kind;this.hint(p,'叼着'+p.carry+' · 可送给朋友或带回窝')}
   return
  }
  if(!obj){this.hint(p,'靠近饭盆、水碗、鱼或纸箱再试');return}
  const {type,id}=obj
  if(type==='fish'){this.fish(p);return}
  if(type==='join'){this.act(p,'join');return}
  if(type==='treasure'){
   if(this['toy'+id]>this.t){this.hint(p,'等一会再来找');return}
   this['toy'+id]=this.t+32;p.carry=obj.title;this.hint(p,'叼回窝里装饰一下');return
  }
  if(type==='sleep'){
   if(this.rain&&!obj.dry){this.hint(p,'这里淋湿了，去西边车棚或楼道');return}
   if(p.stash&&p.home===id){p.stash=false;this.meal(p,53)}
   const other=this.active.filter(a=>a!==p&&a.act==='sleep'&&a._sleep===id)
   const side=other.length?(other[0].x>obj.x?-1:1):1
   at(p,{x:obj.x+side*.27,z:obj.z})
   p.yaw=-side*.18;p.home=id;p.act='sleep';p.until=this.t+5.4;p._sleep=id;this.emit('sleep',p,other.length?'挤一挤，暖和！':'呼噜…')
  }else{
   // Line up the muzzle, not the body's pivot, with the middle of the dish.
   // Leave an adjacent feeding spot when a second cat comes up to share it.
   const yaw=dist(p,obj)<.15?p.yaw:to(p,obj)
   for(const turn of [0,.78,-.78,1.57,-1.57,2.36,-2.36,Math.PI]){
    const a=yaw+turn,spot={x:obj.x-.905*Math.sin(a),z:obj.z+.905*Math.cos(a)}
    if(!clear(p,spot)||boxes.some(b=>nearBox(spot.x,spot.z,b,.34)))continue
    if(points.some(o=>o!==obj&&dist(o,spot)<.61))continue
    if(this.active.some(q=>q!==p&&(q.act==='food'||q.act==='water')&&dist(q,spot)<.63))continue
    at(p,spot);break
   }
   p.act=type;p.until=this.t+1.45;p.yaw=to(p,obj);this.emit(type,p,type==='food'?'啊呜！':'吨吨吨…')
  }
 }

 start(ps){
  if(ps.some(p=>p.duel||p.offline)||ps.length<2)return
  const d={id:++sequence,ids:ps.map(p=>p.id),start:this.t,end:this.t+30,clash:null}
  this.matches.set(d.id,d)
  for(const [i,p] of ps.entries()){
   if(ps.length>2){const a=i*2*Math.PI/ps.length;at(p,{x:10+1.08*Math.sin(a),z:9-1.08*Math.cos(a)})}
   p.duel=d.id;p.hp=100;p.rage=0;p.treat=1;p.joined=false;p.wind=p.holding=p.block=p.counter=p.eye=p._speak=p._esc=0;p.pose=p.act='';p.locked=this.t+.45;p._cool={};p._move=noInput();p.running=0
   if(p.carry)this.put(p)
   p.look=ps[(i+1)%ps.length].id;p.yaw=to(p,this.players.get(p.look));p.hand=i===0?-1:1;p.stroke='';p.recoil=0;p.impactAt=-10;p.blockedAt=-10;p.chain=0;p._pending=null;p._plan=0;p._react=0;p._next=this.t+1.13
  }
  this.emit('duel',ps[0],ps.length>2?'球场乱斗！':'你瞅啥？')
 }
 reset(p){
  p.duel=p.holding=p.wind=p.counter=p.block=p.eye=p.look=p._speak=p.locked=p._esc=p.rage=0;p.hp=100;p.immune=this.t+9;p.pose=p.act='';p._move=noInput();p.joined=false
 }
 finish(p,escaped=false){
  const d=this.matches.get(p.duel);if(!d)return
  const fight=d.ids.length<=2
  const rest=d.ids.filter(id=>id!==p.id).map(id=>this.players.get(id)).filter(Boolean)
  d.clash=null;d.ids=rest.map(x=>x.id)
  this.reset(p);p._pending=null;p.face--;this.pose(p,escaped?'flee':'sleep',2);p.locked=this.t+1.7
  this.emit('lose',p,escaped?'溜了溜了！':'我先睡了…')
  if(fight||rest.length<=1){
   for(const w of rest){this.reset(w);w.face++;w.social[p.id]=p.social[w.id]=-1;this.pose(w,'proud',1.54);this.emit('win',w,'面子 +1')}
   this.matches.delete(d.id)
  }
 }
 strike(p){
  if(!p.duel||p.wind)return
  const t=this.t,riposte=p.counter>t,held=p.holding?t-p.holding:0
  p.drew=held>.16
  p.stroke=strokeAt(p,t)
  p.strokeSpan=windTime[p.stroke]
  if(riposte)p.hand*=-1
  p.holding=p.counter=p._speak=p.chain=0;p.wind=t+p.strokeSpan;p._rip=riposte
  p.locked=p.wind+(p.stroke==='jab'?.225:p.stroke==='counter'?.25:.355)
  this.pose(p,'swing',p.strokeSpan+.1);this.emit('swish',p,'',{stroke:p.stroke})
 }
 hit(a,b,dmg){
  if(!b||!a.duel||a.duel!==b.duel)return
  b.hp=Math.max(0,b.hp-dmg);b.act=''
  if(a.rage>50&&b._speak>0){b._speak=0;b.pose='';this.emit('cut',b,'…')}
  const style=a.stroke||'jab',force=['critical','heavy','counter','tumble'].includes(style)
  b.recoil=this.t+.38;b.hitHand=a.hand;b.shove=style==='critical'||style==='tumble'?.245:force?.158:.095
  b.chain=0
  if(force&&(!b.wind||b.wind>this.t+.125)){
   b.wind=b.holding=b._speak=0;b.pose='';b._pending=null
   b.locked=Math.max(b.locked,this.t+(style==='critical'?.43:.285))
   this.emit('cut',b)
  }
  this.emit('hit',b,'−'+dmg,{by:a.id,amount:dmg,stroke:style,hand:a.hand,ko:!b.hp})
  if(!b.hp){
   const match=this.matches.get(b.duel)
   if(match?.ids.length===2){
    match.ko=b.id;match.stopAt=this.t+.65
    for(const q of [a,b]){q.holding=q.wind=0;q._pending=null;q.locked=match.stopAt}
    this.pose(b,'down',.64)
   }else this.finish(b)
  }
 }
 fight(d,dt){
  const t=this.t,ps=d.ids.map(id=>this.players.get(id))
  if(d.ko){if(t>=d.stopAt)this.finish(this.players.get(d.ko));return}
  if(d.end<t){
   const top=Math.max(...ps.map(p=>p.hp)),winners=ps.filter(p=>p.hp===top)
   for(const p of ps){this.reset(p);if(winners.length===1&&p===winners[0])p.face++}
   this.matches.delete(d.id);this.emit('win',winners[0],winners.length>1?'平手，散了吧！':'时间到，我赢啦！');return
  }
  for(const p of ps){
   if(p._pending&&p.locked<=t){
    const {key,up}=p._pending;p._pending=null
    this.act(p,key);if(up)this.act(p,'release')
   }
   if(p._esc&&t-p._esc>1.05){this.finish(p,true);return}
   const others=ps.filter(q=>q!==p)
   if(ps.length>2&&Math.hypot(p._move.x,p._move.z)>.2)p.yaw=Math.atan2(p._move.x,-p._move.z)
   others.sort((a,b)=>(1-Math.cos(p.yaw-to(p,a))+.2*dist(p,a))-(1-Math.cos(p.yaw-to(p,b))+.2*dist(p,b)))
   p.look=others[0].id;if(ps.length===2)p.yaw=to(p,others[0])
   if(p._speak>0&&['wu','nei'].includes(p.pose)){
    p._speak-=dt;p.rage=Math.min(100,p.rage+dt*p._gain)
   }
   if(p.bot){
    const foe=others[0]
    if(d.clash){
     if(p._next<=t){this.act(p,'attack');p._next=t+.22+Math.random()*.12}
    }else if(t>=p.locked){
     if(p.counter>t){this.act(p,'attack');p._next=t+1}
     else if(p.holding&&t>=p._letGo){this.act(p,'release');p._next=t+.7+Math.random()*.41}
     else if(!p.holding&&foe.wind>t&&foe.wind!==p._react&&foe.wind-t<.175){
      p._react=foe.wind
      if(Math.random()<.29)this.act(p,'hiss')
     }else if(!p.holding&&p._next<t){
      p._plan++;const n=p._plan%6
      if(p.hp<=42&&p.treat&&Math.random()<.43){this.act(p,'gum');p._next=t+1.81}
      else if(n===1||n===4){this.act(p,n===1?'wu':'nei');p._next=t+(n===1?1.42:.94)}
      else if(n===3&&Math.random()<.37){this.act(p,'hiss');p._next=t+1.03}
      else {
       this.act(p,'attack')
       if(n===2||n===5){p._letGo=t+.54+Math.random()*.35;p._next=t+1.8}
       else{this.act(p,'release');p._next=t+.67+Math.random()*.52}
      }
     }
    }
   }
  }
  if(d.clash){
   const c=d.clash
   if(t>=c.end){
    const [a,b]=c.ids.map(id=>this.players.get(id)),n=c.taps[a.id]-c.taps[b.id];d.clash=null
    a.rage=b.rage=0;a.pose=b.pose=''
    if(n){const winner=n>0?a:b;winner.stroke='tumble';this.hit(winner,n>0?b:a,23)}
    else this.emit('tie',a,'平手！')
   }
   return
  }
  for(const a of ps){
   const b=this.players.get(a.look)
   if(a.holding&&t-a.holding>1.95)this.strike(a)
   if(!a.wind||a.wind>t||!a.duel||!b)continue
   a.wind=0;a.impactAt=t;this.pose(a,'slap',.26)
   if(b.block>=t&&!a._rip){
    b.locked=0;b.block=0;b.counter=t+.87;b.rage=Math.min(100,b.rage+25)
    b.blockedAt=t; a.locked=t+.46;a._pending=null
    this.emit('block',b,'挡住了！反击！',{by:a.id,hand:a.hand});a.rage=0;continue
   }
   if(b.wind&&b.wind-t<=.16&&b.look===a.id&&ps.length===2){
    b.wind=0;a.locked=b.locked=0;a._pending=b._pending=null;b.impactAt=a.impactAt=-10;a._next=b._next=t+.31
    d.clash={end:t+2,ids:[a.id,b.id],taps:{[a.id]:0,[b.id]:0}}
    this.pose(a,'clash',2);this.pose(b,'clash',2);this.emit('clash',a,'疯狂点出爪！');return
   }
   const damage=damageFor(a.stroke,a.rage)
   if(a.stroke==='jab')a.chain=t+.83
   this.hit(a,b,damage);if(!a._rip)a.rage=0
   if(d.ko)return
   if(!b.duel)return
  }
 }
 simulateBot(p){
  const t=this.t
  if(p.duel||p.offline)return
  const other=this.humans.find(h=>!h.offline&&!h.duel&&near(h,p,2.65)&&facing(h,p,.52)&&clear(h,p))
  if(p._reply&&p._reply<t){p._reply=0;this.act(p,'nei')}
  if(other){p.yaw=to(p,other);p._move=noInput()}
  else if(t>p._next||!p._dest){
   const path=[{x:3,z:-.67},{x:6,z:-4.6},{x:9,z:-2},{x:6,z:4.2},{x:2,z:3.5}]
   p._dest=path[(p._i||0)%path.length];p._i=(p._i||0)+1;p._next=t+11
  }
  if(!other&&p._dest){
   const a=to(p,p._dest)
   p._move=dist(p,p._dest)<.22?noInput():{x:Math.sin(a)*.37,z:-Math.cos(a)*.37}
  }
  p._sent=t
 }
 tick(dt=.05){
  this.t+=dt
  const t=this.t,w=weather(t);this.rain=w.rain;const ps=this.active
  this.npcs=citizens(t)
  if(t<this.scare||t%18>14)this.npcs[2].yaw=1.4
  if(t>=this.bowl){this.bowl=t+55;this.emit('bowl',this.npcs[0],'楼下开饭啦！');this.drop({id:0},'鱼',{x:-2.32,z:-10.9})}
  if(this._reply&&t>this._reply){this._reply=0;this.emit('window',door,['哎！谁喊老吴？','我家老吴买菜去了！','楼下的小猫又开会啦？'][Math.floor(t/19)%3])}
  for(const p of this.humans)if(p.offline&&p.expire<t){this.leaveParty(p,true);this.looks.delete(p.id);this.players.delete(p.id)}
  this.bot.offline=!this.bot.duel&&this.humans.filter(p=>!p.offline).length>=5
  this.drops=this.drops.filter(o=>o.expire>t)
  this.simulateBot(this.bot)
  for(const p of ps){
   if(p.pose&&t>=p.poseEnd)p.pose=''
   if(p.teamInvite&&p.teamInvite.until<=t)p.teamInvite=null
   if(t-p._sent>.53)p._move=noInput()
   if(p.duel){if(p.act==='gum'&&p.until<=t){p.act='';p.hp=Math.min(p.hp+28,100);this.emit('heal',p,'战意 +28')}continue}
   p.running=0
   const m=Math.hypot(p._move.x,p._move.z)
   if(m>.02&&p.act!=='faint'){if(p.act==='sleep')this.emit('cut',p);p.act=''}
   if(!p.act&&p.locked<t)drive(p,p._move,dt)
   else move(p,0,0,dt)
   if(m>.01){p._idle=0;if(['stretch','knead','groom','bump'].includes(p.pose))p.pose=''}
   else if(!p.act&&!p.pose&&(p._idle+=dt)>6.8){
    p._idle=0
    const action=p.rest<24?'yawn':p.thirst<24?'groom':p.food<24?'beg':['stretch','knead','groom'][Math.floor(t/6.8)%3]
    this.pose(p,action,1.9);if(action==='beg')this.emit('hungry',p,'咕噜噜…')
   }
   if(!p.bot&&p.act!=='faint'){
    p.food=Math.max(0,p.food-dt*(.142+.052*m));p.thirst=Math.max(0,p.thirst-dt*(.15+.083*m));p.rest=Math.max(0,p.rest-dt*.118)
    p.dry=Math.min(p.food,p.thirst,p.rest)<=0?p.dry+dt:0
    if(p.dry>25){this.put(p);at(p,points[p.home]);p.act='faint';p.until=t+3;p.food=p.thirst=p.rest=40;p.dry=0;this.hint(p,'邻居把你抱回了窝，歇会儿吧')}
   }
   if(p.act==='sleep'){
    if(w.rain&&!points[p._sleep]?.dry){p.act='';this.hint(p,'下雨啦！到车棚去睡吧')}
    else p.rest=Math.min(100,p.rest+dt*19)
   }
   if(p.act&&t>=p.until){
    const k=p.act;p.act=''
    if(k==='sleep')this.pose(p,'stretch',1.5)
    if(k==='food'){this.meal(p,64);if(p.visits<4)p.visits++}
    if(k==='water'){p.thirst=100;this.emit('drink',p,'喝足啦！')}
    if(k==='poop'){this.drop(p,'便便',p);this.emit('poop',p,'埋好了');p.face++}
   }
   if(!p.bot&&p.visits>=2&&near(p,this.npcs[0],4)&&this.ok(p,'hello',60)){this.emit('bowl',this.npcs[0],p.name+'，给你留饭了！')}
   if(!near(p,court,3.7))p.joined=false
  }
  // A party is a small walking club: visit the fish stall, the court and the
  // new east park together to finish a shared patrol. The first member at a
  // stop checks it off for everyone, and the reward is handed out once.
  for(const party of this.parties.values()){
   if(party.done)continue
   const members=party.members.map(id=>this.players.get(id)).filter(q=>q&&!q.offline)
   if(!members.length)continue
   for(const spot of partySpots){
    if(party.spots.includes(spot.id))continue
    const who=members.find(q=>dist(q,spot)<spot.r)
    if(!who)continue
    party.spots.push(spot.id)
    this.emit('teamVisit',who,'队伍巡查 · '+spot.title+' '+party.spots.length+'/'+partySpots.length,{party:party.id,spot:spot.id})
    if(party.spots.length===partySpots.length&&!party.done){
     party.done=true
     for(const q of members){
      q.food=Math.min(100,q.food+18);q.thirst=Math.min(100,q.thirst+18);q.rest=Math.min(100,q.rest+18);q.face++
      if(!q.title)q.title='巡逻搭子'
     }
     this.emit('teamDone',who,'全队巡查完成！口粮、水和面子都涨了',{party:party.id})
    }
   }
  }
  const join=ps.filter(p=>p.joined&&!p.duel&&!p.act)
  if(join.length<3)this.signup=0
  else if(!this.signup)this.signup=t+3
  else if(this.signup<t){this.start(join.slice(0,4));this.signup=0}
  for(const p of ps){
   if(p.duel)continue
   const ready=a=>a.immune<=t&&!a.act&&a.running<.06&&a.ground&&!a.joined&&!a.duel&&a.locked<=t&&a.pose!=='bump'
   const peer=ps.filter(q=>q!==p&&!q.duel&&near(p,q,2.52)&&clear(p,q)).sort((a,b)=>dist(a,p)-dist(b,p))[0]
   if(peer&&p.social[peer.id]===1&&near(p,peer,1.05)&&!p.act&&!p.pose&&p.running<.05&&this.ok(p,'buddy',45)){this.pose(p,'bump',1.4);p.immune=t+2}
   if(peer&&p.party&&p.party===peer.party){p.eye=0;p.look=0}
   else if(peer&&ready(p)&&ready(peer)&&facing(p,peer,.52)&&facing(peer,p,.52)){
    if(p.look!==peer.id)p.eye=0
    p.look=peer.id;p.eye+=dt
    if(p.eye>=1)this.start([p,peer])
   }else {p.eye=0;p.look=0}
  }
  for(const d of this.matches.values())this.fight(d,dt)
  this.animal(dt)
  this.wildlife(dt)
 }
 animal(dt){
  const t=this.t,b=this.ball
  for(const k of ['x','z']){b[k]+=b['v'+k]*dt;b['v'+k]*=Math.exp(-1.18*dt);if(Math.abs(b[k]-court[k])>6){b[k]=clamp(b[k],court[k]-6,court[k]+6);b['v'+k]*=-.78}}
  const dog=this.dog,p=this.players.get(dog.target)
  if(!dog.target){
   const q=this.humans.find(a=>!a.offline&&!a.duel&&a.y<.28&&!a.act&&near(a,dog,2.8)&&a.immune<t)
   if(q)this.hunt(q,7)
  }else if(!p||p.offline||p.duel||t>dog.anger||p.y>=.55||p.act==='sleep'){
   if(p&&!p.offline){this.emit('safe',p,'甩掉大狗啦！');p.immune=t+6}
   dog.target=0
  }
  const dest=dog.target&&p?p:dogAt(t),m=Math.min(dist(dog,dest),dt*(dog.target?3.82:2.1))
  dog.yaw=to(dog,dest)
  const sx=Math.sin(dog.yaw)*m,sz=-Math.cos(dog.yaw)*m
  const can=(x,z)=>!boxes.some(o=>o.h>.45&&nearBox(x,z,o,.27))
  if(can(dog.x+sx,dog.z))dog.x+=sx
  if(can(dog.x,dog.z+sz))dog.z+=sz
  if(!dog.target&&dist(dog,dest)>6&&Math.min(...this.active.map(a=>dist(a,dog)))>6)Object.assign(dog,dest)
  if(dog.target&&p&&dist(p,dog)<.9&&p.y<.45){
   this.put(p);p.immune=t+9;dog.target=0;this.pose(p,'hiss',.78);this.emit('bark',p,'吓我一跳！')
  }
 }
 snapshot(){
  const clean=o=>({...Object.fromEntries(Object.entries(o).filter(([k])=>!k.startsWith('_'))),sayReady:o._cool.say||0})
  return {t:this.t,players:this.active.map(clean),matches:[...this.matches.values()],parties:[...this.parties.values()],dog:this.dog,ball:this.ball,npcs:this.npcs,items:this.drops,taken:this.taken,scare:this.scare,signup:this.signup,toys:[this.toy13||0,this.toy14||0],critters:this.critters.filter(c=>c.alive).map(c=>({id:c.id,kind:c.kind,x:c.x,z:c.z}))}
 }
}
