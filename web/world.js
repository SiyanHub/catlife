import * as T from 'three'
import {PI,sin,cos,group,mesh,rod,tube,block,cyl,oval,hoop,texture,plane,freeze,shadow,seeded,mat} from './mesh.js'
import {mergeGeometries} from './merge.js'
import {boxes,points,court,stall,weather,clamp,inFrontOfCat,areas,treasures} from './town.js'
import {Sky} from './addons/objects/Sky.js'
const loadManager=new T.LoadingManager()
loadManager.onProgress=(url,loaded,total)=>window.__catLoad?.(loaded,total)
const texLoader=new T.TextureLoader(loadManager)
async function loadPbr(base){
 const [color,normal,rough]=await Promise.all(['Color','NormalGL','Roughness'].map(k=>texLoader.loadAsync('./tex/'+base+'_'+k+'.jpg')))
 color.colorSpace=T.SRGBColorSpace
 for(const t of [color,normal,rough]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8}
 return {color,normal,rough}
}
const pbr={}
for(const key of ['asphalt','paving','lawn','brick','plaster','concrete']){
 try{pbr[key]=await loadPbr(key)}catch(err){pbr[key]=null;console.warn('贴图缺失，回退到程序化材质：'+key)}
}
const wetMats=[]
function pbrMat(key,rx,ry,{roughness=1,metalness=0,normalScale=1,color=0xffffff}={}){
 const s=pbr[key];if(!s)return null
 const rep=t=>{const c=t.clone();c.needsUpdate=true;c.repeat.set(rx,ry);return c}
 const m=new T.MeshStandardMaterial({color,map:rep(s.color),normalMap:rep(s.normal),roughnessMap:rep(s.rough),roughness,metalness})
 m.normalScale.set(normalScale,normalScale)
 wetMats.push({m,rough:roughness,color:new T.Color(color)})
 return m
}
const rnd=seeded(205321),pick=a=>a[Math.floor(rnd()*a.length)]
const cream=0xfff0c7,iron=0x364e4f,wood=0xb46b3c,teal=0x27817c,red=0xd04f31
const surfaces=new Map()
function tex(key,w,h,draw,unlit=false){
 if(!surfaces.has(key))surfaces.set(key,new (unlit?T.MeshBasicMaterial:T.MeshStandardMaterial)({map:texture(w,h,draw),roughness:.86,metalness:0}))
 return surfaces.get(key)
}
function sign(g,name,x,y,z,w,h,bg='#287065',fg='#fff3cf'){
 block(g,iron,x,y,z-.082,w+.11,h+.105,.15)
 const m=tex('sign'+name,1024,168,(c,W,H)=>{
  c.fillStyle=bg;c.fillRect(0,0,W,H);c.strokeStyle=fg;c.lineWidth=4;c.strokeRect(10,10,W-20,H-20)
  c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.font='900 112px "Microsoft YaHei",sans-serif'
  c.fillText([...name].join(' '),W/2,H/2+4,888)
  for(const s of [54,970]){c.beginPath();c.arc(s,84,10,0,PI*2);c.fill()}
 })
 plane(g,m,x,y,z+.009,w,h)
}
function facade(idx){
 const material=tex('wall'+idx,768,960,(c,W,H)=>{
  const brick=idx===1||idx===3
  c.fillStyle=['#efd9ba','#c77d5d','#dfd3b4','#d99773'][idx]
  c.fillRect(0,0,W,H)
  for(let y=0;y<H;y+=brick?12:32)for(let x=-30;x<W;x+=brick?32:48){
   c.fillStyle='rgba(94,42,26,'+(rnd()*(brick?.152:.065))+')';c.fillRect(x+((y/12)%2===0?0:14),y,brick?31:47,brick?11:31)
  }
  for(let i=0;i<2300;i++){c.fillStyle='rgba(255,255,228,.115)';c.fillRect(rnd()*W,rnd()*H,rnd()*8,rnd()*4)}
  for(let j=0;j<4;j++){
   let y=42+j*234
   c.fillStyle='rgba(52,28,10,.13)';c.fillRect(0,y-36,W,10)
   c.fillStyle='#ecd1ac';c.fillRect(0,y-41,W,6)
   for(let i=0;i<4;i++){
    const x=i*186+39
    c.fillStyle='rgba(75,37,26,.25)';c.fillRect(x-11,y-8,150,159)
    c.fillStyle='#fff1d5';c.fillRect(x-6,y-4,144,144)
    for(let a=0;a<2;a++){
     const u=x+67*a
     c.fillStyle=pick(['#56747b','#829b9b','#547282','#39596a','#567884']);c.fillRect(u,y,62,133)
     c.fillStyle='#cfd6c7';c.fillRect(u,y+32,62,5)
     c.fillStyle='rgba(45,50,50,.34)';c.fillRect(u,y,62,10);c.fillRect(u,y+37,62,9)
     if(rnd()<.58){
      c.fillStyle=pick(['#f9d29a','#9dbbb4','#d6b8a2','#edf0d1']);c.fillRect(u,y+38,21,94)
      c.fillStyle='rgba(65,45,40,.15)';c.fillRect(u+6,y+38,4,94)
     }
     c.fillStyle='rgba(228,253,255,.15)';c.beginPath();c.moveTo(u,y+89);c.lineTo(u+61,y+42);c.lineTo(u+61,y+59);c.lineTo(u,y+106);c.fill()
    }
    c.fillStyle='#e3caad';c.fillRect(x-12,y+140,156,8)
    c.fillStyle='rgba(52,32,28,.17)';c.fillRect(x-10,y+148,156,12)
   }
  }
 })
 if(pbr.plaster){
  const n=pbr.plaster.normal.clone();n.needsUpdate=true;n.repeat.set(7,9)
  material.normalMap=n;material.normalScale.set(.32,.32)
  material.roughness=.88
 }
 if(!material.emissiveMap){
  const random=seeded(6+idx*379)
  material.emissiveMap=texture(768,960,(c,W,H)=>{
   c.fillStyle='#000';c.fillRect(0,0,W,H)
   for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    if(random()>.42)continue
    const x=i*186+39,y=42+j*234
    for(let a=0;a<2;a++){
     const u=x+67*a
     const g=c.createLinearGradient(0,y,0,y+133)
     g.addColorStop(0,'#f2994b');g.addColorStop(.52,'#ffcd7f');g.addColorStop(1,'#b86f32')
     c.fillStyle=g;c.fillRect(u,y,62,32);c.fillRect(u,y+37,62,96)
     c.fillStyle='#70361a';c.fillRect(u+(a?38:0),y+37,24,96)
    }
   }
  })
  material.emissive.set(0xfff4d2);material.emissiveIntensity=0
 }
 return material
}
function ac(g,x,y,z,s=1){
 const a=group(g,x,y,z);a.scale.setScalar(s)
 block(a,0xe7e0c8,0,0,0,1.04,.633,.414)
 cyl(a,0x62767a,-.17,0,.225,.247,.041).rotation.x=PI/2
 for(let i=-3;i<=3;i++)block(a,0xb9c2b5,-.17,i*.066,.257,.47,.018,.033)
 block(a,0xc05535,.265,.144,.214,.17,.069,.02)
}
function awning(g,x,y,z,w,c,depth=1.34){
 const n=Math.round(w/.54)
 for(let j=0;j<n;j++){
  const m=j%2===0?c:cream,k=x-w/2+(j+.5)*w/n
  block(g,m,k,y,z,w/n+.001,.084,depth).rotation.x=.213
  block(g,m,k,y-.222,z+depth*.48,w/n,.2,.078)
  oval(g,m,k,y-.303,z+depth*.48,w/n*.5,.089,.04,8)
 }
}
function pot(g,x,y,z,s=1){
 const q=group(g,x,y,z);q.scale.setScalar(s)
 cyl(q,0xad5339,0,.17,0,.227,.34,.161,9);cyl(q,0xe79261,0,.322,0,.253,.08,.253,9)
 cyl(q,0x4e3e33,0,.37,0,.213,.037,.213,9)
 for(let j=0;j<6;j++){
  let b=j*1.05
  const l=oval(q,pick([0x5a913c,0x32613e,0x8eae4f]),.137*cos(b),.585,.137*sin(b),.102,.29,.083,7)
  l.rotation.z=-cos(b)*.67;l.rotation.x=sin(b)*.67
 }
}
const shops=['邻里理发店','幸福小卖部','春风早点','巷口照相馆','顺丰水果铺','桂花包子','小区服务站','好再来面馆','家电维修','福兴花店','巷子手作坊','下午茶铺','团结书店','老吴杂货']
const shellMats=new Map()
const glassMat=new T.MeshPhysicalMaterial({color:0x9fb8c8,roughness:.06,metalness:0,transparent:true,opacity:.2,envMapIntensity:1.6,depthWrite:false})
function shellMat(index){
 if(shellMats.has(index))return shellMats.get(index)
 const brick=index%4===1||index%4===3
 const m=pbrMat(brick?'brick':'plaster',3,5,{normalScale:.9})
 if(m)m.color.set([0xecd0a8,0xc88769,0xdec4a4,0xd99873][index%4])
 shellMats.set(index,m)
 return m
}
function building(scene,o,index){
 const g=group(scene,o.x,0,o.z);g.rotation.y=o.rot
 const w=Math.max(o.w,o.d),d=Math.min(o.w,o.d),h=o.h,f=d/2
 const shell=shellMat(index)
 if(shell){
  const s=new T.Mesh(new T.BoxGeometry(1,1,1),shell)
  s.position.set(0,h/2,0);s.scale.set(w,h,d);s.castShadow=true;s.receiveShadow=true;g.add(s)
 }else block(g,[0xecd0a8,0xc88769,0xdec4a4,0xd99873][index%4],0,h/2,0,w,h,d)
 plane(g,facade(index%4),0,3.8+(h-3.8)/2,f+.015,w,h-3.8)
 {const parts=[]
  for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let a=0;a<2;a++){
   const px=i*186+39+67*a,py=42+j*234
   const pg=new T.PlaneGeometry(62/768*w,133/960*(h-3.8))
   pg.translate((px+31)/768*w-w/2,3.8+(h-3.8)*(1-(py+66.5)/960),f+.017)
   parts.push(pg)
  }
  const merged=mergeGeometries(parts);for(const p of parts)p.dispose()
  if(merged){const glass=new T.Mesh(merged,glassMat);glass.renderOrder=2;glass.castShadow=false;g.add(glass)}
 }
 block(g,0x716051,0,h,0,w+.3,.24,d+.32)
 block(g,0xc6b097,0,h+.23,0,w+.12,.33,d+.19)
 block(g,0xd0c9ab,0,1.94,f+.017,w,3.85,.15)
 block(g,0x547777,0,.33,f+.11,w,.66,.09)
 block(g,cream,0,3.78,f+.246,w+.05,.17,.49)
 const shop=index%4!==0||index===0,col=[0x397c75,0xcf4832,0xd79538,0x426772][index%4]
 const m=group(g,0,0,f+.148)
 for(const x of [-4.61,4.64])cyl(m,0x837f6b,x,(h-.4)/2,0,.069,h-.4,.069,7)
 if(shop){
  sign(m,shops[index%shops.length],.4,3.2,.19,6.83,.883,['#226353','#ba3926','#cc6428','#315560'][index%4])
  for(let i=0;i<5;i++){
   const x=-2.02+i*1.262
   block(m,iron,x,1.39,0,1.244,2.66,.15)
   block(m,0x48676a,x,1.39,.081,1.134,2.37,.09)
   block(m,0x759992,x,1.875,.156,1.085,.91,.04)
   block(m,0xf4cd73,x,1.18,.175,1.13,.081,.019)
   if(i!==2){block(m,0x78503c,x,.58,.12,1.12,.811,.08)
    for(let a=0;a<5;a++)block(m,pick([red,cream,0x849943,0x55a1a6]),x-.425+a*.214,1.079,.186,.15,.18+rnd()*.23,.13)}
  }
  awning(m,.46,2.66,.59,6.71,col)
  if(index%2===1)for(const x of [-2.58,3.6]){
   cyl(m,iron,x,2.34,1.163,.019,.412)
   oval(m,red,x,2.01,1.163,.221,.32,.221,11)
   cyl(m,0xf4b339,x,1.676,1.163,.046,.184)
  }
 }else{
  for(let i=0;i<3;i++){
   const x=-3+i*3.05
   block(m,0x397472,x,1.5,0,2.764,2.93,.11)
   for(let j=0;j<11;j++)block(m,0x709493,x,j*.26+.139,.066,2.71,.04,.056)
  }
  sign(m,(index+1)+' 号楼',0,3.327,.14,2.422,.57)
 }
 block(m,0x345775,-3.847,2.41,.08,.72,.52,.172)
 block(m,0x77827c,-3.889,1.01,0,.5,.65,.29)
 pot(m,-3.53,0,.344,.92)
 for(let j=0;j<4;j++){
  let y=3.8+(h-3.8)*(j+.25)/4
  ac(m,(j+index)%2?3.07:-3.37,y,.12)
  const x=(j+index)%2?-1.94:1.71
  block(m,0xd3bea1,x,y-.2,.271,3.452,.17,.885)
  for(let l=0;l<10;l++)block(m,iron,x-1.619+l*.36,y+.257,.675,.033,.82,.033)
  block(m,iron,x,y+.67,.689,3.47,.072,.072)
  if((index+j)%3===0)for(let i=0;i<3;i++)block(m,[teal,red,cream][i],x-1.067+i*.85,y+.255,.714,.678,.955,.045)
  if(j<2)pot(m,x+1.15,y-.1,.42,.61)
 }
 freeze(g)
}

const leafTexture=texture(256,256,(c,w,h)=>{
 c.clearRect(0,0,w,h)
 const rr=seeded(41277)
 for(let i=0;i<58;i++){
  const x=rr()*w,y=rr()*h,len=16+rr()*25,wid=8+rr()*11,a=rr()*PI*2
  c.save();c.translate(x,y);c.rotate(a)
  c.fillStyle=['#496e32','#557d39','#638b40','#40622e','#719646','#5a8138'][i%6]
  c.beginPath();c.moveTo(-len,0);c.quadraticCurveTo(0,-wid*1.6,len,0);c.quadraticCurveTo(0,wid*1.6,-len,0);c.fill()
  c.strokeStyle='rgba(28,44,20,.37)';c.lineWidth=1.4;c.beginPath();c.moveTo(-len*.8,0);c.lineTo(len*.72,0);c.stroke()
  c.restore()
 }
})
const leafMaterial=new T.MeshStandardMaterial({map:leafTexture,alphaTest:.36,side:T.DoubleSide,roughness:.94,metalness:0})
function treeLeaves(g,h,tall){
 const rr=seeded(Math.round(h*10000)+31),parts=[],count=tall?12:10
 for(let i=0;i<count;i++){
  const ang=i*2.399+rr()*.9,rad=(.26+rr()*1.12)*(tall?1.05:.86)
  const cx=sin(ang)*rad,cz=cos(ang)*rad,cy=h+1.72+rr()*1.4-rad*.08
  for(let k=0;k<7;k++){
   const w=.5+rr()*.7,hh=.42+rr()*.56
   const geo=new T.PlaneGeometry(w,hh)
   const e=new T.Euler((rr()-.5)*1.35,rr()*PI*2,(rr()-.5)*1.35)
   const m=new T.Matrix4().compose(new T.Vector3(cx+(rr()-.5)*1.02,cy+(rr()-.5)*.92,cz+(rr()-.5)*1.02),new T.Quaternion().setFromEuler(e),new T.Vector3(1,1,1))
   geo.applyMatrix4(m);parts.push(geo)
  }
 }
 const merged=mergeGeometries(parts);for(const p of parts)p.dispose()
 if(!merged)return
 const leaves=new T.Mesh(merged,leafMaterial);leaves.castShadow=true;leaves.receiveShadow=true;g.add(leaves)
}
function tree(g,tall){
 const h=tall?4.63:3.78+rnd()*.74,rr=seeded(Math.round(h*1000)+7)
 cyl(g,0x6f4c37,0,h*.53,0,.205,h*1.07,.33,12)
 cyl(g,0x5a3d2d,0,.34,0,.285,.63,.33,12)
 for(let i=0;i<6;i++){
  const a=i*2.25+rr()*.6,rise=.7+rr()*.9
  rod(g,0x76513a,[0,h*(.42+rr()*.22),0],[(1.1+rr()*.55)*sin(a),h*.86+rise,(1.1+rr()*.55)*cos(a)],.145,.053,9)
 }
 treeLeaves(g,h,tall)
}
function produce(g,fish){
 const col=fish?0x2c9399:0xcf5439
 block(g,wood,0,.441,0,3.78,.78,1.64)
 block(g,col,0,.782,0,3.96,.42,1.76)
 block(g,cream,0,.548,.844,3.84,.088,.079)
 for(let i=-1;i<=1;i++){
  const x=i*1.265
  block(g,fish?0x90c6be:0x5b4834,x,1,0,1.23,.058,1.6)
  if(fish)for(let j=0;j<3;j++){
   oval(g,0xa1ccd0,x,1.08,.57-.54*j,.517,.115,.171,9)
   oval(g,0x25383e,x-.287,1.136,.669-.54*j,.039,.039,.039,7)
   cyl(g,0x4d8796,x+.426,1.066,.58-.54*j,.12,.2,.021,4).rotation.z=-PI/2
  }
  else for(let j=0;j<15;j++)oval(g,[0xf29429,0xa5bb46,red][i+1],x-.404+j%3*.386,1.13,Math.floor(j/3)*.292-.61,.18,.17,.171,8)
 }
 for(let s of [-1,1])cyl(g,iron,s*1.893,1.527,-.7,.059,3.072)
 block(g,iron,0,2.692,-.113,4.51,.069,2.51)
 awning(g,0,2.87,0,4.66,col,2.67)
 sign(g,fish?'老吴鲜鱼铺':'四季鲜果',0,2.799,1.308,2.62,.493,fish?'#176665':'#b14227')
}
function prop(scene,o){
 const g=group(scene,o.x,0,o.z),w=o.w,d=o.d,h=o.h
 g.rotation.y=o.rot
 switch(o.kind){
 case 'tree':tree(g,o.x===-5);break
 case 'bed':
  block(g,0xb16145,0,.198,0,w,.396,d);block(g,0xf0c997,0,.37,0,w+.056,.09,d+.056)
  block(g,0x80a644,0,.416,0,w-.18,.04,d-.18)
  for(let i=0;i<15;i++){
   let x=(rnd()-.5)*(w-.3),z=(rnd()-.5)*(d-.3)
   oval(g,pick([0x487236,0x638c31,0x608a4b,0xa8bf52]),x,.469,z,.31,.197+rnd()*.232,.274,8)
   if(i%2===1)oval(g,pick([0xffefe3,0xe98147,0xffca4d]),x,.792,z,.102,.107,.102,6)
  }break
 case 'stall':case 'fruit':produce(g,o.kind==='stall');break
 case 'van':
  block(g,0x588887,0,.853,0,2.44,1.021,5.32)
  block(g,0x385466,0,1.359,-.53,2.381,.795,4.031)
  block(g,0xfff7cf,0,1.796,-.53,2.45,.209,4.186)
  block(g,cream,0,.93,0,2.48,.234,5.339)
  for(const s of [-1,1]){
   for(const z of [-1.7,1.66]){
    cyl(g,0x242733,s*1.204,.462,z,.458,.176).rotation.z=PI/2
    cyl(g,0xdcd5bc,s*1.305,.462,z,.247,.063).rotation.z=PI/2
   }
   block(g,cream,s*.835,.861,2.676,.476,.195,.05)
   for(let i=0;i<3;i++)block(g,cream,s*1.206,1.316,-2.467+i*1.421,.074,.83,.111)
  }
  block(g,iron,0,.511,2.688,2.452,.148,.09);break
 case 'wall':
  block(g,0xb36346,0,.55,0,w,1.111,d)
  block(g,0xf1ca91,0,1.113,0,w+.106,.091,d+.106)
  for(let j=1;j<6;j++)block(g,0xcc865f,0,.176*j,0,w+.01,.014,d+.01)
  break
 case 'box':
  block(g,0xd69b58,0,h/2,0,w,h,d)
  block(g,0xffcc88,0,h+.004,0,.175,.022,d+.015)
  block(g,0xfee4b9,0,h*.61,d*.506,.312,.184,.021)
  for(let i=0;i<5;i++)block(g,0x5e4434,-.09+.042*i,h*.61,d*.524,.018,.102,.019);break
 case 'bin':
  block(g,0x318673,0,.617,0,.925,1.142,.929);block(g,0x1f544a,0,1.224,0,1.076,.116,1.06);break
 case 'bench':
  for(let j=0;j<4;j++)block(g,wood,0,.529,-.262+j*.177,2.77,.102,.157)
  for(let s of [-1,1]){block(g,iron,s*1.002,.266,0,.119,.55,.615);block(g,iron,s*1.002,.807,-.335,.089,.772,.115)}
  for(let j=0;j<2;j++)block(g,wood,0,.867+j*.226,-.287,2.752,.176,.105)
  break
 case 'pole':cyl(g,iron,0,1.5,0,.063,3);break
 case 'lamp':
  cyl(g,iron,0,2.16,0,.064,4.32,.116);cyl(g,iron,0,.329,0,.177,.63)
  cyl(g,0xffe29c,0,4.409,0,.361,.531,.235,6)
  cyl(g,iron,0,4.737,0,.07,.223,.482,6);break
 case 'basket':
  block(g,0x24545b,0,1.788,0,.186,3.58,.18);block(g,0x24545b,0,2.987,.615,.182,.177,1.246)
  block(g,cream,0,3.263,1.139,1.9,1.133,.089)
  for(const x of [-.32,.32])block(g,red,x,3.126,1.194,.043,.418,.029)
  for(const y of [2.923,3.312])block(g,red,0,y,1.196,.671,.053,.02)
  hoop(g,red,0,2.94,1.45,.253,.028).rotation.x=PI/2
  for(let i=0;i<10;i++)for(let s of [-1,1]){
   const a=i*.628,b=a+s*.7;rod(g,cream,[.24*cos(a),2.93,1.45+.24*sin(a)],[.175*cos(b),2.65,1.45+.175*sin(b)],.01)
  }break
 case 'bike':
  for(let s of [-1,1]){
   hoop(g,0x354041,s*.596,.26,0,.222,.069)
   cyl(g,0x98a399,s*.596,.26,0,.171,.071).rotation.x=PI/2
  }
  block(g,red,0,.369,0,1.13,.142,.441)
  oval(g,red,-.398,.531,0,.462,.241,.279)
  oval(g,iron,-.32,.755,0,.451,.098,.272)
  rod(g,red,[.524,.381,0],[.41,1.02,0],.16)
  block(g,iron,.412,1.038,0,.09,.085,.855)
  oval(g,cream,.523,1.028,0,.116,.143,.157);break
 case 'ac':ac(g,0,.763,0,1.74);break
 }
 return freeze(g)
}

function ground(scene){
 const paving=tex('paving',1024,1024,(c,w,h)=>{
  c.fillStyle='#a99b87';c.fillRect(0,0,w,h)
  for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
   const x=i*128+(j%2)*64,y=j*64
   c.fillStyle=pick(['#c8baa4','#ccbca8','#c7b6a0','#cabbab','#d0bfa9','#c4b49f']);c.fillRect(x,y,127,63)
   c.fillStyle='rgba(255,251,220,.31)';c.fillRect(x,y,127,1.8)
   c.fillStyle='rgba(55,43,29,.15)';c.fillRect(x,y+61,127,2)
  }
  for(let k=0;k<18;k++){
   const x=rnd()*w,y=rnd()*h,r=30+rnd()*90
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,'rgba(70,54,37,.095)');g.addColorStop(1,'rgba(70,54,37,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  }
  for(let j=0;j<34000;j++){c.fillStyle=rnd()<.7?'#54341912':'#ffffff1c';c.fillRect(rnd()*w,rnd()*h,1+rnd()*4,1+rnd()*3)}
 })
 paving.map.wrapT=paving.map.wrapS=T.RepeatWrapping;paving.map.repeat.set(10,9);paving.roughness=.91
 plane(scene,pbrMat('paving',12,11,{normalScale:.85})||paving,areas.paving.x,-.012,areas.paving.z,areas.paving.w,areas.paving.d).rotation.x=-PI/2
 const lawn=tex('lawn',512,512,(c,w,h)=>{
  c.fillStyle='#5d7542';c.fillRect(0,0,w,h)
  for(let i=0;i<380;i++){
   const x=rnd()*w,y=rnd()*h,r=8+rnd()*34
   c.fillStyle=rnd()<.5?'rgba(103,127,65,.20)':'rgba(49,73,39,.20)'
   c.beginPath();c.ellipse(x,y,r,r*.45,rnd()*PI,0,PI*2);c.fill()
  }
  for(let i=0;i<28000;i++){
   const x=rnd()*w,y=rnd()*h
   c.strokeStyle=rnd()<.5?'rgba(139,164,86,.36)':'rgba(40,63,33,.33)';c.lineWidth=1
   c.beginPath();c.moveTo(x,y);c.lineTo(x+(rnd()-.5)*3,y-2-rnd()*4);c.stroke()
  }
 })
 lawn.map.wrapS=T.RepeatWrapping;lawn.map.wrapT=T.RepeatWrapping;lawn.map.repeat.set(3,5);lawn.roughness=.97
 plane(scene,pbrMat('lawn',5,9,{normalScale:1})||lawn,areas.lawn.x,.002,areas.lawn.z,areas.lawn.w,areas.lawn.d).rotation.x=-PI/2
 const m=tex('court',1024,1280,(a,w,h)=>{
  a.fillStyle='#cb6948';a.fillRect(0,0,w,h);a.strokeStyle='#ffefd3';a.lineWidth=8;a.strokeRect(44,57,w-88,h-114)
  for(let i=0;i<2;i++){
   a.save();a.translate(w/2,i?h-57:57);a.scale(1,i?-1:1)
   a.beginPath();a.arc(0,289,110,0,2*PI);a.stroke()
   a.fillStyle='#388c83';a.fillRect(-151,0,302,289);a.strokeRect(-151,0,302,289)
   a.beginPath();a.arc(0,0,398,0,PI);a.stroke();a.restore()
  }
  a.beginPath();a.arc(w/2,h/2,98,0,2*PI);a.stroke()
  a.fillStyle='#ffefd3';a.fillRect(44,h/2-4,w-88,8)
  for(let j=0;j<16000;j++){a.fillStyle='#ffffff10';a.fillRect(rnd()*w,rnd()*h,2+rnd()*11,3+rnd()*5)}
 })
 if(pbr.concrete){
  const n=pbr.concrete.normal.clone();n.needsUpdate=true;n.repeat.set(8,9)
  m.normalMap=n;m.normalScale.set(.55,.55)
 }
 plane(scene,m,areas.court.x,.003,areas.court.z,areas.court.w,areas.court.d).rotation.x=-PI/2
 const lane=group(scene)
 block(lane,0x797979,areas.road.x,-.002,areas.road.z,areas.road.w,.012,areas.road.d)
 {const asphalt=pbrMat('asphalt',9,1.1,{normalScale:.9})
  if(asphalt)plane(lane,asphalt,areas.road.x,.004,areas.road.z,areas.road.w,areas.road.d).rotation.x=-PI/2}
 for(let x=-16;x<18;x+=2.4)block(lane,0xf3deaa,x,.008,-9.22,1.21,.012,.08)
 for(let x=0;x<8;x++)block(lane,cream,-1.4,.008,-10.99+x*.46,2,.012,.23)
 for(let j=0;j<390;j++){
  const a=rnd()*PI*2,l=rnd()*4
  let x=-5+l*cos(a)*1.6,z=-2+l*sin(a)*1.5
  if(j>120){x=rnd()*32-16;z=rnd()*28-12}
  block(lane,pick([0xc39540,0xcb8e36,0x9e9b3e,0x929640]),x,.019,z,.043+rnd()*.046,.006,.112+rnd()*.06).rotation.y=a
 }
 for(const x of [-5.2,15.9,-15.2]){
  block(lane,iron,x,.014,2,.66,.01,.53)
  for(let j=0;j<7;j++)block(lane,0x868681,x-.264+j*.091,.022,2,.04,.012,.5)
 }
 for(let j=0;j<4;j++){const a=j*3.18;block(lane,0x517a72,-10.45,2.79,9.94+a*.002,5.82,.147,4.54).rotation.x=.12}
 for(let i=0;i<21;i++)block(lane,0x60958d,-13.25+i*.28,2.89,9.94,.086,.092,4.61).rotation.x=.12
 sign(lane,'阳光车棚',-10.43,2.51,12.22,2.74,.465)
 for(let x of [-15,15]){
  const a=group(lane,x,0,2.4)
  cyl(a,0x77614b,0,3.67,0,.15,7.34,.189)
  block(a,wood,0,7.03,0,.16,.151,2.57)
 }
 for(let z of [1,2,3])tube(lane,iron,[[-15,7.18,z],[-6,6.15,z],[5,6.02,z],[15,7.18,z]],.021,16,5)
 for(let i=0;i<2;i++){
  const a=group(lane,-10+i*15,0,-13.1)
  for(let s of [-1,1])cyl(a,iron,s*3,1.45,0,.04,2.9)
  tube(a,iron,[[-3,2.88,0],[0,2.61,0],[3,2.88,0]],.019)
  for(let j=0;j<5;j++){
   const x=j*1.04-2,k=pick([0x7daab7,cream,0xb1cc93,red,0xf2ad55])
   block(a,k,x,2.229+Math.abs(x)*.061,0,.64,.89,.042)
   if(j%2===0)block(a,k,x,2.415+Math.abs(x)*.061,0,1.002,.31,.046)
  }
 }
 // East pocket park: stepping stones lead between the old street and a
 // timber pavilion; the garden itself is a soft lawn put down above.
 for(const [x,z,s,rot] of [[22.35,2.35,.54,0],[23.3,3.15,.48,1.2],[24.25,4,.52,.5],[25,5.05,.5,2.1],[25.45,6.25,.51,.8],[25.75,7.45,.48,1.7]])oval(lane,0xbcae97,x,.014,z,s,.012,s*.63,14).rotation.y=rot
 const roof=cyl(lane,0x7c3b2d,26,2.96,11.15,2.46,1.05,.15,4);roof.rotation.y=PI/4
 cyl(lane,0x4e2d24,26,3.5,11.15,.074,.23,.028,8)
 for(const x of [24.75,27.25])for(const z of [9.95,12.45])cyl(lane,0x684938,x,1.38,z,.075,2.76,.085,10)
 for(const x of [24.03,27.97])block(lane,0x7c3b2d,x,2.42,11.15,.1,.16,2.95)
 for(const z of [9.88,12.42])block(lane,0x7c3b2d,26,2.42,z,3.95,.16,.1)
 freeze(lane)
}
export function fish(g){
 const a=group(g)
 oval(a,0x6694a8,0,0,0,.279,.116,.088)
 oval(a,0xbfd1c0,0,-.04,0,.24,.086,.089)
 for(const s of [-1,1]){
  oval(a,0x25393c,-.152,.009,s*.08,.022,.027,.013,8)
  oval(a,0xd67145,.283,s*.056,0,.1,.046,.049,9).rotation.z=s*.64
 }
 return freeze(a)
}
export function loot(scene,kind){
 if(kind==='鱼')return fish(scene)
 const g=group(scene)
 if(kind==='便便')for(let i=0;i<3;i++)oval(g,0x723c23,0,.061*i,0,.151-i*.038,.071,.126-i*.032)
 else if(kind==='毛线球'){oval(g,red,0,0,0,.176,.176,.176)
  for(let i=0;i<7;i++){const h=hoop(g,0xf79b6b,0,0,0,.172,.009);h.rotation.y=i*.414;h.rotation.x=i*.759}}
 else{cyl(g,teal,0,0,0,.131,.049);cyl(g,cream,0,.029,0,.09,.009)}
 return freeze(g)
}
function resource(parent,o){
 const g=group(parent,o.x,0,o.z)
 if(o.puddle){
  oval(g,0x8ebbc9,0,.014,0,.848,.013,.408,28)
  oval(g,0x8ebbc9,-.24,.009,.22,.58,.018,.32,22)
  oval(g,0xd1e5e5,.19,.028,-.208,.36,.005,.041,15)
  oval(g,0xd1e5e5,-.41,.028,.329,.173,.005,.032,14)
  freeze(g);g.visible=false;return g
 }
 if(o.type==='water'||o.type==='food'){
  const water=o.type==='water'
  cyl(g,water?0x458fc1:red,0,.089,0,.394,.159,.315,24)
  cyl(g,water?0x61d3e6:0x965835,0,.167,0,.366,.015,.361,24)
  hoop(g,cream,0,.169,0,.382,.028).rotation.x=PI/2
  if(water)hoop(g,0xbeffff,0,.178,0,.192,.007).rotation.x=PI/2
  else for(let j=0;j<36;j++){const a=j*2.4,r=rnd()*.294;oval(g,pick([0xd88746,0xca7231,0xf6be77]),r*sin(a),.241-r*.207,r*cos(a),.041,.052,.055,6)}
 }else if(o.type==='sleep'){
  for(const s of [-1,1]){
   block(g,0xbf8446,s*.696,.218,0,.049,.405,1.39);block(g,0xe1ad71,0,s===-1?.218:.091,s*.681,1.418,s===-1?.424:.192,.063)
  }
  oval(g,0xe98962,0,.088,0,.69,.105,.62,14)
  oval(g,cream,0,.136,0,.627,.076,.563)
  block(g,cream,0,.098,.72,.556,.123,.016)
 }else if(o.type==='treasure')loot(g,o.title).position.y=.191
 freeze(g);if(!['join','fish'].includes(o.type))shadow(g,0,0,1.6,1.6,.44)
 return g
}
export function neighborhood(scene,renderer){
 ground(scene);let n=0
 const posts=[]
 for(const b of boxes){
  if(b.kind==='block'){building(scene,b,n++);continue}
  const node=prop(scene,b)
  if(['tree','lamp','pole','basket'].includes(b.kind))posts.push({b,node})
 }
 const resources=points.map(o=>resource(scene,o))
 const catchOfDay=fish(scene);catchOfDay.position.set(7,1.137,-6.82)
 catchOfDay.scale.setScalar(1.58)
 const ball=group(scene);oval(ball,0xec6f23,0,0,0,.26,.26,.26,18)
 for(let j=0;j<3;j++){const h=hoop(ball,0x482e27,0,0,0,.26,.009);if(j===1)h.rotation.x=1.57;if(j===2)h.rotation.y=1.57}
 freeze(ball);const ballShadow=shadow(scene,9,4,.84,.84)
 // Small wandering wildlife. Butterflies drift around the flower beds and the
 // park; mice sneak around the bins and bolt when a cat gets close.
 function butterfly(g){
  const b=group(g)
  for(const s of [-1,1]){
   const fore=oval(b,0xe9b247,s*.066,.017,.012,.082,.009,.056,14);fore.rotation.z=s*.22;fore.rotation.y=-s*.12
   const hind=oval(b,0xc8782f,s*.052,.015,-.036,.061,.008,.042,12);hind.rotation.z=s*.27
   oval(b,0xf5dda2,s*.081,.024,.014,.023,.0045,.018,9).rotation.z=s*.22
   oval(b,0x7e431f,s*.038,.028,.005,.015,.004,.012,8).rotation.z=s*.2
  }
  oval(b,0x4b3528,0,.021,.004,.018,.018,.062,10)
  for(const s of [-1,1])rod(b,0x4b3528,[s*.006,.03,-.045],[s*.045,.073,-.085],.003,.0015,5)
  return freeze(b)
 }
 function mouseModel(g){
  const m=group(g)
  oval(m,0x6c635d,0,.085,.02,.115,.078,.078,12)
  oval(m,0x81766e,0,.096,-.074,.062,.052,.07,12)
  for(const s of [-1,1]){
   oval(m,0x9b8079,s*.044,.132,-.064,.029,.033,.01,9)
   oval(m,0x1f1b1b,s*.024,.106,-.127,.008,.009,.006,7)
  }
  oval(m,0x5e544f,0,.058,-.112,.024,.019,.026,9)
  tube(m,0xb79d8f,[[0,.078,.09],[.04,.062,.145],[.085,.041,.17],[.117,.048,.148]],.008,10,5)
  for(const s of [-1,1]){rod(m,0x4e4640,[s*.064,.052,-.03],[s*.078,.012,-.02],.012,.008,6);rod(m,0x4e4640,[s*.062,.052,.05],[s*.078,.012,.062],.012,.008,6)}
  return freeze(m)
 }
 const critterNodes=new Map(),critterRoot=group(scene)
 const critterModel=kind=>kind==='老鼠'?mouseModel(critterRoot):butterfly(critterRoot)
 const hemi=new T.HemisphereLight(0xfff4df,0xd4bda4,.55)
 scene.add(hemi)
 const sun=new T.DirectionalLight(0xffedcf,2.4);sun.position.set(17,29,13)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-38,right:38,bottom:-38,top:38,near:.2,far:88})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.02;sun.shadow.bias=-.00025
 scene.add(sun)
 const sky=new Sky();sky.scale.setScalar(150)
 sky.material.uniforms.turbidity.value=4.2;sky.material.uniforms.rayleigh.value=1.55
 sky.material.uniforms.mieCoefficient.value=.005;sky.material.uniforms.mieDirectionalG.value=.82
 scene.add(sky)
 const envSky=new Sky();envSky.scale.setScalar(10)
 for(const k of ['turbidity','rayleigh','mieCoefficient','mieDirectionalG'])envSky.material.uniforms[k].value=sky.material.uniforms[k].value
 const envScene=new T.Scene();envScene.add(envSky)
 const pmrem=renderer?new T.PMREMGenerator(renderer):null
 let envTarget=null,envHour=-99
 const sunDir=new T.Vector3(),warm=new T.Color(0xfff1da),cold=new T.Color(0x8fa7d9)
 const dayFog=new T.Color(0xc9d8e4),duskFog=new T.Color(0xdfb28c),nightFog=new T.Color(0x1d2636),rainFog=new T.Color(0x9aa9b6)
 scene.fog=new T.FogExp2(0xc9d8e4,.012)
 const rainGeo=new T.BufferGeometry(),coords=new Float32Array(1600*6)
 for(let i=0;i<coords.length;i+=6){
  coords[i]=rnd()*40-20;coords[i+1]=rnd()*17;coords[i+2]=rnd()*40-20
  coords[i+3]=coords[i]+.084;coords[i+4]=coords[i+1]-.43;coords[i+5]=coords[i+2]
 }
 rainGeo.setAttribute('position',new T.BufferAttribute(coords,3))
 const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xbde5fa,transparent:true,opacity:.54}))
 scene.add(rain)
 const lanterns=[]
 const lampGlow=new T.SpriteMaterial({map:texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'rgba(255,250,182,1)');g.addColorStop(.19,'rgba(255,203,100,.55)');g.addColorStop(.39,'rgba(255,170,92,.2)');g.addColorStop(1,'rgba(244,120,80,0)')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 }),transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 for(const o of boxes.filter(x=>x.kind==='lamp')){
  const light=new T.PointLight(0xffb664,0,7,1.25)
  light.position.set(o.x,3.5,o.z);lanterns.push(light);scene.add(light)
  const glow=new T.Sprite(lampGlow);glow.scale.setScalar(2.83);glow.position.set(o.x,4.21,o.z+.21);scene.add(glow)
 }
 function clearView(camera,targets){
  for(const {b,node} of posts){
   const margin=node.visible?0:.21
   node.visible=!targets.some(pos=>inFrontOfCat(b,camera,pos,margin))
  }
 }
 const api={resources,clearView,sun,exposure:.92,update(s,t){
  const w=weather(s?.t||0),brightness=clamp((sin((w.hour-6)/12*PI)+.26)*1.8,0,1),r=w.rain
  const cast=r?.26:brightness
  // Real solar path: the sun rises in the east, crosses high south and sets west.
  const day=(w.hour-6)/12*PI,el=Math.sin(day)*1.02,az=day
  sunDir.set(Math.cos(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*.32-.25).normalize()
  sky.material.uniforms.sunPosition.value.copy(sunDir)
  envSky.material.uniforms.sunPosition.value.copy(sunDir)
  sun.position.copy(sunDir).multiplyScalar(42)
  if(r)scene.fog.color.copy(rainFog)
  else scene.fog.color.copy(nightFog).lerp(duskFog,Math.min(1,brightness*2)).lerp(dayFog,Math.max(0,brightness*2-1))
  scene.fog.density=r?.022:.010+brightness*.005
  hemi.intensity=.16+.40*cast;hemi.color.copy(cold).lerp(warm,cast)
  sun.intensity=.04+2.5*cast*(r?.55:1)
  sun.color.set(0xffb46b).lerp(warm,brightness)
  lanterns.forEach(l=>l.intensity=(1-cast)*8.1)
  lampGlow.opacity=(1-cast)*.97
  for(let i=0;i<4;i++)surfaces.get('wall'+i).emissiveIntensity=(1-cast)*.93
  for(const m of wetMats){
   m.m.roughness=m.rough*(w.wet?(r?.45:.8):1)
   if(w.wet)m.m.color.copy(m.color).multiplyScalar(r?.78:.9);else m.m.color.copy(m.color)
  }
  if(pmrem&&Math.abs(w.hour-envHour)>.25){
   const rt=pmrem.fromScene(envScene,.04)
   if(envTarget)envTarget.dispose()
   envTarget=rt;scene.environment=rt.texture;envHour=w.hour
  }
  scene.environmentIntensity=.25+.5*cast
  api.exposure=r?.78:.55+.55*Math.pow(brightness,.65)
  rain.visible=r;rain.position.y=-(t*11.5%7)
  if(s){for(const pt of points)if(pt.puddle)resources[pt.id].visible=w.wet
   catchOfDay.visible=s.t>=s.taken;ball.position.set(s.ball.x,.27,s.ball.z);ball.rotation.set(s.ball.z/.26,0,-s.ball.x/.26);ballShadow.position.set(s.ball.x,.019,s.ball.z)
   s.toys.forEach((f,i)=>{const id=treasures[i]?.id;if(id!=null)resources[id].visible=f<s.t})
   const seen=new Set()
   for(const c of s.critters||[]){
    seen.add(c.id);let node=critterNodes.get(c.id);if(!node){node=critterModel(c.kind);critterNodes.set(c.id,node)}
    node.visible=true
    node.position.set(c.x,c.kind==='蝴蝶'?.52+.24*Math.sin(t*3.7+c.id*1.4):.045,c.z)
    node.rotation.y=c.kind==='蝴蝶'?.45*Math.sin(t*.6+c.id)+c.id*.7:Math.sin(t*.75+c.id*2)*.5
   }
   for(const [id,node] of critterNodes)if(!seen.has(id))node.visible=false
  }
 }}
 return api
}
