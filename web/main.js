import {portrait,icon} from './icons.js'
import {Sounds} from './music.js'
import {weather,clamp,dist} from './town.js'
import {$,touch,toast,hud,setObjectiveProvider} from './ui.js'
import {openPainter,savedLook} from './paintbox.js'
import {partySpots} from './town.js'
import {Journal,loadJournal,MISSIONS,ACCESSORIES} from './journal.js'
const sound=new Sounds(),coat=['橘白','三花','白雪','黑白','银虎斑']
const journal=loadJournal()
const PARK={x:26,z:11.15}
const nicknames=['橘座','小笼包','芝麻糊','富贵','煤老板','酥肉','二饼','喵师傅','咪总','小区主任','六块八','王得福']
const keymap={Space:'jump',KeyB:'poop',KeyR:'join',KeyE:'use',KeyG:'eat',KeyQ:'wu',KeyX:'hiss',KeyF:'attack',KeyC:'nei',KeyT:'flee',KeyY:'team'}
const stick=$('stick'),dialog=$('dialog'),keys=new Set(),joy={x:0,y:0}
let joinedAt=0,practice=false
let render,orbit,ready=false,join=false,busy=false,ws,s,me,id,code,token,skin=Number(localStorage.catSkin)||0,closing=false
let myLook=savedLook(),session=null,duelActive=false
const rand=()=>nicknames[Math.floor(Math.random()*nicknames.length)]
$('nick').value=localStorage.catName||'小橘'
$('random').onclick=()=>{let n=rand();while(n===$('nick').value)n=rand();$('nick').value=n}
function choose(i){
 skin=(i+5)%5
 for(const [j,e] of [...$('skins').children].entries()){e.classList.toggle('chosen',j===skin);e.setAttribute('aria-pressed',j===skin)}
 $('coat').textContent=$('skinName').textContent=coat[skin]
 render?.setSkin(skin)
}
for(let i=0;i<5;i++){
 const b=document.createElement('button');b.type='button';b.innerHTML=portrait(i);b.title=coat[i];b.onclick=()=>choose(i)
 $('skins').appendChild(b)
}
choose(skin)
$('prev').onclick=()=>choose(skin-1);$('next').onclick=()=>choose(skin+1)
function paintState(){
 $('paintState').textContent=myLook?'已启用':'未启用'
 $('paintOpen').classList.toggle('on',!!myLook)
}
paintState()
function openPaint(){
 openPainter(skin,look=>{
  myLook=look;paintState();render?.setPreviewLook(look)
  if(me)sendAppearance(myLook)
  if(look){completeMission('paint');toast('手绘花色已穿上，朋友也能看到',1800)}
  else toast('已恢复基础花色',1600)
 })
}
$('paintOpen').onclick=openPaint
function sendAppearance(look,accessory){
 const m={op:'appearance'}
 if(look!==undefined)m.look=look
 if(accessory!==undefined)m.accessory=accessory
 send(m)
}
setObjectiveProvider(()=>{
 const m=journal.nextMission()
 return m?'委托 · '+m.title:journal.data.champion?'小区之星 · 自由逛逛吧':''
})
function entry(msg){
 $('start').disabled=busy||!ready;$('friend').disabled=busy
 $('practice').hidden=join;$('practice').disabled=busy||!ready
 $('enterCode').hidden=!join
 $('start').querySelector('span').textContent=busy?'连接中…':ready?join?'加入房间':'下楼玩':'准备中…'
 $('friend').querySelector('span').textContent=join?'返回':'找朋友'
 $('status').textContent=msg||(!ready?'正在铺开小区地图…':join?'和朋友连接同一个 Wi-Fi':'自动开房，朋友随时可以加入')
 const bar=$('loadbar');if(bar){bar.hidden=ready;if(ready)bar.querySelector('i').style.width='100%'}
}
$('friend').onclick=()=>{join=!join;entry();if(join)$('code').focus()}
$('code').oninput=e=>e.target.value=e.target.value.replace(/\D/g,'').slice(0,4)
const initial=new URLSearchParams(location.search).get('room')
if(initial&&/^\d{4}$/.test(initial)){join=true;$('code').value=initial;entry()}
$('practice').onclick=()=>{practice=true;$('entry').requestSubmit()}
$('again').onclick=()=>action('spar')
$('entry').onsubmit=e=>{
 e.preventDefault();if(!ready||busy)return
 if(join&&!/^\d{4}$/.test($('code').value))return entry('请输入朋友的 4 位房间码')
 localStorage.catName=$('nick').value.trim()||rand();localStorage.catSkin=skin
 code=join?$('code').value:''
 try{sound.init()}catch{toast('设备不支持声音，已静音')}
 token=sessionStorage.getItem('catTicket'+code)||''
 session=newSession();duelActive=false
 connect()
}
const send=m=>{if(ws?.readyState===1)ws.send(JSON.stringify(m))}
let lostAt=0
function connect(){
 busy=true;entry()
 let current=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/live')
 const timeout=setTimeout(()=>{if(current.readyState===0)current.close()},6500)
 current.onopen=()=>{clearTimeout(timeout);send({op:'enter',name:localStorage.catName,skin,code,token,look:myLook,accessory:journal.data.accessory})}
 current.onmessage=e=>{
  const m=JSON.parse(e.data)
  if(current!==ws)return
  if(m.error){
   current.onclose=null;current.close();busy=false
   if(me){toast(m.error);setTimeout(()=>location.replace('/'),2100)}
   else entry(m.error)
   return
  }
  if(m.welcome){
   id=m.id;code=m.code;token=m.token;busy=false
   sessionStorage.setItem('catTicket'+code,token)
   history.replaceState(null,'','/?room='+code)
   $('room').textContent='房间 '+code
   $('cover').hidden=true;$('hud').hidden=$('cam').hidden=$('photo').hidden=false
   render.setLooks(m.looks||{})
   if(!session)session=newSession()
   document.activeElement.blur()
   if(practice){practice=false;send({op:'act',key:'spar'})}
   if(lostAt)toast('回到榕树里了')
   lostAt=0
  }
  if(!m.state)return
  joinedAt=performance.now();s=m.state;me=s.players.find(q=>q.id===id)
  if(!me)return
  if(m.welcome)orbit.yaw=me.yaw
  for(const ev of m.events||[]){
   if(ev.private&&ev.private!==id)continue
   if(ev.kind==='info'){toast(ev.msg);continue}
   if(ev.kind==='look'){render.setLook(ev.id,ev.look);continue}
   if(ev.kind==='teamInvite')continue
   if(ev.kind==='duel'&&me.duel&&s.matches.some(d=>d.id===me.duel&&d.ids.includes(ev.id))){
    for(const catId of s.matches.find(d=>d.id===me.duel).ids){sound.stop(catId);render.bubble({kind:'cut',id:catId})}
    $('toast').classList.remove('show')
   }
   if(ev.kind==='join'){
    if(ev.id!==id)toast(ev.msg)
    continue
   }
   if(['friends','team','teamVisit','teamDone'].includes(ev.kind)||ev.kind==='window'&&dist(me,ev)<19||ev.kind==='bowl'&&ev.msg.includes(me.name))toast(ev.msg)
   if(ev.id===id&&['win','lose','safe'].includes(ev.kind))toast(ev.msg)
   if(ev.kind==='hit'&&ev.id===id)$('flash').animate([{boxShadow:'inset 0 0 90px #f54b2888'},{boxShadow:'inset 0 0 15px #f54b2800'}],{duration:260})
   render.bubble(ev)
   sound.play(ev,me,orbit.yaw)
   if(ev.id===id){
    if(ev.kind==='food')completeMission('food')
    else if(ev.kind==='drink')completeMission('drink')
    else if(ev.kind==='sleep')completeMission('sleep')
    else if(ev.kind==='market'){completeMission('fish');activity('fish',4,6,'从老吴摊上偷到鱼')}
    else if(ev.kind==='win'){completeMission('win');activity('wins',8,12,'切磋获胜')}
    else if(ev.kind==='catch'){completeMission('critter');activity('catches',ev.prey==='老鼠'?6:3,ev.prey==='老鼠'?8:4,ev.prey==='老鼠'?'逮住小老鼠':'捉到蝴蝶')}
   }
   if(ev.kind==='teamDone'&&me.party&&ev.party===me.party)teamReward()
  }
  syncJournalState()
  me.level=journal.level;me.coins=journal.coins
  sound.update(me,s.t,weather(s.t).rain)
  hud(s,me,orbit.yaw)
  refreshTeamBadge()
 }
 current.onclose=()=>{
  clearTimeout(timeout)
  if(closing||current!==ws)return
  if(!me){busy=false;entry('连接失败，请确认房主已启动游戏');return}
  if(!lostAt){lostAt=Date.now();reset()}
  if(Date.now()-lostAt>66000){location.replace('/');return}
  toast('网络断开，正在回小区…',3000);setTimeout(connect,1500)
 }
}
function action(key){
 if(!me||dialog.open)return
 if(key==='eat'&&me.duel)key='gum'
 if(['use','poop','eat'].includes(key)&&!me.duel){clearStick();keys.clear();move(true)}
 send({op:'act',key})
}
const buttons=[...document.querySelectorAll('[data-a]')]
function press(key,down){
 const b=buttons.find(e=>e.dataset.a===key)
 if(b)b.classList.toggle('on',down)
 if(down)action(key)
 if(!down&&key==='attack')action('release')
 if(!down&&key==='flee')action('stay')
}
for(const b of buttons){
 const k=b.dataset.a
 // A hold can remove its own button. Suppress the synthetic click which
 // would otherwise land on the toolbar that appears under the finger.
 b.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})
 b.onpointerdown=e=>{
  if(e.button!==0||b.disabled)return
  e.preventDefault();b.setPointerCapture(e.pointerId);press(k,true)
 }
 b.onlostpointercapture=()=>press(k,false)
 b.onclick=e=>{if(!e.detail){press(k,true);press(k,false)}}
}
const held=(...key)=>key.some(k=>keys.has(k))?1:0
function axes(){
 if(!me||dialog.open)return {x:0,z:0}
 let l=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+joy.x
 let f=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')-joy.y
 const scale=Math.max(1,Math.hypot(l,f)),yaw=me.duel&&orbit.side!=null?orbit.side:orbit.yaw
 const c=Math.cos(yaw),d=Math.sin(yaw)
 return {x:(l*c+f*d)/scale,z:(l*d-f*c)/scale}
}
let px=0,pz=0
function move(force=false){
 if(!me)return
 const {x,z}=axes()
 if(force||x||z||px||pz)send({op:'move',x,z})
 px=x;pz=z
}
setInterval(move,105)
function clearStick(){joy.x=joy.y=0;stick.firstElementChild.style.transform=''}
function reset(){
 keys.clear();clearStick()
 if(me){
  if(buttons.some(b=>b.classList.contains('on'))||me.holding)send({op:'act',key:'cancel'})
  send({op:'act',key:'stay'});move(true)
 }
 for(const b of buttons)b.classList.remove('on')
}
window.addEventListener('blur',reset)
const walk=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowUp','ArrowRight','ArrowDown']
window.addEventListener('keydown',e=>{
 if(dialog.open||!me||e.metaKey||e.ctrlKey||e.altKey)return
 const k=e.code
 if(!walk.includes(k)&&!keymap[k]&&!['Escape','KeyV','KeyP','KeyM','KeyJ'].includes(k))return
 e.preventDefault();if(e.repeat)return
 keys.add(k)
 if(walk.includes(k))move(true)
 if(keymap[k])press(keymap[k],true)
 if(k==='Escape')$('options').click()
 if(k==='KeyV')$('cam').click()
 if(k==='KeyP')$('photo').click()
 if(k==='KeyM')$('mini').click()
 if(k==='KeyJ')openJournal()
})
window.addEventListener('keyup',e=>{
 if(!keys.delete(e.code))return
 if(walk.includes(e.code))move(true)
 if(keymap[e.code])press(keymap[e.code],false)
})
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
stick.onpointermove=e=>{
 if(!stick.hasPointerCapture(e.pointerId))return
 const b=stick.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2
 const d=Math.hypot(x,y),r=b.width*.34
 joy.x=d<5?0:x/Math.max(r,d);joy.y=d<5?0:y/Math.max(r,d)
 stick.firstElementChild.style.transform='translate('+joy.x*r+'px,'+joy.y*r+'px)'
}
stick.onlostpointercapture=()=>{clearStick();move(true)}
for(const area of [$('view'),$('cover')]){
 let last
 area.oncontextmenu=e=>e.preventDefault()
 area.onpointerdown=e=>{
  if(e.target.closest('button,form,#gate')||!ready)return
  area.setPointerCapture(e.pointerId);last={x:e.clientX,y:e.clientY}
 }
 area.onpointermove=e=>{
  if(!last||!area.hasPointerCapture(e.pointerId))return
  const dx=e.clientX-last.x,dy=e.clientY-last.y
  last={x:e.clientX,y:e.clientY}
  if(!me){orbit.angle+=dx*.011;return}
  if(me.duel)return
  orbit.yaw+=dx*(touch?.008:.0055)
  orbit.pitch=clamp(orbit.pitch+dy*.005,-.04,1.15)
 }
 area.onlostpointercapture=()=>{if(me&&last&&!me.duel)send({op:'face',yaw:orbit.yaw});last=null}
}
$('view').onwheel=e=>{if(me)orbit.range=clamp(orbit.range+e.deltaY*.0027,1.55,6.5)}

function newSession(){return {coins:0,xp:0,missions:0,catches:0,wins:0,patrols:0,friends:0,levels:[]}}
function refreshEntryProfile(){
 const p=$('profileSummary');if(p)p.textContent='Lv.'+journal.level+' · ◆ '+journal.coins
}
refreshEntryProfile()
function trackProgress(r){
 refreshEntryProfile()
 if(!r||!session)return
 session.coins+=r.coins||0;session.xp+=r.xp||0
 if(r.levels?.length)session.levels.push(...r.levels)
}
function announceProgress(r,label){
 if(!r)return
 const bits=[label]
 if(r.coins)bits.push('+'+r.coins+' 鱼干')
 if(r.xp)bits.push('+'+r.xp+' 经验')
 if(r.levels?.length)bits.push('Lv.'+r.levels[r.levels.length-1]+' · '+journal.title)
 if(r.bonus)bits.push('解锁金桂叶与「榕树里之星」')
 toast(bits.join(' · '),2800)
}
function completeMission(id){
 const r=journal.complete(id);if(!r)return null
 if(session)session.missions++
 trackProgress(r);announceProgress(r,'委托完成：'+r.mission.title)
 return r
}
function activity(kind,coins,xp,label=''){
 const r=journal.activity(kind,coins,xp);if(!r)return null
 if(session){if(kind==='wins')session.wins++;if(kind==='catches')session.catches++}
 trackProgress(r)
 if(r.levels?.length)toast(label+' · 升到 Lv.'+r.levels[r.levels.length-1]+'！',2600)
 return r
}
function teamReward(){
 const r=journal.teamPatrol();if(!r)return
 if(session)session.patrols++
 trackProgress(r);announceProgress(r,'搭子巡查完成')
}
function friendReward(count){
 const r=journal.syncFriends(count);if(!r)return
 if(session)session.friends+=r.added
 trackProgress(r);announceProgress(r,r.first?'交到了饭搭子':'又认识了一位新饭搭子')
}
function syncJournalState(){
 if(!s||!me)return
 friendReward(Object.values(me.social||{}).filter(v=>v>0).length)
 if(me.decoration)completeMission('nest')
 if(dist(me,PARK)<3.1)completeMission('park')
 if(me.duel&&!duelActive)duelActive=true
 else if(!me.duel&&duelActive){duelActive=false;activity('duels',0,0);completeMission('duel')}
}
function openJournal(){
 const jd=journal.data,level=journal.level,pct=Math.min(100,Math.round(jd.xp/journal.nextXp*100))
 const rec=jd.records,ach=jd.achievements
 let body='<div class="journal-head"><div><b>'+journal.title+'</b><span>Lv.'+level+' · 小区第 '+level+' 级</span></div><div class="journal-coins">◆ '+jd.coins+' 鱼干</div></div>'+
  '<div class="journal-xp"><i style="width:'+pct+'%"></i></div><div class="journal-foot">成长 '+jd.xp+' / '+journal.nextXp+' 经验</div>'
 body+='<h3 class="journal-h">小区委托 <small>'+journal.doneCount+' / '+MISSIONS.length+'</small></h3><div class="mission-list">'
 for(const m of MISSIONS){
  const done=!!jd.missions[m.id]
  body+='<div class="mission '+(done?'done':'')+'"><div><b>'+(done?'✓ ':'○ ')+m.title+'</b><p>'+m.hint+'</p></div><span>+'+m.coins+' ◆</span></div>'
 }
 body+='</div>'
 if(jd.champion)body+='<div class="journal-badge">★ 榕树里之星 · 全部委托完成，金桂叶已经放进你的衣柜</div>'
 body+='<h3 class="journal-h">社交收藏</h3><div class="social-list">'+
  '<div class="social-badge '+(ach.friend?'on':'')+'"><b>'+(ach.friend?'✓ ':'○ ')+'有饭同吃</b><span>和另一只猫分过一条鱼</span></div>'+
  '<div class="social-badge '+(ach.team?'on':'')+'"><b>'+(ach.team?'✓ ':'○ ')+'搭子巡查</b><span>和搭子队完成三地巡查</span></div>'+
  '<div class="journal-record">切磋 '+rec.duels+' 场 · 胜利 '+rec.wins+' · 偷鱼 '+rec.fish+' 条 · 小动物 '+rec.catches+' 只 · 搭子 '+jd.friendCount+'</div></div>'
 body+='<h3 class="journal-h">换装小柜 <small>◆ '+jd.coins+'</small></h3><div class="wardrobe">'
 for(const a of ACCESSORIES){
  const owned=journal.owns(a.id),worn=jd.accessory===a.id,locked=a.special&&!jd.champion
  const action=owned?(worn?'正在佩戴':'点此换上'):locked?'完成全部委托解锁':a.price<=jd.coins?'◆ '+a.price+' 换购':'◆ '+a.price+' · 还差 '+(a.price-jd.coins)
  body+='<button type="button" class="wear '+(worn?'worn':'')+' '+(owned?'':'locked')+'" data-'+(owned?'wear':'buy')+'="'+a.id+'" '+(locked?'disabled':'')+'><b>'+a.name+'</b><span>'+a.desc+'</span><em>'+action+'</em></button>'
 }
 body+='</div><div class="journal-actions"><button class="primary" id="journalPaintBtn">打开手绘工坊</button><button class="secondary" id="journalCloseBtn">继续逛</button></div>'
 panel('小区档案 · '+journal.title,body)
 const putOn=id=>{
  if(!journal.equip(id))return
  refreshEntryProfile()
  if(me)sendAppearance(undefined,id)
  else render?.setPreviewAccessory(id)
  const a=journal.accessory(id);toast((a?.name||'饰品')+' 已戴上',1700)
  dialog.close();openJournal()
 }
 for(const el of dialog.querySelectorAll('[data-wear]'))el.onclick=()=>putOn(el.dataset.wear)
 for(const el of dialog.querySelectorAll('[data-buy]'))el.onclick=()=>{
  const r=journal.buy(el.dataset.buy);if(!r.ok){const msg=el.querySelector('em');if(msg)msg.textContent=r.msg;return}
  journal.equip(el.dataset.buy);refreshEntryProfile()
  if(me)sendAppearance(undefined,el.dataset.buy)
  else render?.setPreviewAccessory(el.dataset.buy)
  toast(r.accessory.name+' 已放进衣柜并戴上',2100)
  dialog.close();openJournal()
 }
 $('journalPaintBtn').onclick=()=>{dialog.close();openPaint()}
 $('journalCloseBtn').onclick=()=>dialog.close()
}
function leaveHome(){
 closing=true;sessionStorage.removeItem('catTicket'+code);send({op:'leave'});ws?.close();location.replace('/')
}
function showSessionSummary(){
 const d=session||newSession(),m=journal.nextMission()
 let body='<div class="session-summary"><p>你在榕树里转了一圈，这些是这趟留下的：</p><div class="summary-grid">'+
  '<div><b>+'+d.coins+'</b><span>小鱼干</span></div><div><b>+'+d.xp+'</b><span>经验</span></div><div><b>'+d.missions+'</b><span>完成委托</span></div>'+
  '<div><b>'+d.catches+'</b><span>抓到小动物</span></div><div><b>'+d.wins+'</b><span>切磋胜利</span></div><div><b>'+d.patrols+'</b><span>搭子巡查</span></div></div>'+
  '<p>现在是 <b>Lv.'+journal.level+' · '+journal.title+'</b>，口袋里攒着 ◆ '+journal.coins+' 条鱼干。</p>'+
  (m?'<p>下次下楼可以继续：<b>'+m.title+'</b><br><small>'+m.hint+'</small></p>':'<p>所有小区委托都完成了，榕树里的街坊都认识你啦。</p>')+
  '</div><div class="journal-actions"><button class="primary" id="summaryBack">再逛一会儿</button><button class="secondary" id="summaryHome">收好，回首页</button></div>'
 panel('今天的小区时光',body)
 $('summaryBack').onclick=()=>dialog.close()
 $('summaryHome').onclick=leaveHome
}
function panel(title,body){
 reset();dialog.querySelector('h2').textContent=title;$('body').innerHTML=body
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0
}
$('profile').title='点击打开小区档案（J）'
$('profile').onclick=openJournal
$('profileOpen').onclick=openJournal
function refreshTeamBadge(){
 const party=s?.parties?.find(x=>x.id===me?.party)
 $('partyBadge').hidden=!party
 if(party)$('partyBadge').textContent=party.members.length
}
function teamPanel(){
 if(!s||!me)return
 const party=s.parties?.find(x=>x.id===me.party)
 const inv=me.teamInvite&&me.teamInvite.until>s.t?s.players.find(q=>q.id===me.teamInvite.from):null
 let body=''
 if(inv&&!party)body+='<div class="team-mission"><b>'+inv.name+' 在等你的回答</b><br>靠近对方，20 秒内接受就能成为搭子。</div><button class="primary" id="teamAcceptBtn">接受邀请，加入队伍</button>'
 if(party){
  const members=party.members.map(id=>s.players.find(q=>q.id===id)).filter(Boolean)
  body+='<div class="team-list">'+members.map(q=>'<div class="team-member '+(q.id===party.leader?'leader':'')+'"><span>'+q.name+(q.bot?' · 街坊猫':'')+'</span><i>'+(q.id===party.leader?'队长':q.id===me.id?'我':'队员')+(q.offline?' · 离线':'')+'</i></div>').join('')+'</div>'
  const tasks=partySpots.map(spot=>'<span class="team-task '+(party.spots.includes(spot.id)?'done':'')+'">'+(party.spots.includes(spot.id)?'✓ ':'○ ')+spot.title+'</span>').join('')
  body+='<div class="team-mission"><b>'+(party.done?'巡查完成 · 巡逻队已拿下三个地标':'搭子巡查 '+party.spots.length+'/'+partySpots.length)+'</b><br>'+tasks+(party.done?'<br>队伍口粮、水和面子都已经加过。':'<br>任意队员走到地标旁就能为全队打卡，完成时全队加口粮、水分和面子。')+'</div>'
  if(party.leader===me.id)body+='<button class="primary" id="teamInviteBtn">邀请附近落单的猫（Y）</button><p>靠近别的猫 3 米内，再邀请它。最多 4 只。</p>'
  else body+='<p>队长 '+members.find(q=>q.id===party.leader)?.name+' 可以邀请新队员。靠近队友时，背上的队铃和名字会提醒你们是一伙的。</p>'
  body+='<button class="secondary" id="teamLeaveBtn">退出这支队伍</button>'
 }else if(!inv){
  body+='<p>和邻居家的小猫凑成一队，最多 4 只。一起去鱼摊、篮球场和东边新公园打卡，全队都能拿奖励。</p><p>靠近一只落单的猫，按 <b>Y</b> 或点下面的按钮发出邀请；对方 20 秒内按 Y 就能加入。同队不会误触对视开战，聚在一起吃饭还会分享一点饱食度。</p><button class="primary" id="teamInviteBtn">邀请附近落单的猫（Y）</button>'
 }
 panel('搭子队 · 一起巡逻',body)
 $('teamInviteBtn')?.addEventListener('click',()=>{dialog.close();action('team')})
 $('teamAcceptBtn')?.addEventListener('click',()=>{dialog.close();action('team')})
 $('teamLeaveBtn')?.addEventListener('click',()=>{dialog.close();action('leaveTeam');toast('已退出队伍')})
}
$('party').onclick=teamPanel
$('close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left||e.target===dialog&&e.clientX>dialog.getBoundingClientRect().right)dialog.close()}
$('help').onclick=()=>panel('榕树里生存指南',
 '<p>你是小区里的一只猫。找饭吃，去纸箱补觉，和别的猫分鱼。谁先动爪，自己说了算。</p>'+
 '<p><b>跑跳</b>　WASD 或左摇杆走动，拖动画面转身。空格跳上矮墙躲大黄。V 换视角，P 拍照，M 看地图。</p>'+
 '<p><b>过日子</b>　靠近饭、水、纸箱时按 E。B 拉屎。叼着鱼按 G 吃掉，按 E 放下，让身边的朋友捡起分着吃。把玩具叼到纸箱里装饰猫窝。</p>'+
 '<p><b>整活</b>　Q 喊老吴，C 喊内个，X 哈气。试着对阿姨哈气，或者去鱼摊喊老吴，等摊主转身按 F 偷鱼。</p>'+
 '<p><b>开打</b>　靠近对视一秒，走开就能避战。喊话攒士气。轻点 F，拍中后再点接第二爪。按住 F 满 0.45 秒，松开重拍。看见对手扑来，按 X 哈气，挡住后马上 F 反击。撞爪就连点 F。G 嚼口香糖回血，长按 T 逃跑。花卷也会接招。</p>'+
 '<p><b>乱斗</b>　去球场中圈按 R 报名，三四只猫即可开打，用方向选目标。</p>'+
 '<p><b>搭子队</b>　靠近落单的猫按 Y 邀请，对方 20 秒内按 Y 加入。最多 4 只，同队不会误开打，一起吃饭会互相分享饱食度。去鱼摊、篮球场和东边公园打卡，完成全队巡查有奖励。右上角队伍按钮可以查看和退出。</p>'+
 '<p><b>小区档案与本作目标</b>　点左上角猫猫名片或按 J 打开小区档案。完成十项小区委托：吃饭、喝水、睡觉、偷鱼、手绘、逛公园、装饰小窝、抓小动物、切磋和获胜。每完成一项会攒小鱼干和经验，升级小区称号；小鱼干可以在档案里的换装小柜换雏菊、草帽等饰品。全部完成后获得金桂叶和「榕树里之星」。</p>'+
 '<p><b>小动物</b>　草地和花园有蝴蝶，垃圾桶附近有小老鼠。靠近后按 F 出爪就能抓；老鼠会逃，还会给你加餐。抓到的小动物会记在档案里。</p>'+
 '<p>手机横屏玩，直接点屏幕上的动作。点房间号邀请同一网络的朋友，菜单打开时小区照常运转。首页或档案里都能进入「手绘工坊」，用自己的笔画斑纹、白袜和尾巴，联机时换装也会立刻同步给朋友。</p>')
$('mini').onclick=()=>{panel('榕树里 · 小区地图','<canvas id="fullMap" width="700" height="700"></canvas><p>白箭头是你的视角，粉色是玩家，米白是花卷，青绿色是队友。蓝点是街坊，棕色是大黄。宝是可以叼走的玩具。</p><p>西南车棚和楼道有避雨的窝，球场在东南边。东侧旧墙中间开了新巷口，往里是带凉亭的小公园。</p>');hud(s,me,orbit.yaw,true)}
$('invite').onclick=async()=>{
 panel('喊朋友下楼','<div class="inviteCode">'+code+'</div><img class="qr" alt="房间邀请二维码" src="/room.svg?code='+code+'"><p>连上房主所在的同一个 Wi-Fi，扫码后选猫加入。已打开游戏的朋友可在「找朋友」里填上面的房间码。</p><div id="share"></div>')
 const r=await fetch('/link?code='+code).catch(()=>null)
 if(!r?.ok||!$('share'))return
 const url=await r.text()
 const a=document.createElement('a');a.href=url;a.textContent=url;a.style.userSelect='text';a.target='_blank';a.rel='noreferrer'
 const b=document.createElement('button');b.className='secondary';b.textContent='复制邀请链接'
 b.onclick=async()=>{
  try{await navigator.clipboard.writeText(url);b.textContent='已复制'}
  catch{const range=document.createRange();range.selectNodeContents(a);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);b.textContent=document.execCommand('copy')?'已复制':'请手动复制上方链接'}
 }
 $('share')?.append(a,document.createElement('br'),b)
}
function soundIcon(){$('sound').innerHTML=icon(sound.muted?'mute':'sound')}
soundIcon()
$('sound').onclick=()=>{sound.muted=!sound.muted;sound.level();soundIcon();if(sound.ac)sound.ac.resume()}
$('options').onclick=()=>{
 panel('小区设置',
 '<label>背景音乐<input aria-label="背景音乐" id="bg" type="range" min="0" max="1" step=".01" value="'+sound.bgm+'"></label>'+
 '<label>猫叫与音效<input aria-label="猫叫与音效" id="fx" type="range" min="0" max="1" step=".01" value="'+sound.sfx+'"></label>'+
 '<label>画面质量<select id="quality"><option value="">自动</option><option value="high">精细</option><option value="low">流畅</option><option value="off">省电 · 无阴影</option></select></label>'+
 '<p><a href="/sound/credits.txt" target="_blank">配乐与猫声来源</a></p>'+
 (me?'<p>离开后会显示本次小结，小区档案里的成长和衣柜会保留。</p><button id="quit" class="secondary">退出房间</button>':'')+'<button class="primary" id="back">继续</button>')
 $('quality').value=localStorage.catRes||''
 $('quality').onchange=e=>{localStorage.catRes=e.target.value;render?.resize()}
 $('bg').oninput=$('fx').oninput=()=>{sound.sfx=+$('fx').value;sound.bgm=+$('bg').value;sound.muted=false;sound.level();soundIcon()}
 $('back').onclick=()=>dialog.close()
 if(me)$('quit').onclick=showSessionSummary
}
$('cam').onclick=()=>{orbit.first=!orbit.first;toast(orbit.first?'猫猫视角 · 拖动观察':'跟随视角',1100)}
$('photo').onclick=()=>{
 const img=$('view').toDataURL('image/png')
 panel('榕树里留影','<img id="postcard" alt="游戏截图"><p><a id="save" download="榕树里-'+Date.now()+'.png">保存这张照片</a></p>')
 $('postcard').src=$('save').href=img
}
let last=performance.now()
function frame(now){
 const dt=clamp((now-last)/1000,.001,.1);last=now
 if(s)s.fraction=clamp((now-joinedAt)*.001,0,.05)
 render.draw(s,me,now/1000,dt,axes())
 requestAnimationFrame(frame)
}
if($('loadbar')){$('loadbar').hidden=false;$('loadbar').querySelector('i').style.width='4%'}
window.__catLoad=(loaded,total)=>{
 const bar=$('loadbar');if(!bar||bar.hidden)return
 bar.querySelector('i').style.width=Math.round(Math.min(1,loaded/Math.max(1,total))*100)+'%'
}
try{
 render=await import('./render.js');orbit=render.orbit
 render.setup(skin);if(myLook)render.setPreviewLook(myLook);render.setPreviewAccessory(journal.data.accessory);render.resize();frame(performance.now())
 ready=true;entry()
}catch(err){
 console.error(err);entry('加载失败，请使用支持 WebGL 2 的浏览器并开启硬件加速')
}
