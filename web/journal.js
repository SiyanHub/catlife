// The resident journal is this game's save file. It lives in localStorage so
// solo play, rooms and the little shop all share one persistent progression.
export const STORAGE_KEY='catProfileV1'

export const MISSIONS=[
 {id:'food',title:'吃一顿饱饭',hint:'去榕树下的红饭盆按 E，或者吃掉嘴里叼着的鱼',coins:10,xp:12},
 {id:'drink',title:'喝一口清水',hint:'找到蓝水碗按 E，喝足一次',coins:8,xp:10},
 {id:'sleep',title:'在猫窝里睡一觉',hint:'找个纸箱按 E，打个呼噜',coins:10,xp:12},
 {id:'fish',title:'从老吴摊上偷到一条鱼',hint:'靠近鱼摊，喊「老吴」引开摊主，再出爪',coins:18,xp:20},
 {id:'paint',title:'手绘自己的花色',hint:'打开小区档案或首页的手绘工坊，画几笔再保存',coins:12,xp:14},
 {id:'park',title:'去东边小公园看看',hint:'穿过旧东墙中间的巷口，到凉亭边打卡',coins:16,xp:18},
 {id:'nest',title:'给小窝添一件装饰',hint:'把毛线球或汽水瓶盖叼回纸箱，按 E 摆好',coins:14,xp:16},
 {id:'critter',title:'捉到一只蝴蝶或小老鼠',hint:'在草地和垃圾桶附近找找，靠近后出爪 F',coins:16,xp:18},
 {id:'duel',title:'完成一场猫猫切磋',hint:'和花卷或朋友面对面停住一秒，开打后再打完一局',coins:14,xp:16},
 {id:'win',title:'赢下一场猫猫切磋',hint:'轻拍、蓄力重拍、哈气反击，把对手战意打空',coins:24,xp:26}
]

export const ACCESSORIES=[
 {id:'none',name:'素毛',price:0,desc:'什么都不戴，清清爽爽。'},
 {id:'collar',name:'红绳小铃',price:0,desc:'一根红绳加一颗铜铃，走路会有轻响。'},
 {id:'daisy',name:'耳边雏菊',price:36,desc:'别在耳边的一朵小白花，春天限定。'},
 {id:'straw',name:'麦秆小帽',price:64,desc:'晒太阳时压住耳朵的草帽，带一圈暗红帽带。'},
 {id:'gold',name:'金桂叶',price:0,special:true,desc:'完成全部小区委托的纪念桂叶。'}
]

export const TITLES=['小区新人','巷口熟猫','榕树里常客','街坊团宠','榕树里传奇']

export function xpNeeded(level){return 50+(Math.max(1,level)-1)*30}
export function levelTitle(level){return TITLES[Math.min(TITLES.length-1,Math.max(0,level-1))]}

function fresh(){
 return {v:1,level:1,xp:0,coins:24,accessory:'none',owned:['none','collar'],
  missions:{},achievements:{},records:{fish:0,wins:0,duels:0,friends:0,patrols:0,catches:0},
  friendCount:0,champion:false}
}
function normalize(raw){
 const d=fresh();if(!raw||typeof raw!=='object')return d
 d.level=Math.max(1,Math.min(99,Math.floor(Number(raw.level)||1)))
 d.xp=Math.max(0,Math.floor(Number(raw.xp)||0))
 d.coins=Math.max(0,Math.floor(Number(raw.coins)||0))
 d.missions=Object.fromEntries(MISSIONS.filter(m=>raw.missions?.[m.id]).map(m=>[m.id,true]))
 for(const id of ['friend','team','champion'])if(raw.achievements?.[id])d.achievements[id]=true
 for(const k of Object.keys(d.records))d.records[k]=Math.max(0,Math.floor(Number(raw.records?.[k])||0))
 d.friendCount=Math.max(0,Math.floor(Number(raw.friendCount)||0))
 d.champion=!!raw.champion||!!d.achievements.champion
 d.owned=[...new Set(['none','collar',...(Array.isArray(raw.owned)?raw.owned:[]).filter(id=>ACCESSORIES.some(a=>a.id===id))])]
 if(d.champion&&!d.owned.includes('gold'))d.owned.push('gold')
 d.accessory=d.owned.includes(raw.accessory)?raw.accessory:'none'
 return d
}

export class Journal {
 constructor(storage=null,raw=null){
  this.storage=storage
  let loaded=raw
  if(loaded===null&&storage){try{loaded=JSON.parse(storage.getItem(STORAGE_KEY)||'null')}catch{loaded=null}}
  this.data=normalize(loaded)
 }
 save(){try{this.storage?.setItem(STORAGE_KEY,JSON.stringify(this.data))}catch{}}
 get level(){return this.data.level}
 get title(){return this.data.champion?'榕树里之星':levelTitle(this.data.level)}
 get coins(){return this.data.coins}
 get doneCount(){return MISSIONS.filter(m=>this.data.missions[m.id]).length}
 get allDone(){return this.doneCount===MISSIONS.length}
 get champion(){return this.data.champion}
 get nextXp(){return xpNeeded(this.data.level)}
 nextMission(){return MISSIONS.find(m=>!this.data.missions[m.id])||null}
 accessory(id){return ACCESSORIES.find(a=>a.id===id)||null}
 owns(id){return this.data.owned.includes(id)}
 _coins(n){this.data.coins=Math.max(0,this.data.coins+Math.floor(n))}
 _grant(coins,xp,levels){
  this._coins(coins);this.data.xp+=Math.max(0,Math.floor(xp))
  while(this.data.xp>=xpNeeded(this.data.level)&&this.data.level<99){
   this.data.xp-=xpNeeded(this.data.level);this.data.level++;this._coins(8);levels.push(this.data.level)
  }
 }
 complete(id){
  const m=MISSIONS.find(x=>x.id===id)
  if(!m||this.data.missions[id])return null
  this.data.missions[id]=true
  const levels=[];this._grant(m.coins,m.xp,levels)
  let bonus=false
  if(this.allDone&&!this.data.champion){
   bonus=true;this.data.champion=true;this.data.achievements.champion=true
   if(!this.data.owned.includes('gold'))this.data.owned.push('gold')
   this._grant(60,80,levels)
  }
  this.save()
  return {mission:m,coins:m.coins+(bonus?60:0),xp:m.xp+(bonus?80:0),levels,bonus}
 }
 activity(kind,coins=0,xp=0){
  if(this.data.records[kind]===undefined)return null
  this.data.records[kind]++
  const levels=[];this._grant(coins,xp,levels);this.save()
  return {kind,coins,xp,levels}
 }
 syncFriends(count){
  count=Math.max(0,Math.floor(count||0))
  if(count<=this.data.friendCount)return null
  const added=count-this.data.friendCount,first=!this.data.achievements.friend
  this.data.friendCount=count;this.data.records.friends+=added;if(first)this.data.achievements.friend=true
  const levels=[];this._grant(6*added,8*added,levels);this.save()
  return {first,added,coins:6*added,xp:8*added,levels}
 }
 teamPatrol(){
  const first=!this.data.achievements.team;this.data.achievements.team=true
  this.data.records.patrols++
  const levels=[];this._grant(10,15,levels);this.save()
  return {first,coins:10,xp:15,levels}
 }
 buy(id){
  const a=this.accessory(id)
  if(!a)return {ok:false,msg:'没有这件小饰品'}
  if(this.owns(id))return {ok:false,msg:'这件已经在你衣柜里了'}
  if(a.special&&!this.data.champion)return {ok:false,msg:'完成全部小区委托后会自动获得'}
  if(this.data.coins<a.price)return {ok:false,msg:'鱼干还差 '+(a.price-this.data.coins)+' 条'}
  this._coins(-a.price);this.data.owned.push(id);this.save()
  return {ok:true,accessory:a}
 }
 equip(id){
  if(!this.owns(id))return false
  this.data.accessory=id;this.save();return true
 }
}

export function loadJournal(storage=typeof localStorage!=='undefined'?localStorage:null){
 return new Journal(storage)
}
