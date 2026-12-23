import {icon} from './icons.js'
import {points,boxes,dist,weather,closest,clamp,bounds,partySpots,areas,treasures} from './town.js'
import {charged as isCharged,HEAVY_AT,strokeAt,damageFor} from './combat.js'
export const $=id=>document.getElementById(id)
export const touch=matchMedia('(pointer:coarse)').matches
const say=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t}
const cache={}
const write=(id,t)=>{if(cache[id]!==t)$(id).innerHTML=cache[id]=t}
const visible=(id,v)=>$(id).hidden=!v
const need={food:['饿了，找饭盆','#ffcc70'],thirst:['渴了，找水碗','#82deff'],rest:['困了，找纸箱','#d2baff']}
const palette={food:'#ffc84d',water:'#5acefa',sleep:'#d6b1f8',join:'#fea37e',fish:'#ffdd72',treasure:'#f5eba2'}
const marks={food:'饭',water:'水',sleep:'窝',join:'球场',fish:'鱼摊',treasure:'宝'}
const acts={food:'吃饭',water:'喝水',sleep:'睡觉',fish:'偷鱼',join:'报名乱斗',treasure:'叼起'}
const working={food:'啊呜啊呜',water:'吨吨吨',sleep:'呼噜呼噜',poop:'努力埋屎中',faint:'被邻居捡回窝了',gum:'嚼口香糖'}
const fmt=n=>('0'+n).slice(-2)
let until=0
export function toast(s,ms=2250){
 say('toast',s);$('toast').classList.add('show');clearTimeout(until)
 until=setTimeout(()=>$('toast').classList.remove('show'),ms)
}
function map(canvas,s,p,yaw,big=false){
 const c=canvas.getContext('2d'),w=canvas.width,r=w/52
 const cx=(bounds.minX+bounds.maxX)/2,cz=(bounds.minZ+bounds.maxZ)/2
 const X=x=>w/2+(x-cx)*r,Z=z=>w*.5+(z-cz)*r
 const rect=(a,inset=0)=>{
  const x0=Math.max(a.x-a.w/2,bounds.minX),z0=Math.max(a.z-a.d/2,bounds.minZ)
  const x1=Math.min(a.x+a.w/2,bounds.maxX),z1=Math.min(a.z+a.d/2,bounds.maxZ)
  if(x1>x0&&z1>z0)c.fillRect(X(x0)+inset,Z(z0)+inset,(x1-x0)*r-2*inset,(z1-z0)*r-2*inset)
 }
 const dot=(o,k,col,outline=true)=>{
  c.beginPath();c.arc(X(o.x),Z(o.z),k*r,0,Math.PI*2)
  c.fillStyle=col;c.fill()
  if(outline){c.strokeStyle='#203831';c.lineWidth=big?2.4:2.8;c.stroke()}
 }
 const takenLabel=[]
 const label=(o,msg,y=.45)=>{
  c.font='bold '+Math.round(r*1.25)+'px "Microsoft YaHei",sans-serif';c.textAlign='center'
  const tw=c.measureText(msg).width,box=[X(o.x)-tw/2,Z(o.z+y)-r*1.25,X(o.x)+tw/2,Z(o.z+y)+r*.35]
  if(takenLabel.some(b=>box[0]<b[2]&&box[2]>b[0]&&box[1]<b[3]&&box[3]>b[1]))return
  takenLabel.push(box)
  c.fillStyle='#213631';c.fillText(msg,X(o.x),Z(o.z+y))
 }
 c.fillStyle='#27433d';c.fillRect(0,0,w,w)
 c.fillStyle='#27433d';c.fillRect(X(bounds.minX)-r,Z(bounds.minZ)-r,(bounds.maxX-bounds.minX+2)*r,(bounds.maxZ-bounds.minZ+2)*r)
 c.fillStyle=areas.paving.color;rect(areas.paving)
 c.fillStyle=areas.road.color;rect(areas.road)
 c.fillStyle=areas.lawn.color;rect(areas.lawn)
 c.fillStyle=areas.court.color;rect(areas.court)
 c.strokeStyle='#f4eed98c';c.lineWidth=r*.12;c.strokeRect(X(5.2),Z(3),9.6*r,12*r)
 c.beginPath();c.arc(X(10),Z(9),2.5*r,0,2*Math.PI);c.stroke()
 // East park pavilion and party patrol stops.
 c.fillStyle='#8a4936';c.beginPath();c.arc(X(26),Z(11.15),2.1*r,0,2*Math.PI);c.fill()
 for(const spot of partySpots){c.strokeStyle='#ffecb480';c.lineWidth=r*.13;c.beginPath();c.arc(X(spot.x),Z(spot.z),spot.r*r,0,2*Math.PI);c.stroke()}
 for(const o of boxes){
  if(o.kind==='lamp'||o.kind==='pole')continue
  if(o.kind==='block'){c.fillStyle='#8f735d';c.fillRect(X(o.x-o.w*.5),Z(o.z-o.d*.5),r*o.w,r*o.d);continue}
  if(o.kind==='tree'){dot(o,1.47,'#47835a',false);continue}
  c.fillStyle=o.kind==='bed'?'#6e956d':'#917960'
  c.fillRect(X(o.x-o.w*.5),Z(o.z-o.d*.5),r*o.w,r*o.d)
 }
 for(const o of points){
  if(o.puddle&&!weather(s.t).wet)continue
  if(o.type==='treasure'&&s.toys[treasures.indexOf(o)]>s.t)continue
  const type=o.type,spot=o
  dot(spot,big?(type==='join'||type==='fish'?1.59:.97):.82,palette[type])
  if(big)label(spot,o.id===p.home?'家':marks[type])
 }
 for(const q of s.players)if(q!==p){dot(q,.79,q.bot?'#e5e2c7':p.party&&q.party===p.party?'#6fd7b2':'#fc8067')}
 dot(s.dog,.7,'#81472c')
 if(big){for(const q of s.npcs)dot(q,.49,'#4177b9');c.fillStyle='#ffe8b1';c.font='bold 22px sans-serif';c.fillText('北',w/2,39)}
 c.save();c.translate(X(p.x),Z(p.z));c.rotate(yaw)
 c.fillStyle='#ffffff40';c.beginPath();c.moveTo(0,0);c.lineTo(-3.66*r,-6*r);c.lineTo(3.66*r,-6*r);c.fill()
 c.fillStyle='#fffbed';c.strokeStyle='#162821';c.lineWidth=big?3:2.4
 c.beginPath();c.moveTo(0,-1.85*r);c.lineTo(1.18*r,1.4*r);c.lineTo(0,.78*r);c.lineTo(-1.18*r,1.4*r);c.closePath();c.fill();c.stroke();c.restore()
}
let justFought=false
let objectiveProvider=null
export function setObjectiveProvider(fn){objectiveProvider=fn}
function duel(s,p,d){
 const q=s.players.find(o=>p.look===o.id)
 if(!q)return
 justFought=!!q.bot
 $('fight').classList.toggle('multi',d.ids.length>2)
 const c=d.clash,now=s.t,sec=Math.max(0,Math.ceil(d.end-s.t)),counter=p.counter>now,combo=p.chain>now
 const charged=isCharged(p,now),hot=p.rage>=100
 const sheet=(cat,i)=>{
  const fury=Math.floor(cat.rage)
  const damage=damageFor(strokeAt(cat,now),cat.rage)
  return '<article class="fighter '+(i?'enemy':'mine')+(fury>=100?' max':'')+'">'+
   '<div class="tags"><em>'+(i?(d.ids.length>2?'目标':'对手'):'我方')+'</em><b>'+cat.name+'</b><span>'+(c?(c.taps[cat.id]+' 连点'):cat.counter>now?'反击！':fury>=100?'红温！':'下爪 '+damage)+'</span></div>'+
   '<div class="vital"><span class="vline"><i style="width:'+cat.hp+'%"></i></span><strong>'+cat.hp+'</strong></div>'+
   '<div class="fuel"><b>士气 '+fury+'</b><span class="vline"><i style="width:'+fury+'%"></i></span></div></article>'
 }
 write('duelBars',sheet(p,0)+'<aside><strong>'+(c?Math.max(0,c.end-now).toFixed(1):sec)+'</strong><small>'+(c?'缠斗':'秒')+'</small></aside>'+sheet(q,1))
 const react=q.wind>now&&q.look===p.id
 let flow='',state=''
 if(d.ko){flow=p.hp?'拿下！':'倒地！';state='finish'}
 else if(c){flow='连点出爪　蹬开对手！';state='rush'}
 else if(counter){flow='挡住了！ 出爪反击';state='guard'}
 else if(react){flow=q.stroke==='counter'?'对方反击！':'来爪！ 快哈气';state='warn'}
 else if(p.act==='gum'){flow='嚼口香糖…'}
 else if(charged){flow='重拍就绪　松开出爪';state='rush'}
 else if(p.holding){flow='举爪…'}
 else if(combo&&p.locked<=now){flow='再拍一下！'}
 else if(hot){flow='红温！ 下一掌暴击';state='rush'}
 else if(d.ids.length>2)flow='转向选择目标'
 else if(now-d.start<.84){flow='你瞅啥？';state='start'}
 say('ticker',flow);$('ticker').className=state
 say('swipe',c?'连点':counter?'反击':hot?'暴击':charged?'重拍':p.holding?'松爪':combo?'补爪':'出爪')
 $('buttons').classList.toggle('counter',counter||react)
 $('buttons').classList.toggle('combo',!!(combo||hot||charged||c))
 $('buttons').classList.toggle('charging',!!p.holding)
 $('buttons').style.setProperty('--charge',p.holding?clamp((now-p.holding)/HEAVY_AT,0,1)*360+'deg':'0deg')
 $('gum').disabled=p.treat===0||p.hp===100||!!c
 $('gum').style.opacity=$('gum').disabled?.44:1
 say('hint',c||d.ko?'':now-d.start<5?'喊话攒士气　·　按住出爪蓄力':p.hp<70&&p.treat?'口香糖能回 28 战意':'看准落爪时机，哈气挡住再反击')
}
let last=-1,arrival=-1
export function hud(s,p,yaw,force=false){
 const d=s.matches.find(o=>o.id===p.duel)
 const remaining=clamp((p.sayReady-s.t)/1.42,0,1)
 $('buttons').classList.toggle('breath',remaining>0)
 $('buttons').style.setProperty('--breath',(remaining*360).toFixed(0)+'deg')
 if(arrival<0)arrival=s.t
 say('population',s.players.filter(o=>!o.bot).length+'/8')
 say('catname',p.name);say('face','面子 '+p.face)
 const w=weather(s.t)
 const needy=Object.keys(need).sort((a,b)=>p[a]-p[b])[0]
 write('needs',Object.entries(need).map(([k,[title,color]])=>'<div title="'+title+'" style="--tone:'+(p[k]<20?'#ff946d':color)+';--pct:'+p[k]+'%">'+icon(k==='rest'?'sleep':k==='thirst'?'water':k)+Math.ceil(p[k])+'</div>').join(''))
 const mouth=[]
 if(p.carry)mouth.push('叼着 '+p.carry);else if(p.title)mouth.push(p.title)
 mouth.push('Lv.'+(p.level||1));mouth.push('◆ '+(p.coins??0))
 say('mouth',mouth.join(' · '))
 say('when','第 '+w.day+' 天　'+fmt(Math.floor(w.hour))+':'+fmt(Math.floor(w.hour%1*60))+'　'+(w.rain?'下雨了':w.hour<6||w.hour>=19?'夜晚':'晴'))
 for(const id of ['fight','gum','escape'])visible(id,!!d)
 for(const id of ['poop','mini','objective'])visible(id,!d)
 visible('moveHint',!d&&s.t-arrival<30)
 document.querySelector('.jump').hidden=!!d
 visible('again',!d&&justFought&&s.players.filter(q=>!q.bot).length===1&&!p.act&&s.t>p.locked)
 if(!d)$('buttons').classList.remove('combo','counter','charging')
 visible('eat',!d&&p.carry==='鱼')
 say('alert',!d&&s.dog.target===p.id?'大黄追来了，快跳！':'')
 if(d){visible('use',false);duel(s,p,d);return}
 say('swipe','出爪')
 const obj=closest(p,s.t),drop=s.items.filter(o=>o.kind!=='便便'&&dist(p,o)<1.45&&Math.abs(p.y-o.y)<.62).sort((a,b)=>dist(p,a)-dist(p,b))[0]
 let use=''
 if(p.act&&p.act!=='faint')use='停一下'
 else if(p.carry)use=obj?.type==='sleep'?(p.carry==='鱼'?'存鱼':'布置猫窝'):'放下'+p.carry
 else if(drop)use='叼起'+drop.kind
 else if(obj)use=obj.type==='join'&&p.joined?'取消报名':obj.type==='treasure'?'叼起'+obj.title:acts[obj.type]
 visible('use',!!use&&p.ground&&p.act!=='faint')
 say('use',use+(touch?'':'　E'))
 let hint=''
 if(p.act)hint=working[p.act]+'　'+Math.max(0,p.until-s.t).toFixed(1)+' 秒'
 else if(p.teamInvite)hint='组队邀请 · '+Math.max(0,Math.ceil(p.teamInvite.until-s.t))+' 秒内按 Y 加入（手机点右上角队伍）'
 else if(p.eye)hint='对视 '+(p.eye*100).toFixed(0)+'% · 走开就能避战'
 else if(p.joined)hint='已报名 '+s.players.filter(o=>o.joined).length+' 只 · '+(s.signup?Math.ceil(s.signup-s.t)+' 秒开打':'凑齐三只开打')
 else if(obj?.type==='fish'&&!p.carry)hint=s.t<s.taken?'补货中　'+Math.ceil(s.taken-s.t)+' 秒':s.t<s.scare||s.t%18>14?'快出爪！':'喊老吴引开摊主'
 else if((s.critters||[]).some(c=>dist(c,p)<2.3&&(c.kind==='蝴蝶'||p.y<.65)))hint=(s.critters||[]).find(c=>dist(c,p)<2.3&&(c.kind==='蝴蝶'||p.y<.65)).kind==='老鼠'?'小老鼠！快出爪 F 抓住它':'蝴蝶飞到旁边了 · 出爪 F'
 else if(p.carry==='鱼')hint='放在朋友脚边，一起分鱼'
 else if(p.carry)hint='把它叼回窝，装饰你的家'
 else if(s.players.some(q=>q.id!==p.id&&(!p.party||q.party!==p.party)&&dist(q,p)<3.1&&q.immune<=s.t&&p.immune<=s.t&&!q.duel))hint='面对面站定一秒就开打'
 else if(p.party&&s.players.some(q=>q.id!==p.id&&q.party===p.party&&dist(q,p)<4))hint='同队不会误开打 · 按 Y 由队长邀请落单的猫'
 else if(s.npcs.some(n=>dist(n,p)<2.8))hint='朝街坊哈一口气试试'
 say('hint',hint)
 const quest=objectiveProvider?objectiveProvider():''
 const goal=p[needy]<22?need[needy][0]:w.rain?'去西边车棚躲雨':s.t-arrival<35&&p.visits===0?'前面榕树下有饭和水':!p.help?'试试去东北角鱼摊喊老吴':quest||(p.title?'饭搭子，去球场玩一局？':'叼条鱼去交个朋友')
 say('objective',p.carry||p.joined||p.act||obj?.type==='fish'?'':goal)
 if(force||s.t-last>.1){
  last=s.t;map($('radar'),s,p,yaw)
  if($('fullMap')&&$('dialog').open)map($('fullMap'),s,p,yaw,true)
 }
}
