import * as T from 'three'
import {group,mesh,oval,tube,rod,freeze,PI,sin,cos,seeded} from './mesh.js'
import {coat,skull,faceFur} from './coat.js'

const eyeColors=[0x99ab55,0xc7af55,0x78b8d4,0xe4ae4a,0x8faf65]
const hairline=0x372327,ivory=0xfff4d8
function patch(nx,ny,fn){
 const p=[],uv=[],tri=[]
 for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
  const i=y*(nx+1)+x
  p.push(...fn(x/nx,y/ny));uv.push(x/nx,y/ny)
  if(y&&x)tri.push(i-nx-2,i-nx-1,i,i-nx-2,i,i-1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(tri);g.computeVertexNormals();return g
}
function eye(parent,skin,side){
 const root=group(parent,side*.092,.018,-.151)
 root.rotation.y=-side*.51
 const lens=patch(30,16,(u,v)=>{
  const x=u*2-1,y=v*2-1,f=Math.pow(Math.max(0,1-x*x),.68)
  return [x*.056,y*.041*f+side*x*.009,-.006-.018*f*(1-.6*y*y)+x*x*.012]
 })
 const lid={value:1},tilt={value:0},pupil={value:.48},look={value:new T.Vector2()}
 const m=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{lid,tilt,pupil,look,side:{value:side},iris:{value:new T.Color(eyeColors[skin])}},
  vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
  varying vec2 v;uniform vec3 iris;uniform float lid,tilt,pupil,side;uniform vec2 look;
  void main(){
   float lens=pow(max(0.,1.-v.x*v.x),.68);
   vec2 p=vec2(v.x, v.y*.734*lens+side*v.x*.16);
   p+=vec2(side*.105,-.025)-look;
   float r=length(p),az=atan(p.y,p.x);
   float h=.65+sin(az*96.+r*7.)*.2+sin(az*61.-r*3.)*.13+sin(az*137.)*.13;
   float grain=fract(sin(floor(az*72.)*123.7)*1654.);
   vec3 c=mix(iris*vec3(1.,1.,.6),iris*vec3(.46,.83,1.),smoothstep(.15,.72,r))*(1.1+.5*h+.43*grain);
   c*=1.-.82*smoothstep(.59,.872,r);
   c*=1.-.57*smoothstep(-.2,.51,p.y);
   float rad=length(vec2(p.x/pupil,p.y/.645));
   c+=vec3(.18,.135,.05)*exp(-abs(rad-1.055)*21.);
   c=mix(vec3(.004,.005,.006),c,smoothstep(.97,1.04,rad));
   c+=vec3(.052,.068,.089)*smoothstep(.018,.26,p.y)*(1.-smoothstep(.27,.75,p.y));
   c+=vec3(1.,.98,.92)*(1.-smoothstep(.096,.118,length(p-vec2(.155,.275))));
   c+=vec3(.81,.86,.92)*(1.-smoothstep(.035,.053,length(p-vec2(.31,.161))));
   c+=vec3(.39,.40,.29)*exp(-abs(r-.649)*79.)*smoothstep(.23,.47,-p.y);
   float rim=abs(v.y-.055+tilt*(.55-v.x*side))-.856*lid;
   c=mix(c,vec3(.013,.006,.005),max(smoothstep(-.028,.015,rim),smoothstep(.81,.96,abs(v.x))));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 })
 const eye=mesh(root,lens,m)
 eye.castShadow=false
 return (blink,fight,angry,x,y)=>{
  eye.scale.y=.065+blink*.935
  lid.value=1-fight*.29-angry*.19;tilt.value=fight*.27+angry*.16
  pupil.value=.427+fight*.126+angry*.074
  look.value.set(x,y)
 }
}
function ear(head,side,skin){
 const g=group(head,side*.115,.082,.013),e=group(g)
 const rand=seeded(541+side),tint=skin===1?(side===1?0x322a2b:0xd97f35):[0xda8440,0xf8eee2,0xf9eedc,0x312c30,0x6c625a][skin]
 function earPoint(u,v,back=false){
  const x=u*2-1,j=Math.sqrt(1-v*v)*(1-.78*v)
  const width=.092*j,k=1-x*x
  const dx=width*x+.077*v+.008*v*v
  const dy=.203*v+.016*x*j-.006*x*x*j
  const dz=(back?.021:-.045)+.029*v+dx*.29+(back?.017:.051)*k*j+.015*x*x*j
  return [dx*side,dy,dz]
 }
 const bowl=patch(22,22,earPoint)
 const c=[],base=new T.Color(tint),pink=new T.Color(0xe79889),inside=new T.Color(0x7a3d3c),light=new T.Color(0xfff0d1)
 for(let i=0;i<bowl.attributes.position.count;i++){
  const x=bowl.attributes.uv.getX(i)*2-1,v=bowl.attributes.uv.getY(i)
  const inner=inside.clone().lerp(pink,Math.min(1,.2+v*1.29+Math.abs(x)*.34))
  const edge=Math.abs(x)+.25*v+.03*rand()
  inner.lerp(base,T.MathUtils.smoothstep(edge,.74,.94)).lerp(base,T.MathUtils.smoothstep(v,.83,.99))
  inner.lerp(light,.18*Math.exp(-Math.abs(edge-.73)*18))
  c.push(inner.r,inner.g,inner.b)
 }
 bowl.setAttribute('color',new T.Float32BufferAttribute(c,3))
 const material=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.82})
 mesh(e,bowl,material)
 const out=patch(32,20,(u,v)=>{
  const a=u*PI*2,h=(1-cos(a))/2
  const f=earPoint((1+sin(a))/2,v)
  f[2]+=(.004+.035*h)*Math.sqrt(1-v)+.017*h;return f
 })
 mesh(e,out,new T.MeshStandardMaterial({color:tint,side:T.DoubleSide,roughness:.84}))
 const edge=[]
 for(let j=0;j<=40;j++)edge.push(earPoint(j>20?1:0,Math.min(.998,1-Math.abs(j-20)/20)))
 tube(e,tint,edge,.008,42,6)
 for(let j=0;j<39;j++){
  const x=rand()>.49?.897:.095,v=rand()*.71
  const a=earPoint(x,v)
  a[2]-=.004
  const b=[a[0]+side*(.5-x)*(.033+.083*rand()),a[1]+.012+.036*rand(),a[2]-.003-rand()*.014]
  rod(e,j%3===0?tint:0xf9dab3,a,b,.0007+rand()*.00096,.00004,4)
 }
 freeze(e)
 return g
}
function nose(g){
 const n=group(g,0,-.049,-.239)
 const red=0xb86663
 oval(n,red,0,-.004,.001,.031,.018,.013,22)
 for(const s of [-1,1]){
  oval(n,0xd88478,s*.021,.004,-.002,.017,.012,.012,16)
  oval(n,0x49212b,s*.022,-.002,-.013,.0081,.0046,.003,12).rotation.z=s*.52
  tube(n,0xed9988,[[s*.033,-.008,-.01],[s*.032,.002,-.014],[s*.021,.006,-.013],[s*.008,.001,-.012]],.002,8)
 }
 tube(n,0x8d4340,[[0,-.002,-.013],[0,-.018,-.008],[0,-.034,-.001]],.0015)
}
export function face(parent,skin,paint=null){
 const head=group(parent,0,.817,-.602),parts=group(head)
 mesh(head,skull,coat(skin,1,false,paint))
 const fur=mesh(head,faceFur,coat(skin,1,true));fur.castShadow=false
 const eyes=[eye(head,skin,-1),eye(head,skin,1)],ears=[]
 nose(parts)
 const jaw=group(head,0,-.075,-.108)
 const lips=group(jaw)
 const gap=oval(jaw,0x42202a,0,-.04,-.062,.068,.019,.059,22)
 oval(lips,ivory,0,-.054,-.054,.069,.032,.065,20)
 const tongue=oval(jaw,0xe58082,0,-.027,-.074,.046,.012,.047,20)
 const throat=oval(head,0x3d1e24,0,-.123,-.156,.073,.047,.044,20)
 const fangs=group(head)
 for(const s of [-1,1]){
  ears.push(ear(head,s,skin))
  tube(parts,hairline,[[0,-.085,-.223],[s*.012,-.105,-.226],[s*.034,-.121,-.218],[s*.062,-.127,-.202],[s*.082,-.118,-.191]],.0022,18,6)
  for(let k=0;k<3;k++)for(let j=0;j<4;j++){
   const x=.033+k*.015+j*.004,y=-.067-j*.012
   const z=-.17-.071*Math.sqrt(Math.max(.04,1-((x-.047)/.07)**2-((y+.083)/.052)**2))
   oval(parts,0x85563f,x*s,y,z,.00286,.00215,.0021,6)
  }
  for(let j=0;j<8;j++){
   const y=-.072-(j%4)*.009
   tube(parts,j%3?0xfff6db:0xb09781,[[.069*s,y,-.229],[.134*s,y+.008,-.249],[.216*s,y+.019-.006*j,-.251],[s*(.306+(j%3)*.017),y+.046-.018*j,-.208+j*.012]],.00085,11,4)
  }
  for(let j=0;j<3;j++)tube(parts,ivory,[[.108*s,.095,-.13],[.136*s,.132,-.157],[s*(.188+j*.029),.203-.023*j,-.14]],.00072,7,4)
  rod(fangs,ivory,[s*.051,-.118,-.207],[s*.049,-.158,-.199],.009,.001,10)
  rod(lips,ivory,[s*.052,-.043,-.085],[s*.053,-.016,-.084],.006,.001,8)
 }
 freeze(parts);freeze(lips);freeze(fangs)
 return {head,fur,animate(t,sleep,fight,hiss,cry,hurt,chew){
  const f=(t*.307%1+1)%1
  const blink=1-Math.max(sleep,hurt*.93,Math.max(0,1-Math.abs(f-.81)*32))
  const open=Math.min(1,hiss*.84+cry*(.71+.22*sin(t*15))+chew*Math.abs(sin(t*9))*.49)
  jaw.rotation.x=.14-1.02*open;tongue.visible=open>.18;gap.visible=open>.1
  fangs.visible=open>.29;throat.visible=open>.04;throat.scale.y=.047*open
  throat.position.y=-.123-.033*open
  for(let j=0;j<2;j++){
   const sign=j?1:-1,e=ears[j],flat=Math.min(1,fight*.72+hiss*.63+hurt*.4)
   e.rotation.z=-sign*(.04+.085*sleep+.87*flat+Math.max(0,sin(t*2.6+sign)-.9)*1.46)
   e.rotation.x=-.045+.73*flat+.08*cos(t*2+sign)
   e.rotation.y=-sign*(.11+flat*1.1)
   eyes[j](blink,fight,hiss,.067*sin(t*.91)*(1-fight),-.027*sleep+.035*fight)
  }
 }}
}


// Dahuang shares the leg and spine rig, with a longer muzzle, pendulous ears
// and a curled tail. The collar stays at the base of the neck as the jaw moves.
export function canineFace(parent){
 const head=group(parent),face=group(head),ears=[],jaw=group(head,0,-.071,-.094)
 const brown=0x87411d,ginger=0xcd7432
 const cranium=mesh(head,skull,coat(5,1))
 cranium.scale.set(1.14,1.09,1.09)
 const fur=mesh(head,faceFur,coat(5,1,true))
 fur.scale.copy(cranium.scale);fur.castShadow=false
 oval(face,0xedd3a3,0,-.048,-.223,.139,.098,.166,25)
 oval(face,0x40261e,0,-.112,-.239,.117,.049,.135,22)
 for(const s of [-1,1]){
  oval(face,0xecd4a4,.042*s,-.066,-.302,.076,.059,.096,19)
  oval(face,0x412317,.111*s,.021,-.161,.045,.044,.021,19).rotation.y=-s*.43
  oval(face,0x25181c,.109*s,.024,-.17,.033,.039,.023,18)
  oval(face,0xfff7ce,.109*s-.01,.04,-.191,.008,.009,.005)
  oval(face,ivory,s*.124,.078,-.138,.029,.012,.015).rotation.z=.31*s
  for(let i=0;i<4;i++)oval(face,0x6d4837,s*(.059+i*.011),-.065-.009*(i%2),-.393+.01*i,.0027,.0027,.003,7)
  const e=group(head,.149*s,.133,0)
  const geo=patch(18,18,(u,v)=>{
   const phi=2*PI*u,k=.3+.75*sin(PI*Math.pow(v,.87))-.24*v
   return [s*(.124*Math.sin(v*2)+.044*cos(phi)*k),-.26*v+.034*sin(v*6),.118*sin(phi)*k-.073*v]
  })
  mesh(e,geo,new T.MeshStandardMaterial({color:brown,side:T.DoubleSide,roughness:.84}));ears.push(e)
 }
 oval(face,0x291f20,0,-.032,-.391,.066,.042,.034,20)
 oval(face,0x514038,0,-.01,-.41,.04,.011,.009,14)
 oval(jaw,0xe7ce9d,0,-.098,-.152,.09,.043,.106,20)
 oval(jaw,0x442121,0,-.072,-.16,.089,.031,.11,20)
 oval(jaw,0xea8289,0,-.066,-.215,.056,.022,.104,20)
 const neck=group(face,0,-.119,.136);neck.rotation.x=.8
 const band= new T.TorusGeometry(.17,.029,9,36)
 mesh(neck,band,0xac2924);oval(neck,0xfab236,0,-.194,-.031,.042,.058,.018)
 freeze(face);freeze(jaw)
 return {head,fur,animate(t){
  jaw.rotation.x=-.19+.081*cos(t*13)
  for(let i=0;i<2;i++)ears[i].rotation.x=.24+.37*sin(t*11+i)
 }}
}

