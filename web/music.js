import {dist,to,delta,clamp} from './town.js'
import {windTime} from './combat.js'
export class Sounds {
 constructor(){
  this.sfx=+(localStorage.catSfx??.78);this.bgm=+(localStorage.catBgm??.29);this.muted=localStorage.catMute==='1'
  this.buffers={};this.voices=new Map();this.beds={};this.duck=0
 }
 init(){
  if(this.ac){this.ac.resume();return}
  const ac=this.ac=new AudioContext()
  this.master=ac.createGain();const limit=ac.createDynamicsCompressor();limit.threshold.value=-12;limit.ratio.value=8
  this.master.connect(limit);limit.connect(ac.destination)
  this.effects=ac.createGain();this.effects.connect(this.master)
  const noise=this.noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),a=noise.getChannelData(0)
  for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1
  for(const k of ['wu','nei','mumble','answer','purr','hello','hiss','soft','food','home','market']){
   fetch('/sound/'+k+'.mp3').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(x=>{this.buffers[k]=x
    if(['home','market'].includes(k))this.bed(k,x,k==='home'?19.4:32.5)
   }).catch(()=>{})
  }
  this.bed('rain',noise,0,1230)
  const city=ac.createBufferSource();city.buffer=noise;city.loop=true
  const cf=ac.createBiquadFilter();cf.type='lowpass';cf.frequency.value=240;cf.Q.value=.4
  const cg=ac.createGain();cg.gain.value=0
  city.connect(cf);cf.connect(cg);cg.connect(this.master);city.start(0)
  this.beds.city=cg.gain
  this.nextBird=0
  this.level()
 }
 bed(k,buffer,start=0,low=0){
  const a=this.ac,s=a.createBufferSource(),gain=a.createGain()
  s.buffer=buffer;s.loop=true;gain.gain.value=0
  if(low){const f=a.createBiquadFilter();f.frequency.value=low;s.connect(f).connect(gain)}else s.connect(gain)
  gain.connect(this.master);s.start(0,start);this.beds[k]=gain.gain
 }
 level(){
  localStorage.catMute=this.muted?'1':'0';localStorage.catBgm=this.bgm;localStorage.catSfx=this.sfx
  if(this.master){this.master.gain.value=this.muted?0:.88;this.effects.gain.value=this.sfx}
 }
 update(p,t,rain){
 if(!this.ac)return
 let now=this.ac.currentTime,market=this.chaos>now&&!p.duel&&p.act!=='sleep'
  const hour=(8+t/30)%24,day=hour>6&&hour<20
  for(const [k,out] of Object.entries(this.beds)){
   let gain=k==='rain'?(rain?.093*this.sfx:0):k==='city'?(day?.032:.012):k==='market'?(market?.61:0):(!market&&!p.duel&&p.act!=='sleep'&&t%720<359&&t%105<74&&!rain?.78:0)
   if(k!=='rain'&&k!=='city')gain*=this.bgm*(now<this.duck?.33:1)
   out.setTargetAtTime(gain,now,.23)
  }
  if(day&&!rain&&!p.duel&&p.act!=='sleep'&&now>this.nextBird){
   this.nextBird=now+1.6+Math.random()*4.5
   const a=this.ac,n=1+Math.floor(Math.random()*3)
   for(let i=0;i<n;i++){
    const o=a.createOscillator(),g=a.createGain(),f=a.createBiquadFilter(),st=now+i*(.13+Math.random()*.1)
    o.type='sine';o.frequency.setValueAtTime(2200+Math.random()*900,st)
    o.frequency.exponentialRampToValueAtTime(3300+Math.random()*1200,st+.055)
    o.frequency.exponentialRampToValueAtTime(1900+Math.random()*500,st+.13)
    f.type='bandpass';f.frequency.value=2800;f.Q.value=1.4
    g.gain.setValueAtTime(.0001,st);g.gain.linearRampToValueAtTime(.022*this.sfx,st+.012)
    g.gain.exponentialRampToValueAtTime(.0001,st+.15)
    o.connect(f);f.connect(g);g.connect(this.effects);o.start(st);o.stop(st+.16)
   }
  }
  if(p.act!=='sleep'&&this.voices.get(p.id)?.key==='purr')this.stop(p.id)
 }
 stop(id){
  const cur=this.voices.get(id);if(cur){cur.g.gain.setTargetAtTime(0,this.ac.currentTime,.016);cur.s.stop(this.ac.currentTime+.065);this.voices.delete(id)}
 }
 play(event,p,yaw){
  if(!this.ac||!p)return
  const k=event.kind,local=event.id===p.id,r=local?0:dist(event,p)
  if(r>20)return
  const a=this.ac,t=a.currentTime,vol=local?1:1/(1+.11*r+.01*r*r),pan=local?0:sin(delta(yaw,to(p,event)))*.85
  const route=a.createStereoPanner?a.createStereoPanner():a.createGain()
  if(route.pan)route.pan.value=pan;route.connect(this.effects)
  const ping=(fr,dur,loud,wait=0,end=fr,mode='sine')=>{
   const o=a.createOscillator(),g=a.createGain(),at=t+wait
   o.type=mode;o.frequency.setValueAtTime(fr,at);o.frequency.exponentialRampToValueAtTime(end,at+dur)
   g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(vol*loud,at+.005);g.gain.exponentialRampToValueAtTime(.0001,at+dur)
   o.connect(g).connect(route);o.start(at);o.stop(at+dur)
  }
  const tap=(freq,len,gain,wait=0)=>{
   const s=a.createBufferSource(),g=a.createGain(),f=a.createBiquadFilter(),at=t+wait
   s.buffer=this.noise;f.frequency.value=freq;f.type='bandpass'
   s.connect(f).connect(g).connect(route);g.gain.setValueAtTime(gain*vol,at);g.gain.exponentialRampToValueAtTime(.0001,at+len);s.start(at);s.stop(at+len)
  }
  if(k==='cut'||k==='duel'||k==='win'||k==='lose')this.stop(event.id)
  if(k==='market')this.chaos=t+9
  const sample={mumble:'mumble',wu:'wu',nei:event.id===-1?'answer':'nei',hiss:'hiss',food:'food',sleep:'purr',friends:'hello',win:'soft',feed:'soft'}[k]
  if(sample&&this.buffers[sample]){
   this.stop(event.id)
   const s=a.createBufferSource(),g=a.createGain()
   s.buffer=this.buffers[sample];g.gain.value=vol*(sample==='purr'?.55:.93)
   s.connect(g).connect(route);s.start()
   this.voices.set(event.id,{s,g,key:sample})
   s.onended=()=>{if(this.voices.get(event.id)?.s===s)this.voices.delete(event.id)}
   this.duck=t+1.55
  }
  if(k==='hungry')for(const w of [0,.12,.31])ping(123,.37,.22,w,61,'triangle')
  if(k==='jump')tap(1120,.16,.26)
  if(k==='swish'){
   const ramp=(windTime[event.stroke]||.23)-.06
   const s=a.createBufferSource(),g=a.createGain(),f=a.createBiquadFilter()
   s.buffer=this.noise;f.type='bandpass';f.frequency.setValueAtTime(320,t);f.frequency.exponentialRampToValueAtTime(2550,t+ramp)
   s.connect(f).connect(g).connect(route)
   g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.53*vol,t+ramp)
   g.gain.exponentialRampToValueAtTime(.001,t+ramp+.09);s.start(t);s.stop(t+ramp+.09)
  }
  if(k==='hit'||k==='clash'){
   const heavy=event.ko||['heavy','critical','counter','tumble'].includes(event.stroke)
   tap(2380,.096,.94);tap(930,heavy?.26:.16,.88,.011)
   ping(heavy?191:287,heavy?.204:.142,.61,0,heavy?50:91)
   if(heavy){ping(98,.31,.68,.012,37);tap(3660,.16,.6,.03)}
   if(event.ko){ping(170,.38,.35,.082,52,'triangle');tap(420,.5,1.1,.088)}
   if(k==='clash')for(let j=1;j<15;j++){
    const at=j*.132+.019*Math.sin(j*2)
    tap(j%2?1090:2070,.162,.62,at);ping(j%2?262:185,.116,.26,at,75)
   }
  }
  if(k==='block'){tap(4510,.19,.8);ping(431,.126,.41,0,104);ping(1138,.345,.35);ping(1860,.21,.14,.039);ping(2294,.31,.12,.024)}
  if(k==='drink'||k==='water'||k==='poop'||k==='gum')for(let j=0;j<4;j++)ping(k==='poop'?190:477,.18,.185,.196*j,k==='poop'?70:1067)
  if(k==='market'||k==='bowl')for(let j=0;j<(k==='bowl'?2:5);j++){ping(1122-j*29,.37,.22,j*.16);ping(2015-j*33,.2,.08,j*.16);tap(3400,.08,.18,j*.16)}
  if(k==='bark')for(const w of [0,.26]){ping(235,.24,.26,w,81,'sawtooth');tap(510,.21,.45,w)}
  if(k==='window'||k==='vendor'||k==='shoo')ping(420,.35,.16,0,740,'triangle')
  if(k==='catch'){ping(980,.13,.2,0,1490,'triangle');ping(1560,.21,.14,.06,1960);tap(2800,.1,.13,.02)}
 }
}
const {sin}=Math
