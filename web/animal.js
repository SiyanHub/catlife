import * as T from 'three'
import {block,oval,cyl,group,mesh,hoop,tube,rod,freeze,PI,sin,cos,shadow} from './mesh.js'
import {cat} from './feline.js'

const cream=0xfff4df, ink=0x3e2b25
function form(g,c,profile,x=0,y=0,z=0,n=20){
 const pts=[],idx=[]
 for(const [i,[h,w,d,o=0]] of profile.entries())for(let j=0;j<n;j++){
  const a=j*PI*2/n,k=i*n+j,b=i*n+(j+1)%n
  pts.push(w*cos(a),h,d*sin(a)+o)
  if(i)idx.push(k-n,k,b-n,k,b,b-n)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals()
 return mesh(g,geo,c,x,y,z)
}
export function neighbor(parent,type){
 const g=group(parent),body=group(g),head=group(g,0,1.477,0),arms=[],legs=[]
 const aunty=type===0,walker=type===1,chef=type===2
 const skin=[0xedb188,0xd99668,0xdda06f][type],cloth=[0xb84236,0x368784,0xfff1da][type]
 const pants=[0x56334a,0x343c51,0x424456][type],hair=[0x563b37,0x393135,0x3b2926][type]
 shadow(g,0,0,1.08,.83,.54)
 form(body,cloth,[[.704,0,0],[.71,.21,.146],[.753,.215,.151],[.92,.197,.14],[1.05,.188,.154],[1.214,.239,.159],[1.283,.227,.142],[1.326,.164,.123],[1.365,.094,.10],[1.36,0,0]])
 cyl(body,skin,0,1.376,0,.076,.179,.088)
 form(head,skin,[[-.079,.03,.04,-.077],[-.052,.106,.118,-.058],[.015,.153,.149,-.031],[.094,.179,.178,-.012],[.184,.168,.168],[.232,.104,.133],[.26,0,0]])
 oval(head,hair,0,.2,.024,.19,.143,.178)
 oval(head,hair,0,.108,.095,.169,.156,.114)
 oval(head,skin,0,.047,-.192,.028,.035,.023)
 tube(head,0x99483a,[[-.034,.009,-.181],[.003,.003,-.186],[.039,.011,-.181]],.0037,12,5)
 if(aunty){
  oval(head,hair,0,.341,.115,.105,.106,.11)
  hoop(head,0xa73338,0,.292,.11,.089,.013).rotation.x=PI/2
  form(body,pants,[[.54,.244,.178],[.648,.239,.177],[.79,.223,.147]])
  for(let j=0;j<5;j++)oval(body,cream,0,1.231-j*.098,-.155,.011,.011,.009)
  tube(body,0xffc36c,[[-.106,1.346,-.061],[-.067,1.24,-.146],[0,1.18,-.163],[.067,1.24,-.146],[.106,1.346,-.061]],.005)
 }else if(chef){
  cyl(head,0xe8b366,0,.312,0,.321,.035);cyl(head,0xffdd98,0,.405,0,.128,.159,.199)
  cyl(head,0xb35534,0,.356,0,.179,.048,.201)
  form(body,0x386980,[[.533,.226,.15,-.02],[.773,.22,.16,-.016],[.951,.202,.162,-.007]])
  block(body,0x386980,0,1.058,-.16,.293,.334,.048)
  block(body,0x274f5d,0,.828,-.185,.237,.114,.015)
  for(let s of [-1,1])rod(body,0x386980,[s*.121,1.198,-.161],[s*.094,1.341,-.089],.022,.021)
 }else{
  for(let i=0;i<5;i++)oval(head,hair,-.12+.055*i,.203+.009*i,-.099,.064,.073,.091)
  tube(body,0x1c5f5f,[[-.133,1.337,-.037],[0,1.276,-.132],[.133,1.337,-.037]],.013)
  block(body,0xdacea2,-.107,1.144,-.152,.08,.059,.01)
 }
 for(const s of [-1,1]){
  oval(head,ink,s*.078,.083,-.177,.015,.021,.009)
  oval(head,skin,s*.17,.078,0,.035,.064,.034)
  rod(head,hair,[s*.045,.132,-.173],[s*.103,.141,-.15],.009,.007)
  if(walker){
   hoop(head,ink,s*.073,.087,-.187,.058,.006).scale.y=.79
   rod(head,ink,[s*.13,.082,-.182],[s*.171,.114,.008],.0058)
  }
  if(aunty)oval(head,0xf4c04a,s*.183,.019,-.018,.014,.025,.012)
  const a=group(g,s*.215,1.237,0),elbow=group(a,.058*s,-.265,0)
  oval(a,cloth,.019*s,0,0,.079,.073,.093)
  rod(a,cloth,[0,.017,0],[s*.059,-.231,0],.082,.074)
  rod(a,skin,[.05*s,-.204,0],[s*.058,-.265,0],.057,.052)
  rod(elbow,skin,[0,.025,0],[-.009*s,-.247,-.018],.057,.04)
  oval(elbow,skin,-.013*s,-.273,-.023,.047,.073,.055)
  oval(elbow,skin,-.037*s,-.264,-.056,.021,.038,.03)
  const thigh=group(g,s*.098,.751,0),shin=group(thigh,0,-.335,0)
  rod(thigh,pants,[0,.024,0],[.007*s,-.342,0],.108,.087)
  oval(thigh,pants,0,-.325,0,.087,.081,.089)
  rod(shin,pants,[0,.01,0],[0,-.299,0],.086,.069)
  oval(shin,0x3c3435,0,-.335,-.048,.086,.073,.153)
  oval(shin,cream,0,-.384,-.066,.087,.029,.161)
  arms.push({a,elbow});legs.push({thigh,shin})
 }
 if(walker)rod(head,ink,[-.02,.089,-.187],[.02,.089,-.187],.008)
 // Keep the secondary joints live after batching the static clothing.
 for(const {a,elbow} of arms){a.remove(elbow);freeze(a);freeze(elbow);a.add(elbow)}
 for(const {thigh,shin} of legs){thigh.remove(shin);freeze(thigh);freeze(shin);thigh.add(shin)}
 freeze(head);freeze(body)
 return {root:g,update(t,m){
  const pace=5.5*t
  for(let i=0;i<2;i++){
   const h=pace+PI*i,w=m?sin(h)*.42:.021*sin(t*3)
   const {a,elbow}=arms[i],{thigh,shin}=legs[i]
   a.rotation.x=w+(aunty?.08*cos(2*t):0)
   elbow.rotation.x=chef?.91+.19*sin(t*4):aunty&&i===1?.53+.32*sin(t*1.6):.26
   thigh.rotation.x=-w;shin.rotation.x=m?-.47*Math.max(0,cos(h)):-.026
  }
  body.position.y=m?.023*Math.abs(cos(pace)):.005*sin(t*3)
  head.position.y=body.position.y+1.477;head.rotation.x=-.13+.051*cos(t*2.3);head.rotation.y=.19*cos(t*.9)
 }}
}
export function dog(parent){
 const model=cat(parent,5),root=model.root
 root.scale.set(1.42,1.33,1.33)
 const prev=new T.Vector3()
 return {root,update(t,m,dt){
  const distance=root.position.distanceTo(prev)
  prev.copy(root.position)
  model.detail(false)
  model.update({id:-3,ground:true,running:Math.min(1,distance/Math.max(.001,4.15*dt))},t,dt)
 }}
}
