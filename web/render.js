import * as T from 'three'
import {neighborhood,loot} from './world.js'
import {dog,neighbor} from './animal.js'
import {cat} from './feline.js'
import {cue,impulse,paintEffects} from './impact.js'
import {points,nearBox,boxes,dist,clamp,to,delta,drive,weather,closest,treasures} from './town.js'
import {icon} from './icons.js'
import {EffectComposer} from './addons/postprocessing/EffectComposer.js'
import {RenderPass} from './addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from './addons/postprocessing/UnrealBloomPass.js'
import {GTAOPass} from './addons/postprocessing/GTAOPass.js'
import {BokehPass} from './addons/postprocessing/BokehPass.js'
import {ShaderPass} from './addons/postprocessing/ShaderPass.js'
import {OutputPass} from './addons/postprocessing/OutputPass.js'
import {createPaints,disposePaints} from './paints.js'
const {PI,cos,sin}=Math,V=T.Vector3,labels=document.querySelector('#labels')
export const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,innerWidth/innerHeight,.045,160)
const canvas=document.querySelector('#view')
export const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
const gl=renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info'),soft=dbg&&/SwiftShader|llvmpipe|Basic Render/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
export const low=()=>['low','off'].includes(localStorage.catRes)||!localStorage.catRes&&(soft||innerWidth<820)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.outputColorSpace=T.SRGBColorSpace
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=.92
let world,pet,mob,people,composer,bloomPass,gradePass,bokehPass
const GradeShader={
 uniforms:{tDiffuse:{value:null},uTime:{value:0}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float uTime;varying vec2 vUv;
  void main(){
   vec4 c=texture2D(tDiffuse,vUv);vec3 col=max(c.rgb,0.);
   float l=dot(col,vec3(.2126,.7152,.0722));
   col=mix(vec3(l),col,1.02);
   gl_FragColor=vec4(col,1.);
  }`
}
function buildPipeline(){
 // The neighbourhood now generates its own Preetham sky and PMREM
 // environment light from the sun path (see world.js). Nothing to bake here.
 if(!low())buildComposer()
}
function buildComposer(){
 if(composer)return
 composer=new EffectComposer(renderer)
 composer.renderTarget1.samples=4;composer.renderTarget2.samples=4
 composer.addPass(new RenderPass(scene,camera))
 const aoPass=new GTAOPass(scene,camera,innerWidth,innerHeight)
 aoPass.output=GTAOPass.OUTPUT.Default;aoPass.blendIntensity=.58
 aoPass.updateGtaoMaterial({radius:.34,distanceExponent:1.7,thickness:1.15,samples:16})
 aoPass.updatePdMaterial({radius:4,radiusExponent:2,samples:12,lumaPhi:10,depthPhi:10,normalPhi:3})
 composer.addPass(aoPass)
 bokehPass=new BokehPass(scene,camera,{focus:2.7,aperture:.00072,maxblur:.007})
 bokehPass.enabled=false;composer.addPass(bokehPass)
 bloomPass=new UnrealBloomPass(new T.Vector2(innerWidth,innerHeight),.1,.62,.93)
 composer.addPass(bloomPass)
 gradePass=new ShaderPass(GradeShader)
 composer.addPass(gradePass)
 composer.addPass(new OutputPass())
}
export function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,low()?1:1.5,Math.sqrt((low()?910000:2400000)/innerWidth/innerHeight)))
 renderer.setSize(innerWidth,innerHeight,false)
 if(!low()&&!composer)buildComposer()
 if(composer){composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(innerWidth,innerHeight)}
 if(world){renderer.shadowMap.enabled=localStorage.catRes!=='off';renderer.shadowMap.needsUpdate=true}
}
buildPipeline();resize();addEventListener('resize',resize)
export const orbit={yaw:0,pitch:.3,range:2.75,first:false,angle:0}
const actors=new Map(),drops=new Map(),tags=new Map(),bubbles=[]
const colors={food:'#ffcc70',water:'#86deff',sleep:'#e7ccff',fish:'#ffe9ad',join:'#ffbf6f',treasure:'#fde181'}
let frame=0,fade=0,previewSkin=0,previewLook=null,previewAccessory='none',customPet=null
const lookMap=new Map()
function person(i){return neighbor(scene,i)}
export function setup(skin){
 world=neighborhood(scene,renderer)
 if(!low()&&world.sun)world.sun.shadow.mapSize.set(4096,4096)
 mob=dog(scene);people=[0,1,2].map(person)
 mob.root.visible=false;people.forEach(x=>x.root.visible=false)
 previewSkin=skin;setSkin(skin)
}
export function setLooks(map){
 for(const [id,look] of Object.entries(map||{}))lookMap.set(Number(id),look)
 for(const id of Object.keys(map||{}))dropActor(Number(id))
}
export function setLook(id,look){
 id=Number(id);lookMap.set(id,look);dropActor(id)
}
export function dropActor(id){
 const old=actors.get(id);if(!old)return
 old.root.visible=false;disposePaints(old.paints);old.dispose();scene.remove(old.root);actors.delete(id)
}
// Place a painted arc on the pavement under the current opponent. This
// also indicates the selected cat when three or four enter the court.
const mark=new T.Group()
for(const sign of [-1,1]){
 const arc=new T.Mesh(new T.RingGeometry(.819,.853,60,1,sign<0?Math.PI+.11:.11,Math.PI-.22),
  new T.MeshBasicMaterial({color:0xec4720,transparent:true,depthWrite:false,opacity:.77,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 arc.rotation.x=-Math.PI/2
 mark.add(arc)
}
mark.visible=false;scene.add(mark)
const demo=new Map()
export function setSkin(k){
 if(!world)return
 previewSkin=k
 if(pet)pet.root.visible=false
 if(customPet){customPet.root.visible=false;disposePaints(customPet.paints);scene.remove(customPet.root);customPet.dispose();customPet=null}
 const paints=createPaints(previewLook)
 if(paints){
  customPet=cat(scene,k,paints);customPet.paints=paints;pet=customPet
 }else{
  if(!demo.has(k))demo.set(k,cat(scene,k))
  pet=demo.get(k)
 }
 pet.setAccessory(previewAccessory)
 pet.root.visible=true
}
export function setPreviewAccessory(id){
 previewAccessory=id||'none'
 if(world&&pet)pet.setAccessory(previewAccessory)
}
export function setPreviewLook(look){
 previewLook=look
 setSkin(previewSkin)
}
function tag(id,kind,v,txt,html=false,scale=1){
 let row=tags.get(id)
 if(!row){const el=document.createElement('div');labels.appendChild(el);row={el};tags.set(id,row)}
 row.frame=frame
 const proj=v.project(camera)
 if(proj.z>1||proj.z<0||Math.abs(proj.x)>1.06||Math.abs(proj.y)>1.05){row.el.hidden=true;return}
 const a=row.el;a.hidden=false;a.className=kind
 if(row.txt!==txt){if(html)a.innerHTML=txt;else a.textContent=txt;row.txt=txt}
 a.style.transform='translate('+Math.round((proj.x+1)*innerWidth/2)+'px,'+Math.round((1-proj.y)*innerHeight/2)+'px) translate(-50%,-100%) scale('+scale+')'
 return a
}
const Z=new V()
export function bubble(e,at=performance.now()/1000){
 cue(e,at)
 if(e.kind==='cut')for(const b of bubbles)if(b.id===e.id)b.duration=0
 if(!e.msg||e.kind==='block'||e.kind==='clash'||e.kind==='duel')return
 const now=at
 if(e.id&&e.kind!=='hit')for(const b of bubbles)if(b.id===e.id&&b.kind!=='hit')b.duration=0
 bubbles.push({...e,at:now,duration:e.kind==='hit'?.82:e.id?1.55:2.7})
}
function attach(a,what){
 if(a.what===what)return
 a.what=what
 if(a.held)a.held.visible=false
 if(what){
  a.things??={};if(!a.things[what])a.things[what]=loot(a.head,what)
  a.held=a.things[what];a.held.position.set(0,-.116,-.244);a.held.visible=true
 }
}
function cameraClip(target,pos){
 const length=target.distanceTo(pos),v=new V()
 for(let t=.12;t<length;t+=.11){
  v.lerpVectors(target,pos,t/length)
  if(boxes.some(o=>o.h+.11>v.y&&nearBox(v.x,v.z,o,.09)&&o.kind!=='lamp'&&o.kind!=='pole'&&o.kind!=='basket'&&o.kind!=='tree')){
   return v.lerpVectors(target,pos,Math.max(.38,t-.14)/length)
  }
 }
 return pos
}
let previousMatch=0
function follow(me,other,dt,s,t,kick){
 const a=actors.get(me.id),p=a.root.position,o=orbit
 const target=new V(p.x,p.y+.59,p.z)
 let radius=o.range,yaw=o.yaw,pitch=o.pitch
 if(me.duel&&other&&actors.has(other.id)){
  const pos=actors.get(other.id).root.position
  const match=s.matches.find(d=>d.id===me.duel),age=s.t-(match?.start||0)
  if(me.duel!==previousMatch){
   const face=to(p,pos)
   o.side=face-PI/2
   const center=p.clone().lerp(pos,.5).add(new V(0,.6,0))
   const check=sign=>cameraClip(center,center.clone().add(new V(-sin(o.side)*4*sign,1,cos(o.side)*4*sign))).distanceTo(center)
   if(check(-1)>check(1)+.38)o.side+=PI
  }
  const versus=match?.clash,shown=match?.ko,hold=Math.min(1,Math.max(me.holding?s.t-me.holding:0,other.holding?s.t-other.holding:0)*1.9)
  yaw=o.side+.29*cos(age*.76)+.073*sin(age*1.6)+(versus?.19*sin(t*5):0)
  pitch=.219+.04*sin(age*.72)+(versus?.089:0)
  o.zoom=T.MathUtils.damp(o.zoom??0,hold*.21+(shown?.41:0),9,dt)
  radius=(3.2-kick.push-o.zoom)*Math.max(1,1.45/camera.aspect)
  target.y+=.054*hold+kick.up
  target.x=(p.x+pos.x)/2;target.z=(p.z+pos.z)/2
  if(other.multi){target.x=10;target.z=9;radius=4.78*Math.max(1,1.18/camera.aspect);pitch=.46}
 }
 previousMatch=me.duel
 const pos=new V(-sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(radius).add(target)
 if(o.first){
  const dir=me.duel&&other?to(p,actors.get(other.id).root.position):o.yaw
  camera.position.set(p.x+.48*sin(dir),p.y+.78,p.z-.48*cos(dir))
  target.copy(camera.position).add(new V(sin(dir),-Math.tan(o.pitch-.23),-cos(dir)))
  a.root.visible=false
 }else{
  const result=cameraClip(target,pos)
  const f=fade<.05?1:1-Math.exp(-dt*18)
  camera.position.lerp(result,f)
  if(dist(result,p)<1)camera.position.copy(result)
  a.root.visible=camera.position.distanceTo(target)>.71
 }
 camera.fov=o.first?72:me.duel?50:57;camera.updateProjectionMatrix()
 camera.lookAt(target)
 if(me.duel){camera.rotateZ(kick.roll);camera.translateX(kick.side);camera.updateMatrixWorld()}
}
function preview(t,dt){
 const portrait=camera.aspect<1,ang=orbit.angle
 pet.root.position.set(0,0,2);pet.root.rotation.y=2.77+ang+.041*sin(t*.64)
 pet.update({id:1,ground:true},t,dt)
 camera.fov=portrait?42:40;camera.updateProjectionMatrix()
 const r=portrait?Math.max(3.9,1.78/camera.aspect):2.67
 camera.position.set(.31,.81,2+r)
 camera.lookAt(portrait?-.073:-Math.min(1,camera.aspect*.49),portrait?.32:.59,2)
 if(bokehPass){bokehPass.enabled=true;bokehPass.uniforms.focus.value=r}
 world.update(null,t)
 renderer.toneMappingExposure=world.exposure??.92
}
function paintActors(s,p,t,dt,input){
 const kick=impulse(p,t),now=s.t+(s.fraction||0)
 for(const a of demo.values())a.root.visible=false
 const live=new Set()
 for(const q of s.players){
  live.add(q.id)
  if(!actors.has(q.id)){
   const paints=createPaints(lookMap.get(q.id));const a=cat(scene,q.skin,paints);a.paints=paints
   a.root.position.set(q.x,q.y,q.z);a.root.rotation.y=-q.yaw;actors.set(q.id,a)
  }
  const a=actors.get(q.id),r=a.root;r.visible=true
  a.setTeam(q.party?s.parties?.find(x=>x.id===q.party):null)
  a.setAccessory(q.accessory)
  const self=p.id===q.id,k=1-Math.exp(-dt*(self?24:15))
  let dest={...q,clock:now-(q.duel===p.duel?kick.freeze:0)}
  a.detail(self||!!q.duel||dist(p,q)<4.6)
  // Keep the two muzzles just apart, even when a duel starts at the edge of reach.
  const match=q.duel&&s.matches.find(d=>d.id===q.duel)
  if(match&&match.ids.length===2){
   const b=s.players.find(o=>o.id===q.look)
   if(b){
    const length=dist(q,b),d=to(q,b)
    const f=length/2-(match.clash?0:1.035)
    dest.x+=f*sin(d);dest.z-=f*cos(d)
    if(match.clash){
     const u=Math.max(0,2-match.clash.end+now),side=match.ids[0]===q.id?1:-1
     const spin=u*9.25+sin(u*5)*.39
     const travel=sin(u*PI)*.4*side,roll=cos(spin)*.255
     dest.x+=roll*cos(d)+travel*sin(d)
     dest.z+=roll*sin(d)-travel*cos(d)
     dest.spin=spin*side
    }
   }
  }
  dest.hurt=clamp(((q.recoil||0)-now)/.31,0,1)
  dest.swing=q.wind?clamp(1-(q.wind-now)/.39,0,1):0
  if(q.act==='sleep')dest.y=.187
  if(q.act==='water')dest.puddle=!!closest(q,s.t)?.puddle
  if(self&&!q.duel&&!q.act&&q.locked<=now&&Math.hypot(input.x,input.z)>.05)drive(dest,input,.044)
  if(dist(q,r.position)>3)r.position.set(q.x,q.y,q.z)
  r.position.lerp(Z.set(dest.x,dest.y,dest.z),k)
  r.rotation.y+=delta(r.rotation.y,-dest.yaw)*(1-Math.exp(-dt*22))
  attach(a,q.carry)
  a.update(dest,t+(q.id%7)*.79,dt)
 }
 for(const [i,a] of actors)if(!live.has(i)){a.root.visible=false;a.dispose();actors.delete(i);scene.remove(a.root)}
 const peer=s.players.find(x=>x.id===p.look)
 if(peer)peer.multi=(s.matches.find(m=>m.id===p.duel)?.ids.length||0)>2
 mark.visible=!!(p.duel&&peer&&peer.hp>0&&peer.pose!=='clash')
 if(mark.visible){
  const pos=actors.get(peer.id).root.position
  mark.position.set(pos.x,pos.y+.018,pos.z)
  mark.rotation.y=-peer.yaw;mark.scale.set(.87,1,1)
  for(const arc of mark.children){
   arc.material.opacity=peer.wind>.01?.99:.71+.10*sin(5*t)
   arc.material.color.setHex(peer.counter>now?0x27c8ef:peer.wind>now?0xffb329:0xf54b20)
  }
 }
 follow(p,peer,dt,s,t,kick);camera.updateMatrixWorld()
 const focus=actors.get(p.id).root.position
 if(p.duel&&peer){
  const foe=actors.get(peer.id).root.position
  world.clearView(camera.position,[focus,foe,Z.lerpVectors(focus,foe,.5)])
 }else world.clearView(camera.position,[focus])
 for(const [i,obj] of [s.dog,...s.npcs].entries()){
  const inst=i?people[i-1]:mob,root=inst.root
  root.visible=true
  if(dist(root.position,obj)>3)root.position.set(obj.x,0,obj.z)
  root.position.lerp(Z.set(obj.x,0,obj.z),1-Math.exp(-dt*19))
  if(dist(camera.position,root.position)<(i?1.31:.95))root.visible=false
  if(i){
   const v=root.position.clone().add(new V(0,1,0)).project(camera)
   if(Math.abs(v.x)<.21&&Math.abs(v.y)<.62&&dist(camera.position,root.position)<dist(camera.position,p)-.25)root.visible=false
  }
  root.rotation.y+=delta(root.rotation.y,-obj.yaw)*(1-Math.exp(-dt*10))
  inst.update(t,i===2||!i,dt)
 }
 const objects=[...s.items]
 for(const q of s.players){
  if(q.decoration||q.stash){
   const a=points[q.home]
   if(q.decoration)objects.push({id:'dec'+q.id,x:a.x-.44,z:a.z+.55,kind:q.decoration,y:.22})
   if(q.stash)objects.push({id:'stash'+q.id,x:a.x+.44,z:a.z-.32,kind:'鱼',y:.21})
  }
 }
 for(const o of objects){
  if(!drops.has(o.id))drops.set(o.id,loot(scene,o.kind))
  const g=drops.get(o.id)
  g.position.set(o.x,.158+o.y+sin(t*3)*.016,o.z)
 }
 for(const [id,a] of drops)if(!objects.find(o=>o.id===id)){scene.remove(a);drops.delete(id)}
}
function labelWorld(s,p,t){
 camera.updateMatrixWorld()
 for(const peer of s.players){
  if(peer.id===p.id||dist(peer,p)>14||p.duel)continue
  const a=actors.get(peer.id)
  const pos=a.root.position
  const friend=p.social[peer.id],sameTeam=!!p.party&&p.party===peer.party
  const title=(sameTeam?'◆ ':'')+peer.name+(sameTeam?' · 同队':peer.bot?' · 街坊猫':friend===1?' ♥':friend===-1?' · 冤家':'')
  tag('cat'+peer.id,sameTeam?'tag team':'tag',Z.copy(pos).add(new V(0,1.21,0)),title,false,clamp(1.2-dist(peer,p)*.045,.72,1.05))
 }
 if(!p.duel){
  for(const o of points){
   const d=dist(o,p)
   if(d>8.4||p.act==='sleep'&&p.home===o.id||o.type==='fish'&&d<2||o.puddle&&!weather(s.t).wet||o.type==='treasure'&&s.toys[treasures.indexOf(o)]>s.t||s.players.some(q=>q.id!==p.id&&dist(q,o)<1.1))continue
   const a=tag('p'+o.id,'point',Z.set(o.x,o.type==='fish'?1.52:.84,o.z),icon(o.type==='fish'?'food':o.type)+(d<4?(o.type==='sleep'&&p.home===o.id?'家':{food:'饭',water:'水',sleep:'窝',fish:'鱼摊',join:'乱斗',treasure:'玩具'}[o.type]):''),true,clamp(1.24-d*.07,.67,1.1))
   if(a)a.style.setProperty('--t',colors[o.type])
  }
  for(const o of s.items)if(dist(o,p)<8&&o.kind==='鱼'){
   const a=tag('drop'+o.id,'point',Z.set(o.x,o.y+.58,o.z),'小鱼');if(a)a.style.setProperty('--t','#ffe290')
  }
  if(dist(p,s.dog)<9)tag('dog','tag',Z.set(s.dog.x,1.71,s.dog.z),s.dog.target?'大黄 ！':'大黄')
  for(const c of s.critters||[])if(dist(c,p)<6.8){
   const a=tag('crit'+c.id,'point',Z.set(c.x,c.kind==='蝴蝶'?1.13:.5,c.z),c.kind==='蝴蝶'?'蝴蝶':'老鼠')
   if(a)a.style.setProperty('--t',c.kind==='蝴蝶'?'#f2cf69':'#d9b092')
  }
 }
 for(let j=bubbles.length-1;j>=0;j--){
  const b=bubbles[j],f=(t-b.at)/b.duration
  if(!b.duration||f>=1){bubbles.splice(j,1);continue}
  if(dist(p,b)>14)continue
  const loc=actors.get(b.id)?.root.position||b,dmg=b.kind==='hit',say=['wu','hiss','nei','mumble'].includes(b.kind)
  const v=Z.set(loc.x,(loc.y||0)+(dmg?.84+f*.65:b.id===p.id||p.duel?1.19:b.id?1.73:b.kind==='window'?4:2.25),loc.z)
  const a=tag('b'+b.at+'_'+j,dmg?'hurt':say?'bubble loud':'bubble',v,b.msg,false,.96+.17*Math.exp(-f*9))
  if(a){
   if(dmg){a.classList.toggle('hot',b.ko||b.stroke==='critical');a.classList.toggle('ice',b.stroke==='counter')}
   a.style.opacity=Math.min(1,5*(1-f))
   if(!b.id&&v.y>.66&&Math.abs(v.x)<.3)a.style.transform+=' translateX('+Math.round(innerWidth*.156)+'px)'
   if(p.duel&&b.id){
    const left=(v.x<0?-1:1)
    a.style.transform+=' translateX('+(left*(dmg?43:18))+'px)'
   }
  }
 }
 for(const [i,l] of tags)if(l.frame!==frame){l.el.remove();tags.delete(i)}
}
export function draw(s,p,t,dt,input){
 frame++
 if(!p){preview(t,dt);fade=0}
 else{paintActors(s,p,t,dt,input);world.update(s,t);renderer.toneMappingExposure=world.exposure??.92;fade+=dt;labelWorld(s,p,t)}
 if(low()){renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=frame<=3||frame%7===0}
 else renderer.shadowMap.autoUpdate=true
 if(bokehPass)bokehPass.enabled=!p
 if(!low()&&composer){
  gradePass.uniforms.uTime.value=t
  composer.render()
 }else renderer.render(scene,camera)
 if(p)paintEffects(s,p,actors,camera,t)
}
