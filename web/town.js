// Positions use metres. North is negative Z. Both peers and server use this collision map.
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const to=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
export const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export const facing=(a,b,arc=.5)=>Math.abs(delta(a.yaw,to(a,b)))<arc
export const names=['橘子','三花','奶盖','芝麻','银鱼']
export const court={x:10,z:9}
export const stall={x:7,z:-7.6}
export const door={x:-2,z:-12.1}
// One source of truth for the big ground rectangles. The renderer and the
// in-game map both read these so the map cannot drift from the street.
export const areas={
 paving:{x:6,z:1,w:58,d:52,color:'#c5c49d'},
 road:{x:-.24,z:-9.27,w:35.7,d:3.9,color:'#8d8b83'},
 lawn:{x:26,z:8.25,w:9.35,d:17.25,color:'#688c56'},
 court:{x:10,z:9,w:12.4,d:14.5,color:'#6e9ea1'}
}
export const bounds={minX:-17.82,maxX:30.5,minZ:-14.72,maxZ:17.18}
export const partySpots=[
 {id:'market',x:7,z:-6.6,r:4.2,title:'老吴鲜鱼铺'},
 {id:'court',x:10,z:9,r:5.4,title:'榕下篮球场'},
 {id:'park',x:26,z:7.5,r:6.3,title:'东边小公园'}
]
export const boxes=[]
// w and d are always the world-space axis extents. rot is visual orientation
// only and must stay a multiple of 90 degrees so the frame stays axis-aligned.
const solid=(kind,x,z,w,d,h,rot=0)=>{
 if(Math.abs(Math.sin(rot*2))>1e-6)throw new Error('solid '+kind+' needs a 90 degree rotation')
 boxes.push({kind,x,z,w,d,h,rot})
}
for(const x of [-14,-4,6,16])solid('block',x,-18,9.98,6,15)
for(const x of [-14,-4,6,16])solid('block',x,20,9.98,5,13,Math.PI)
for(const side of [-1,1]) for(const z of [-10,0,10])if(side<0||z!==0)solid('block',side*21,z,5.8,9.96,14,-side*Math.PI/2)
// The old east wall opens in the middle into a small neighbourhood park.
solid('block',28.5,-18,10.7,5.8,15)
solid('block',27,20,10.7,5,13,Math.PI)
for(const z of [-11,-1,9])solid('block',33.6,z,5.8,9.7,14,-Math.PI/2)
for(const [x,z] of [[-5,-2],[-15,12],[15,-11],[-13,-11],[2,-12],[-14,4],[16,1],[-2,15]]) {
 solid('bed',x,z,x===-5?4:2.3,x===-5?4:2.3,.39)
 solid('tree',x,z,.72,.72,8)
}
solid('stall',stall.x,stall.z,4.5,1.8,.99)
solid('fruit',12,-7.6,3.8,1.8,.94)
solid('van',-10,-7.8,2.5,5.4,1.92)
solid('wall',-9,1.45,.5,7.25,1.15)
solid('wall',-10.7,5,3.88,.48,1.15)
solid('box',-8.3,1.5,1.0,1.05,.59)
solid('box',-9.77,3.5,1,1, .69)
solid('box',4.39,-7.5,.88,.94,.59)
solid('box',3.42,-7.61,.98,.96,1.1)
solid('box',14.45,-7.47,.76,.83,.74)
solid('bin',-14.05,-4.58,.98,.94,1.25)
solid('bin',-15.16,-4.58,.98,.94,1.25)
solid('bench',-4.9,.8,2.8,.77,.57)
solid('bench',-5,-4.7,2.8,.77,.57,Math.PI)
solid('bench',1.1,10,.77,3,.57,-Math.PI/2)
solid('bench',13.0,16,2.6,.77,.57,Math.PI)
for(let s of [-1,1])solid('basket',10,9+s*6.53,.29,.29,4,s>0?Math.PI:0)
for(const [x,z] of [[-1,-9],[3,2.5],[2,15],[-13,-6.3],[-4,9],[15,-4]])solid('lamp',x,z,.18,.18,5)
for(const x of [-13.05,-7.85])for(const z of [8,11.8])solid('pole',x,z,.13,.13,3.1)
solid('bike',-7,7.5,1.85,.74,.92)
solid('bike',-16,-9.45,1.85,.74,.92)
solid('bike',.6,-13.83,1.85,.74,.92)
solid('ac',-17.5,-1.9,1.13,2.2,1.48)
solid('box',-16.42,-1.8,.98,1,.7)
solid('ac',17.5,-5,1.12,2.2,1.4)
solid('box',16.45,-5.28,.98,1,.7)
// East lane and pocket park.
for(const [x,z] of [[25.2,-11.2],[27.6,-5.2],[28.9,6.4],[29.4,14.9],[24.1,15.6]])solid('tree',x,z,.72,.72,8)
solid('bed',27.8,-8.4,2.1,2.4,.39)
solid('bed',24.7,9.1,2.7,2.7,.39)
solid('bench',27,15.3,2.6,.77,.57,Math.PI)
solid('lamp',23.2,-4.65,.18,.18,5)
solid('lamp',23.4,4.72,.18,.18,5)
solid('bin',29.88,-1.9,.86,.86,1.14)
for(const [x,z] of [[24.75,9.95],[27.25,9.95],[24.75,12.45],[27.25,12.45]])solid('pole',x,z,.16,.16,3.1)
solid('bike',29.15,-4.4,1.85,.74,.92)
export const points=[
 ['food',-1.36,.55,'树下的饭盆'],['water',-2,1.42,'青瓷碗'],['sleep',-10.4,9.6,'车棚纸箱',true],
 ['food',-10,7.05,'车棚饭盆'],['water',12,-5.8,'摊边水碗'],['water',15.4,12.5,'球场水碗'],
 ['sleep',-6.95,-6.7,'晒太阳的箱子'],['sleep',-5.3,-13.94,'楼道的窝',true],['sleep',8.7,.1,'球场纸箱'],
 ['food',-3.6,-12.93,'阿姨的猫饭'],['food',12.5,12.03,'球场猫饭'],
 ['fish',7,-6.28,'鱼摊'],['join',10,9,'球场乱斗'],
 ['treasure',-12.7,-2.32,'毛线球'],['treasure',-1,12,'汽水瓶盖'],
 ['sleep',14.62,16.6,'门廊的窝',true],['water',-15.6,6.8,'巷口水碗'],
 ['water',-8.3,12.8,'雨后积水',false,true],['water',8.72,-12.36,'雨后积水',false,true],['water',-6.6,2.85,'雨后积水',false,true],
 ['food',24.2,-6.4,'东巷饭盆'],['water',24.5,6.15,'公园水碗'],['food',28.35,13.15,'公园猫饭'],
 ['sleep',26,11.15,'凉亭里的猫窝',true],['water',27.4,8.85,'公园积水',false,true],['water',28.65,-11.7,'东巷水洼',false,true]
].map(([type,x,z,title,dry=false,puddle=false],id)=>({id,type,x,z,title,dry,puddle}))
export const homes=points.filter(o=>o.type==='sleep')
export const treasures=points.filter(o=>o.type==='treasure')
export const nearBox=(x,z,b,p=.235)=>Math.abs(x-b.x)<b.w/2+p && Math.abs(z-b.z)<b.d/2+p
// Slender scenery should not force a sudden camera zoom. Test the corridor
// from the lens to each cat with extra space for their head and raised paw.
export function inFrontOfCat(post,camera,cat,extra=0){
 const x=cat.x-camera.x,z=cat.z-camera.z,u=post.x-camera.x,v=post.z-camera.z
 const t=(x*u+z*v)/Math.max(.001,x*x+z*z)
 if(t<0||t>1.015||camera.y*(1-t)+(cat.y+.52)*t>post.h+.24)return false
 const radius=Math.max(post.w,post.d)*.5+.18+.58*t+extra
 return (u-x*t)**2+(v-z*t)**2<radius*radius
}
export function clear(a,b) {
 for(const o of boxes){
  if(o.h<=Math.min(a.y||0,b.y||0)+.4)continue
  for(let i=1;i<=6;i++)if(nearBox(a.x+(b.x-a.x)*i/7,a.z+(b.z-a.z)*i/7,o,0))return false
 }return true
}
export function move(p,dx,dz,dt) {
 const ok=(x,z)=>x>bounds.minX&&x<bounds.maxX&&z>bounds.minZ&&z<bounds.maxZ&&!boxes.some(b=>b.h>p.y+.07&&nearBox(x,z,b))
 if(ok(p.x+dx,p.z))p.x+=dx
 if(ok(p.x,p.z+dz))p.z+=dz
 let floor=0
 for(const b of boxes) if(b.h<=p.y+.071&&nearBox(p.x,p.z,b))floor=Math.max(floor,b.h)
 p.vy-=18*dt;p.y+=p.vy*dt
 p.ground=p.y<=floor
 if(p.ground){p.y=floor;p.vy=0}
}
export function drive(p,i,dt){
 const m=Math.min(1,Math.hypot(i.x,i.z))
 const speed=(p.thirst<20?3.45:5.1)*(p.carry?.92:1)
 p.running=m
 if(m>.03) p.yaw=Math.atan2(i.x,-i.z)
 move(p,speed*i.x*dt,speed*i.z*dt,dt)
}
export function weather(t){
 const day=1+Math.floor(t/720),dt=t%720-[315,234,393][(day-1)%3]
 return {hour:(8+t/30)%24,rain:dt>=0&&dt<107,wet:dt>=0&&dt<198,day}
}
export const range=o=>o.type==='join'?3:o.type==='fish'?1.78:1.35
export function closest(p,t=0){
 let best,score=1e4
 for(const o of points){if(o.puddle&&!weather(t).wet)continue
 let d=dist(p,o)
 if(d<range(o)&&d<score){best=o;score=d}}
 return p.y<.36?best:null
}
export function citizens(t){
 return [{x:-2.22+Math.sin(t*.05)*1.15,z:-11.82+Math.cos(t*.065)*.62,yaw:Math.PI+Math.sin(t*.05)*.4},
 {x:4.6+Math.sin(t*.128)*4,z:-2.25,yaw:Math.cos(t*.128)>0?1.57:-1.57},
 {x:7,z:-8.95,yaw:Math.PI}]
}
export function dogAt(t){
 const walk=(1-Math.cos(t*.25))*.5
 const east=Math.floor(t/720)%2
 return {x:east?13.6:-12.75,z:(east?-5.1:-8)+walk*11,yaw:Math.sin(t*.25)>0?Math.PI:0}
}
