import * as T from 'three'
import {group,mesh,oval,shadow,PI,sin,cos} from './mesh.js'
import {face,canineFace} from './muzzle.js'
import {trunk,bodyFur,coat} from './coat.js'
import {clamp} from './town.js'
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=vec(0,1,0),axis=vec(1),forward=vec(0,0,1)
const one=vec(1,1,1)
const smooth=(v,a=0,b=1)=>T.MathUtils.smoothstep(v,a,b)
const lerp=T.MathUtils.lerp
const quat=(axis,theta)=>new T.Quaternion().setFromAxisAngle(axis,theta)
const pitch=theta=>quat(axis,theta)
const D=new T.Vector3(),X=new T.Vector3(),Y=new T.Vector3(),Q=new T.Quaternion()
function rig(g,count){
 const bones=Array.from({length:count},()=>{const b=new T.Bone();g.add(b);b.matrixAutoUpdate=false;return b})
 const skin=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()))
 function surface(geo,mat,cast=true){
  const m=new T.SkinnedMesh(geo,mat)
  g.add(m);m.frustumCulled=false;m.castShadow=cast;m.receiveShadow=true
  m.bind(skin,new T.Matrix4())
  return m
 }
 function transform(j,base,point,rotation,scale=one){
  const b=bones[j]
  X.copy(base).multiply(scale).applyQuaternion(rotation).negate().add(point)
  b.matrix.compose(X,rotation,scale);b.matrixWorldNeedsUpdate=true
 }
 function align(j,from,to,a,b){
  const base=Y.subVectors(to,from),delta=D.subVectors(b,a)
  const len=base.length(),stretch=delta.length()/len
  Q.setFromUnitVectors(base.normalize(),delta.normalize())
  transform(j,from,a,Q)
  const m=bones[j].matrix.elements,k=stretch-1
  // Axial scaling keeps elbow and hock ends attached during a paw extension.
  for(let r=0;r<3;r++){
   const d=delta.getComponent(r)*k
   m[r]+=base.x*d;m[4+r]+=base.y*d;m[8+r]+=base.z*d;m[12+r]-=base.dot(from)*d
  }
 }
 return {surface,transform,align,bones,skin}
}
function tailGeometry(){
 const p=[],idx=[],bones=[],weights=[]
 const slices=52,sides=14
 for(let j=0;j<=slices;j++){
  const f=j/slices,theta=f*PI*.5
  const radius=(.038+.009*sin(f*2.86)-.019*f*f)*Math.sqrt(1-smooth(f,.94,1.001))
  for(let i=0;i<sides;i++){
   const u=2*PI*i/sides
   p.push(cos(u)*radius,sin(u)*radius,1.085*f)
   const k=15*f,l=Math.floor(k)
   bones.push(l,Math.min(15,l+1),0,0);weights.push(1-k+l,k-l,0,0)
   if(j){
    const a=j*sides+i,b=j*sides+(i+1)%sides
    idx.push(a-sides,b-sides,a,b-sides,b,a)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('skinIndex',new T.Uint8BufferAttribute(bones,4))
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
const tailMesh=tailGeometry()
const bodyAnchors=[vec(0,.55,-.312),vec(0,.56,0),vec(0,.573,.34),vec(0,.817,-.602)]
function hindFeet(side){
 return [vec(.125*side,.562,.35),vec(.144*side,.376,.22),vec(.14*side,.226,.493),vec(.132*side,.086,.453)]
}
function foreFeet(side){
 return [vec(.114*side,.552,-.328),vec(.124*side,.341,-.262),vec(.119*side,.121,-.385),vec(.121*side,.083,-.393)]
}
function elbow(shoulder,wrist,pole,a,b){
 const d=wrist.clone().sub(shoulder),l=Math.max(.001,d.length())
 d.normalize()
 const proj=clamp((a*a-b*b+l*l)/(2*l),.04,l*.79)
 const h=Math.sqrt(Math.max(.0004,a*a-proj*proj))
 pole.addScaledVector(d,-pole.dot(d)).normalize()
 return shoulder.clone().addScaledVector(d,proj).addScaledVector(pole,h)
}
function aim(t,pose,p){
 // Absolute phase from the shared simulation clock. The hand accelerates in
 // the last third of the wind-up. Keep the wrist at contact for two ticks.
 const since=t-(p.impactAt||-99),remain=(p.wind||0)-t
 const duration=p.strokeSpan||.39
 const phase=p.wind?clamp(1-remain/duration,0,1):since<.32?1+Math.max(0,since):0
 const lifting=pose==='hold'||pose==='swing'||phase>0
 const power=pose==='hold'?smooth(t-p.holding,.12,.49):['heavy','critical'].includes(p.stroke)?1:p.stroke==='counter'?.64:p.stroke==='second'?.34:0
 const prep=lifting?(pose==='hold'?smooth(t-p.holding,0,.19):phase>0?(p.drew?1:smooth(phase,0,.52)):0):0
 const drive=phase>0?smooth(phase,.54,1)*(1-smooth(phase,1.078,1.315)):0
 const lift=prep*(1-smooth(phase,.65,.995))
 const draw=prep*(1-smooth(phase,1.077,1.31))
 return {lift,drive,power,draw,phase}
}
export function cat(parent,skin=0,paints=null){
 const dog=skin===5
 const root=group(parent),roll=group(root),pelvis=group(roll)
 const spine=rig(pelvis,20),tail=rig(pelvis,16)
 spine.surface(trunk,coat(skin,0,false,paints?.body))
 const strands=spine.surface(bodyFur,coat(skin,0,true),false)
 const mask=dog?canineFace(pelvis):face(pelvis,skin,paints?.face),head=mask.head
 tail.surface(tailMesh,coat(skin,2,false,paints?.tail))
 // A small woven collar marks party members; it sits at the neck and follows
 // the head so it stays put while the cat turns and fights.
 const collar=group(head,0,-.112,.14);collar.rotation.x=.62;collar.visible=false
 const bandMat=new T.MeshStandardMaterial({color:0x2e8b78,roughness:.58,metalness:.02})
 mesh(collar,new T.TorusGeometry(.179,.03,10,36),bandMat)
 const bellMat=new T.MeshStandardMaterial({color:0xe7b44c,roughness:.3,metalness:.55})
 const bell=mesh(collar,new T.SphereGeometry(.03,14,10),bellMat,0,-.183,-.01);bell.castShadow=false
 // Cosmetic accessories bought with fish jerky. They are attached to the head
 // group so they follow every ear flick and head turn.
 const decor=group(head)
 const accCollar=group(decor,0,-.11,.14);accCollar.rotation.x=.62
 mesh(accCollar,new T.TorusGeometry(.183,.015,9,34),0xa63a2e)
 const accBell=mesh(accCollar,new T.SphereGeometry(.027,14,10),0xd8a53e,0,-.182,-.008);accBell.castShadow=false
 function flower(parent,x,y,z,petal,heart,radius,count=6){
  const g=group(parent,x,y,z);g.rotation.z=-.38;g.rotation.x=-.2
  for(let i=0;i<count;i++){
   const a=i/count*PI*2,w=radius*.25
   oval(g,petal,cos(a)*radius*.72,sin(a)*radius*.72,0,radius*.7,w,.007,12).rotation.z=a
  }
  oval(g,heart,0,0,-.009,radius*.36,radius*.34,.013,14)
  return g
 }
 const accDaisy=flower(decor,-.144,.128,-.07,0xfaf4e5,0xe7b23b,.043)
 const accGold=flower(decor,-.145,.135,-.062,0xe8b84d,0xa85c2d,.048,7)
 const accStraw=group(decor,0,.165,-.025);accStraw.rotation.x=-.075
 const strawMat=new T.MeshStandardMaterial({color:0xc5a15d,roughness:.88,metalness:0})
 const strawDark=new T.MeshStandardMaterial({color:0xb28e4c,roughness:.9,metalness:0})
 const strawBrim=mesh(accStraw,new T.CylinderGeometry(.232,.245,.018,26,1,false),strawMat,0,.02,0)
 const strawCrown=mesh(accStraw,new T.CylinderGeometry(.128,.158,.096,24,1,false),strawDark,0,.074,0)
 const strawBand=mesh(accStraw,new T.TorusGeometry(.156,.0105,8,34),0x7b332d,0,.044,0);strawBand.rotation.x=PI/2
 for(const o of [strawBrim,strawCrown,strawBand])o.castShadow=true
 const accessory={collar:accCollar,daisy:accDaisy,straw:accStraw,gold:accGold,none:null}
 let teamOn=false,accessoryId='none'
 function setAccessory(id){
  accessoryId=id&&accessory[id]!==undefined?id:'none'
  for(const [k,g] of Object.entries(accessory))if(g)g.visible=k===accessoryId
  if(accessoryId==='collar'&&teamOn)accCollar.visible=false
 }
 function applyTeam(party){
  collar.visible=!!party;teamOn=!!party
  if(party?.color)bandMat.color.set(party.color)
  if(accessoryId==='collar')accCollar.visible=!teamOn
 }
 const shade=shadow(root,0,0,1.03,1.91,.78)
 const limbs=[]
 for(const side of [-1,1])for(const rear of [0,1]){
  const k=4+(side===1?8:0)+rear*4
  limbs.push({side,rear,base:rear?hindFeet(side):foreFeet(side),k,spot:shadow(root,0,0,.32,.37,.61)})
 }
 const channels={}
 let cycle=0
 function update(p,time,dt){
  const t=p.clock??time,pose=p.act||p.pose||''
  const ease=(name,goal,rate=15)=>{
   const val=channels[name]??+goal
   return channels[name]=lerp(val,+goal,1-Math.exp(-dt*rate))
  }
  const battle=ease('battle',!!p.duel,9)
  const clash=pose==='clash',turn=p.spin||0
  const sleep=ease('sleep',pose==='sleep'||pose==='faint'||pose==='down',10)
  const chew=ease('chew',['eat','gum','food','water','groom'].includes(pose))
  const nod=ease('nod',['food','water','eat'].includes(pose))
  const angry=ease('hiss',pose==='hiss',25)
  const crouch=ease('sit',pose==='poop'||pose==='groom')
  const reach=ease('reach',pose==='stretch')
  const knead=ease('knead',pose==='knead')
  const chat=ease('cry',['wu','nei','yawn','beg'].includes(pose),23)
  const quick=pose==='nei'
  const affection=ease('love',pose==='bump')
  const air=ease('air',p.ground===false&&!p.duel,24)
  const stride=ease('speed',p.running||0)
  const walk=stride*(1-air)
  const proud=ease('proud',pose==='proud')
  const injured=clamp(((p.recoil||0)-t)/.38,0,1)
  const hurt=Math.sin(PI*Math.pow(injured,2.1))
  const block=p.blockedAt!=null?1-smooth(t-p.blockedAt,.025,.32):0
  let {lift,drive,power,draw}=aim(t,pose,p)
  if(!p.duel&&pose==='slap'){
   const f=clamp((p.poseEnd-t)/.36,0,1)
   lift=smooth(1-f,0,.24)*smooth(f,.45,.76);drive=smooth(1-f,.19,.52)*smooth(f,0,.39);draw=lift+drive
  }
  const strikeSide=p.hand||-1
  const threat=clamp(battle+.98*angry,0,1)*(1-sleep)
  const feint=threat*(1-draw)*(1-hurt)*(clash?0:1)
  const shift=feint*(sin(4.22*time)+.48*sin(7.31*time))
  const recoil=p.shove&&!clash&&p.duel?clamp(t-p.recoil+.38,0,.58):0
  const jolt=recoil?(smooth(recoil,.027,.17)*(1-smooth(recoil,.195,.56)))*p.shove:0
  pelvis.position.z=jolt
  // Match stride frequency to the solver speed so the paws stop skating:
  // full gallop is ~5.1 m/s and one cycle sweeps roughly 1.3 m of ground.
  cycle+=dt*(9.8+12.5*stride)*Math.min(1,stride*3)
  const breath=sin(time*3.25)*.008,beat=sin(cycle*2-.64)*walk
  const prep=lift*(.69+.31*power)
  const jump=clamp((p.vy||0)*.038,-.36,.37)*air
  const arch=.143*threat+.103*reach+.017*shift
  const step=p.lane||0
  const shoulder=vec(
   -.027*walk*cos(cycle)-.066*prep*strikeSide+.063*drive*strikeSide+.04*hurt+.025*shift,
   .55+breath-.016*shift+.037*beat-.063*threat+.167*prep+.076*prep*power-.069*drive+.12*hurt+.041*block+step*.028
   -.335*sleep-.225*nod-.30*reach+.325*jump+.021*proud,
   -.312-.051*threat+.061*prep-.194*drive+.081*hurt+.09*block+.023*shift-.075*reach+.083*sleep+.035*beat)
  const lumbar=vec(.015*walk*sin(cycle),.56+arch+.017*beat+breath-.342*sleep-.12*crouch-.082*nod-.035*step+.016*prep,.045*prep-.091*drive+.063*hurt)
  const hip=vec(.012*walk*cos(cycle)-.019*shift,.573+breath+.029*beat+.085*threat+.018*shift+.045*drive-.31*sleep-.28*crouch-.315*jump+.043*reach-.045*prep,.34+.009*threat-.035*drive+.063*hurt-.07*sleep)
  const hx=.014*sin(time*1.6)*(1-battle)+.115*hurt*(p.hitHand||1)-.124*drive*strikeSide+.044*affection+.023*shift-.042*prep*strikeSide
  const meal=pose==='food'?.186:pose==='water'&&!p.puddle?.135:0
  const hy=(dog?.807:.783)+breath+.016*beat-.338*threat-.536*sleep-(.546-meal-.016*sin(time*15))*nod-.459*reach-.14*chew*(1-nod)*crouch+.13*chat+(.025+.036*sin(21*time))*chat*quick+.035*proud
   +.234*prep+.063*power*prep+.079*drive+.149*hurt-.026*shift+.078*block+.54*jump+.02*sin(time*5)*battle
  const hz=(dog?-.673:-.602)-.097*threat+.202*prep-.083*drive+.142*hurt+.031*shift+.11*block+.213*sleep-.084*reach-.021*nod
  head.position.set(hx,hy,hz)
  head.rotation.order='YXZ'
  head.rotation.x=-.064+.03*sin(time*2.5)-.090*threat+.33*hurt-.11*sleep-.602*nod-.22*reach+.2*chat+(quick?.12*sin(time*23):0)+.11*proud+jump-.135*drive
  head.rotation.y=.14*sin(time*1.46)*(1-battle)*(1-walk)+1.07*sleep+.69*crouch*chew-.57*hurt*(p.hitHand||1)+.19*drive*strikeSide+.055*sin(9*time)*chat
  head.rotation.z=-.036*sin(time*2)+.288*affection+.31*hurt-.15*prep*strikeSide+.051*shift
  mask.animate(time,sleep,battle,angry,chat,hurt,chew)
  roll.position.y=clash?.535+sin(turn)*.252+.026*sin(t*22):0
  pelvis.position.y=clash?-.572:0
  roll.rotation.set(clash?.074*sin(t*15):0,0,clash?turn-PI/2:0)
  spine.transform(0,bodyAnchors[0],shoulder,pitch(-.325*threat+.27*prep+jump-.39*reach-.18*nod),vec(1+.06*angry,1+.064*threat,1))
  spine.transform(1,bodyAnchors[1],lumbar,pitch(-.14*threat+jump),vec(1+breath*1.2,1+breath*1.2,1))
  spine.transform(2,bodyAnchors[2],hip,pitch(.32*threat+jump+.19*crouch))
  spine.align(3,bodyAnchors[0],bodyAnchors[3],shoulder,head.position)
  // Inverse kinematics keeps the four pads on the ground while the shoulders dip.
  const placing=clamp(walk*2.1,0,1)
  for(const {side:s,rear,base,k,spot} of limbs){
   const active=strikeSide===s&&!rear,sidePhase=cycle+(s===1?PI:0)+(rear?PI+.9:0)
   const swing=cos(sidePhase)*walk,liftFoot=Math.max(0,sin(sidePhase))*placing
   const baseJoint=(rear?hip:shoulder).clone()
   baseJoint.x+=base[0].x+(rear?.009:.026)*s*threat
   baseJoint.z+=base[0].z-(rear?.34:-.312)
   baseJoint.y+=base[0].y-(rear?.573:.55)
   const ankle=base[3].clone()
   ankle.x+=s*(rear?.048:.099)*threat
   ankle.z+=.325*swing+threat*(rear?.102:-.202)+(rear?.018:-.171)*reach
   ankle.y+=liftFoot*.152+.014*step
   // A stagger goes through the hind feet first. Let the front pair release
   // in sequence and settle into a staggered guard as the weight comes back.
   if(battle&&(!rear||s>0))ankle.z+=(rear?.061:.078)*s*threat
   if(recoil>0){
    const phase=(recoil-(rear?0:.053)-(s>0?.044:0))
    const hop=Math.max(0,Math.sin(PI*clamp(phase/.191,0,1)))
    ankle.y+=.37*p.shove*hop
    ankle.z-=.35*jolt*(rear?-.4:1)
   }
   let flex=liftFoot*.86+air*(rear?-.72:.82)
   ankle.y+=air*(rear?.153:.113)+knead*(rear?0:.078*Math.max(0,sin(time*11)*s))
   ankle.z+=air*(rear?.228:-.223)
   if(rear){ankle.z-=.268*crouch+.168*sleep}
   else{
    ankle.z+=.11*sleep+.03*nod
    if(active){
     const tip=vec(s*(.255+.061*power),.776+.186*power+.018*lift*sin(17*t),-1.013-.016*power)
     tip.lerp(vec(s*.068,.431,-1.195),drive)
     ankle.lerp(tip,Math.min(1,draw))
     flex=lerp(flex,1.36+.12*lift-.85*drive,draw)
    }else{
     ankle.z+=.102*prep-.047*drive
     ankle.y+=.011*lift
    }
    ankle.z+=.078*hurt
   }
   if(clash){ankle.y+=.183+.071*sin(t*27+s*2+rear);ankle.z+=.127*sin(t*23+s*2+rear);ankle.x+=.061*s}
   const wrist=ankle.clone().add(vec(0,rear?.024:.043,0).applyAxisAngle(axis,flex))
   let mid,distal
   if(rear){
    distal=wrist.clone().add(vec(.003*s,.124-.049*sleep-.036*crouch,.053+.023*threat+.071*sleep+.121*crouch))
    mid=elbow(baseJoint,distal,vec(.092*s,0,-1),.234,.292)
   }else{
    distal=wrist
    mid=elbow(baseJoint,wrist,vec(.15*s+(active?.73*s*draw:0),-.37,1),.217,.259)
    if(active)mid.lerp(vec(.322*s,.463+.042*power,-.71).lerp(vec(.166*s,.395,-.873),drive),.88*Math.min(1,draw))
   }
   spine.align(k,base[0],base[1],baseJoint,mid)
   spine.align(k+1,base[1],base[2],mid,distal)
   spine.align(k+2,base[2],base[3],distal,ankle)
   spine.transform(k+3,base[3],ankle,pitch(flex))
   spot.position.set(ankle.x,.019,ankle.z-.052+jolt)
   spot.visible=ankle.y<.135&&!air&&!clash&&!sleep
  }
  shade.visible=!air
  const path=hip.clone().add(vec(0,.036,.149))
  for(let j=0;j<=15;j++){
   const u=j/15
   let a=.42+1.03*sin(u*2.75)+1.23*smooth(u,.685,1)+.105*sin(time*3+u*5)
   a=lerp(a,-1.34+.61*(1-smooth(u,0,.33))+.81*smooth(u,.56,1)+.164*cos(time*6-u*2)+.28*hurt+.25*prep-.15*shift,threat)
   a=lerp(a,-.39+.43*sin(u*4+time*3.42),walk+.33*air)
   a=lerp(a,-.55+.52*smooth(u,0,.42),sleep)
   a=lerp(a,-.36,crouch);if(clash)a=-.24+.13*sin(16*t+u*4)
   let h=1.08*(1-threat)*(.71+.3*sin(u*4.3+time*1.7))+.275*sin(time*2.45-u*3.8)+threat*(.53+.64*sin(time*4.9-u*3.6)+.29*drive)+u*.65
   if(clash)h=.19*sin(t*12-u*3);h=lerp(h,4.85*u,sleep);h=lerp(h,4.35*u,crouch)
   if(dog){a=.43+u*4.78;h=.25*sin(t*8-u)+.18}
   if(path.y<.135&&a<0)a*=smooth(path.y,.055,.135)
   const tangent=vec(sin(h)*cos(a),sin(a),cos(h)*cos(a))
   tail.transform(j,vec(0,0,u*1.085),path,new T.Quaternion().setFromUnitVectors(forward,tangent),vec(dog?1.38:1+.27*threat,dog?1.38:1+.27*threat,1))
   path.addScaledVector(tangent,1.085/15)
  }
 }
 function detail(v){strands.visible=mask.fur.visible=v}
 function setTeam(party){applyTeam(party)}
 setAccessory('none')
 return {root,head,update,detail,setTeam,setAccessory,dispose(){spine.skin.dispose();tail.skin.dispose();bandMat.dispose();bellMat.dispose()}}
}
