// Effects are drawn at world-space paw/head anchors, so the same exchange
// reads from the opponent's angle and from the paws of a third cat.
import * as T from 'three'
import {clamp,dist} from './town.js'
import {seeded} from './mesh.js'
const surface=document.createElement('canvas')
surface.id='sparks'
Object.assign(surface.style,{position:'absolute',inset:'0',pointerEvents:'none',width:'100%',height:'100%'})
document.querySelector('#hud').prepend(surface)
const c=surface.getContext('2d'),pi=Math.PI,V=T.Vector3,{sin,cos,exp}=Math
const effects=[],unit=new V()
const power=e=>e.ko?1.18:e.stroke==='critical'?1:e.kind==='block'||['heavy','counter','tumble'].includes(e.stroke)?.84:.58
export function cue(e,time){
 const life={hit:.56,clash:2.06,block:.46,swish:.33,duel:.74,heal:.74,tie:.47}[e.kind]
 if(!life||e.kind==='hit'&&!e.amount)return
 effects.push({...e,time0:time,life})
}
export function impulse(p,t){
 const o={side:0,up:0,push:0,roll:0,freeze:0}
 for(const e of effects){
  if(p.id!==e.id&&p.id!==e.by)continue
  const h=t-e.time0
  if(h<0||h>e.life)continue
  const mag=power(e)
  if(e.kind==='hit'||e.kind==='block'){
   const n=mag*exp(-11*h)
   o.side+=.059*n*cos(84*h);o.up+=.048*n*sin(92*h)
   o.roll+=.019*n*cos(46*h)
   o.push+=.178*mag*exp(-5*h)
   o.freeze=Math.max(o.freeze,Math.min(.085*mag,h)*clamp(1-(h-.085*mag)/.235,0,1))
  }
  if(e.kind==='clash'){
   o.roll+=.023*sin(12*h);o.push+=.38*sin(pi*h/e.life)
  }
 }
 return o
}
function poly(points,fill){
 c.beginPath()
 for(const [x,y] of points)c.lineTo(x,y)
 c.closePath();c.fillStyle=fill;c.fill()
}
function blink(size){
 const s=size
 poly([[0,-s],[.16*s,-.14*s],[.73*s,0],[.16*s,.12*s],[0,s],[-.131*s,.13*s],[-.73*s,0],[-.136*s,-.15*s]],'#fffceb')
}
function flare(size,col){
 const radial=c.createRadialGradient(0,0,0,0,0,size)
 radial.addColorStop(0,col);radial.addColorStop(1,col+'00')
 c.fillStyle=radial;c.fillRect(-size,-size,size*2,size*2)
}
function fan(f,radius,guard,seed,total=14){
 const rand=seeded(seed)
 for(let j=0;j<total;j++){
  const a=(j+rand()*.8)*2*pi/total
  const d=radius*(.53+rand()*.72)*(.13+1.22*Math.sqrt(f))
  const len=(.55+rand()*.55)*radius*(1-f)*.61
  const w=(1-f)*(2+rand() *5)
  c.save();c.rotate(a)
  const ink=guard?['#6afaff','#259cff','#efffff']:['#ff7824','#ffd53f','#fffdee']
  poly([[d-len*.33,-w],[d+len*.7,0],[d-len*.38,w*.6],[d-len*.6,1]],ink[j%3])
  if(j%3===0)poly([[d-len*.25,-w],[d+len*.36,0],[d-len*.6,1]],'#fff6cc')
  c.restore()
 }
}
function sweep(u,sign,tone,colour){
 c.save();c.scale(sign,1);c.rotate(-.51+.69*u)
 c.fillStyle=colour
 for(let i=0;i<3;i++){
  c.save();c.translate(i*10,-i*4);c.rotate(.042*i)
  c.beginPath();c.moveTo(-107,-120)
  c.quadraticCurveTo(26,-108,20,85)
  c.quadraticCurveTo(11-tone*6,-86,-107,-120)
  c.fill();c.restore()
 }
 c.restore()
}
function dust(x,y,size,t,intensity,scale){
 const rand=seeded(13317)
 for(let j=0;j<27;j++){
  const k=(t*2.64+rand())%1,sgn=j%2?1:-1
  c.globalAlpha=(1-k)*intensity*.54
  c.save()
  c.translate(x+sgn*(rand()*.9+k*1.15)*size,y-k*k*size*rand()*.69)
  c.scale(1.55,.83)
  flare((21+rand()*19)*scale*(1+k),j%3?'#ffefc9':'#f2d7a7')
  c.restore()
 }
 c.globalAlpha=1
}
function locate(v,camera){
 const p=v.clone().project(camera)
 if(p.z<0||p.z>1)return null
 return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2,s:innerHeight/(2*Math.tan(camera.fov*pi/360)*Math.max(camera.position.distanceTo(v),.5))}
}
export function paintEffects(s,p,actors,camera,t){
 const dpr=Math.min(1.5,devicePixelRatio),W=innerWidth,H=innerHeight
 if(surface.width!==Math.floor(W*dpr)||surface.height!==Math.floor(H*dpr)){
  surface.width=Math.floor(W*dpr);surface.height=Math.floor(H*dpr)
 }
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H)
 for(const q of s.players){
  if(!q.duel||dist(p,q)>10)continue
  const A=actors.get(q.id)
  const head=locate(A.head.getWorldPosition(unit),camera)
  const origin=locate(A.root.position,camera)
  if(!head||!origin)continue
  const full=q.rage>=100,wind=q.wind>s.t,hold=q.holding&&s.t-q.holding>.45
  const ready=q.counter>s.t
  if(q.pose==='clash'||p.id===q.id&&!A.root.visible)continue
  if(full||hold||ready||wind){
   const f=wind?clamp((q.wind-s.t)/q.strokeSpan,0,1):0
   c.save();c.translate(head.x,head.y)
   const side=head.x<origin.x?1:-1
   c.translate(.15*head.s*side,-.26*head.s)
   const k=(wind?.145+.045*f:.085+.021*sin(t*21))*head.s
   flare(k*(full?2.55:2.1),ready?'#00beff':full?'#ff3a00':'#ffa82a')
   c.rotate(.21*sin(t*13));blink(k);c.restore()
  }
 }
 for(let j=effects.length-1;j>=0;j--){
  const e=effects[j],age=t-e.time0,f=clamp(age/e.life,0,1)
  if(f>=1){effects.splice(j,1);continue}
  if(age<0||dist(p,e)>13)continue
  const actor=actors.get(e.id)
  if(!actor)continue
  const q=s.players.find(o=>o.id===e.id),attacker=actors.get(e.by||q?.look)
  if(!q)continue
  let center=actor.head.getWorldPosition(new V())
  const peer=attacker?.head.getWorldPosition(new V())
  if(e.kind==='clash'&&peer){
   const middle=actor.root.position.clone().lerp(attacker.root.position,.5)
   const base=locate(middle,camera)
   if(!base)continue
   dust(base.x,base.y,.65*base.s,t,clamp(1-f**9,0,1),base.s/200)
   center.lerp(peer,.5)
  }else if(peer)center.lerp(peer,e.kind==='swish'?.58:e.kind==='block'?.415:.22)
  if(!e.anchor)e.anchor=center
  const spot=locate(e.kind==='clash'||e.kind==='swish'?center:e.anchor,camera)
  if(!spot)continue
  const {x,y,s:scale}=spot
  const m=power(e)
  const direction=peer&&locate(peer,camera)?.x>x?-1:1
  c.save();c.translate(x,y);c.scale(scale/211,scale/211)
  if(e.kind==='swish'&&peer&&q.duel){
   const remain=q.wind-s.t
   if(remain>0&&remain<.13){
    c.globalAlpha=.28+.43*(1-remain/.13)
    sweep(1-remain/.13,-direction,1,'#fff7d2')
   }
  }
  if(e.kind==='block'||e.kind==='hit'){
   const guard=e.kind==='block',burn=e.stroke==='critical'||e.ko,k=clamp(f*1.49,0,1)
   c.globalAlpha=1-k*k
   if(guard){
    c.save();c.scale(direction,1)
    const r=111+23*Math.sqrt(f)
    c.translate(r*.86,0)
    for(const [width,col] of [[15,'#115873'],[10,'#39e6ff'],[4,'#eaffff']]){
     c.beginPath();c.arc(0,0,r,pi-.934+f*.13,pi+.934-f*.13);c.lineWidth=width*(1-k)+.01;c.strokeStyle=col;c.stroke()
    }
    c.restore()
   }else if(k<.58){
    c.save();c.globalAlpha=.93*(1-k/.58)
    sweep(k,direction,m,burn?'#ffeb82':'#fff7d9')
    c.restore()
   }
   c.scale(m,m)
   flare(102*(1-k*.57),guard?'#21eafe':burn?'#ff3615':'#ff7809')
   fan(k,burn?151:100,guard,e.id*479+322,burn?24:15)
   c.globalAlpha=clamp(1-k*1.75,0,1);c.rotate(-.17)
   blink((guard?92:79)*(1-k*.7))
  }else if(e.kind==='clash'){
   const cycle=age*7,pulse=cycle%1
   c.translate(sin(14*age)*48,cos(8*age)*34)
   fan(pulse,69,false,Math.floor(cycle)*117,7)
   c.rotate(age*7);blink(33*(1-pulse))
  }else if(e.kind==='heal'){
   c.globalAlpha=sin(f*pi)
   for(let k=0;k<5;k++){
    c.save();c.translate(55*cos(k*2.4),-75*f+34*sin(k*2.4));c.fillStyle='#6cffc6'
    c.fillRect(-3,-10,6,20);c.fillRect(-10,-3,20,6);c.restore()
   }
  }
  c.restore()
 }
}

