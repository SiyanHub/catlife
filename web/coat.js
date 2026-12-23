import * as T from 'three'
import {seeded} from './mesh.js'

// The field lives in bind space. The stripes and fine guard hairs follow the skin.
const file=await fetch('./feline.bin').then(r=>r.arrayBuffer())
let cursor=0
function take(kind,n){
 const len=n*kind.BYTES_PER_ELEMENT,out=new kind(file.slice(cursor,cursor+len));cursor+=len;return out
}
function read(weighted){
 const g=new T.BufferGeometry(),[v,i]=take(Uint32Array,2)
 g.setAttribute('position',new T.BufferAttribute(take(Float32Array,v*3),3))
 g.setIndex(new T.BufferAttribute(take(Uint16Array,i),1))
 if(weighted){
  g.setAttribute('skinIndex',new T.BufferAttribute(take(Uint8Array,v*4),4))
  const a=Float32Array.from(take(Uint8Array,v*4))
  for(let j=0;j<a.length;j+=4){
   const sum=a[j]+a[j+1]+a[j+2]+a[j+3]
   for(let b=0;b<4;b++)a[j+b]/=sum
  }
  g.setAttribute('skinWeight',new T.BufferAttribute(a,4))
 }
 g.computeVertexNormals()
 return g
}
export const trunk=read(true),skull=read(false)
const rng=seeded(902)
const fuzz=new T.DataTexture(Uint8Array.from({length:256*256*4},()=>Math.floor(256*rng())),256,256,T.RGBAFormat)
fuzz.magFilter=T.LinearFilter;fuzz.minFilter=T.LinearMipMapLinearFilter
fuzz.wrapS=fuzz.wrapT=T.RepeatWrapping
fuzz.generateMipmaps=true;fuzz.needsUpdate=true
const blank=new T.DataTexture(new Uint8Array([0,0,0,0]),1,1,T.RGBAFormat)
blank.needsUpdate=true
export {blank as blankPaint}
const functions=/*glsl*/'\
varying vec3 vRest; varying float vGuard; uniform sampler2D uStrands; uniform sampler2D uPaint; uniform float uCat; uniform float uPart; uniform float uHot; uniform float uCustom;\
vec2 paintCoord(vec3 p){\
 if(uPart>1.5)return vec2((p.x+.075)/.15,p.z/1.085);\
 if(uPart>.5)return vec2((p.x+.214)/.428,(p.y+.175)/.365);\
 return vec2((.702-p.z)/1.278,(p.y-.008)/.919);\
}'
const textile=/*glsl*/`
vec3 fur(vec3 p){
 float x=abs(p.x),y=p.y,z=p.z;
 bool face=uPart>0.5 && uPart<1.5;
 bool tail=uPart>1.5 && uPart<2.5;
 bool ear=uPart>2.5;
 bool orange=uCat<.5;
 bool tortie=uCat>.5 && uCat<1.5;
 bool snow=uCat>1.5 && uCat<2.5;
 bool tux=uCat>2.5 && uCat<3.5;
 vec3 wool=vec3(.941,.902,.824);
 vec3 ginger=vec3(.839,.537,.285);
 vec3 coal=vec3(.159,.143,.156);
 vec2 coord=vec2(p.x*.89+p.y*.61-p.z*.13,p.z+p.x*.135);
 if(face||ear)coord=vec2(p.x-p.z*.15,p.y+p.z*.47);
 if(tail)coord=vec2(p.x+.73*p.y,p.z);
 vec4 coarse=texture2D(uStrands,coord*.11);
 vec4 med=texture2D(uStrands,coord*.357);
 vec4 fine=texture2D(uStrands,coord*.96);
 float w=(coarse.r-.5)+.44*(med.g-.5)+.21*(fine.a-.5);
 vec2 comb=coord;
 if(face)comb=vec2(p.x*(1.0-.94*y)+.05*p.z,y+.18*p.z-1.9*x*x);
 else if(!tail&&!ear){
   comb.x+=.033*sin(7.0*z+3.0*y)+.012*sin(13.0*z-3.0*x);
   comb=mix(vec2(z+x*.52,y),comb,smoothstep(.31,.54,y));
 }
 vec4 grains=texture2D(uStrands,vec2(3.57,.62)*comb+med.rg*.003);
 float grain=(grains.x-.5)*.19+(grains.y-.5)*.14+(fine.y-.5)*.14+(med.y-.5)*.065;
 vec3 base=orange?ginger:vec3(.535,.528,.523);
 vec3 dark=orange?vec3(.486,.243,.118):vec3(.125,.094,.081);
 float white=0.,stripe=0.;
 float n=.059*w+.066*grain;
 if(tail){
   float f=cos(40.*z+sin(z*18.)*.51+n*22.);
   stripe=max(smoothstep(-.07,.4,f),smoothstep(.91,1.,z));
   white=1.-smoothstep(-.019,.002,1.014-z+n);
 }else if(face||ear){
   float m=x+.029*cos(y*27.+.32)-.146*y;
   float forehead=cos(m*133.+n*34.);
   float bars=cos(y*153.+p.z*16.-x*23.+n*24.);
   stripe=max(smoothstep(.18,.77,forehead)*smoothstep(.056,.102,y),
      smoothstep(.1,.75,bars)*smoothstep(.107,.17,x)*smoothstep(-.108,-.06,y)*(1.-smoothstep(.05,.083,y)));
   float brow=length(vec2(x-.090,(y-.021)*1.45));
   float eyes=(1.-smoothstep(.061,.081,brow))*(1.-smoothstep(-.135,-.104,z));
   base=mix(base,wool,eyes*.80);
   stripe=max(stripe,(1.-smoothstep(.002,.01,abs(y-.048-(x-.135)*.48)))*smoothstep(.128,.15,x)*(1.-smoothstep(-.043,-.002,z)));
   float cheek=max(-y-.069+.023*cos(12.*x),min(-z-.158,.026-.42*y-x));
   white=smoothstep(-.008,.01,cheek+n*.45);
   white=max(white,(1.-smoothstep(-.185,-.16,z))*(1.-smoothstep(-.071,-.036,y)));
   if(ear){white=0.;stripe*=.45;}
 }else{
   float wave=cos(38.*z+4.*y+.8*sin(y*24.+z*12.)+1.*sin(13.*z)+n*28.+.67*cos(24.*y-21.*z));
   float reach=.495+.065*cos(15.*z+1.)+.04*sin(31.*z)+n;
   stripe=smoothstep(.16,.66,wave)*smoothstep(reach,reach+.09,y);
   stripe=max(stripe,smoothstep(.699,.763,y)*(1.-smoothstep(.012,.069,x+n*.9)));
   float leg=sin(68.*y+4.2*cos(z*8.)+n*23.);
   stripe=max(stripe,smoothstep(.31,.74,leg)*(1.-smoothstep(.33,.54,y))*.8);
   white=smoothstep(-.016,.008,max(max(.109+.029*cos(z*15.)-y,-z-.423-.043*cos(y*22.)-.71*x),.355-y-abs(z)*.4-abs(x)*.26)+n);
   
   if(y>.56&&z<-.4)white*=1.-smoothstep(.59,.756,y);
 }
 vec3 c=mix(base,dark,stripe*.91);
 if(tortie){
  float islands=sin(14.*p.x+12.*z+y*4.)+.57*cos(16.*z-17.*y)+.49*cos(p.x*18.+13.*y)+w*.63;
  float border=sin(z*8.+y*11.+p.x*7.)+.6*cos(y*16.-z*13.+p.x*12.);
  c=mix(coal,ginger*(1.-stripe*.23),smoothstep(-.085,.12,border+w*.36));
  if(face||ear){
   c=mix(ginger,coal,smoothstep(-.026,.022,p.x+.035*y+w*.055));
   white=max(white,smoothstep(-.012,.008,max(.024-x-.4*y,-y-.04+sin(p.x*13.)*.055)+n*.7));
   if(ear)white=0.;
  }else if(tail){white=smoothstep(.873,.91,z+n);c=mix(coal,ginger,smoothstep(.47,.53,z+n));}
  else white=max(white,1.-smoothstep(.28,.34,islands+.96*(y-.36)));
 }else if(tux){
  c=coal*(1.-.19*stripe);
  if(face)white=max(white,1.-smoothstep(.013,.018,x+.44*y+n*.47));
 }else if(snow){c=wool*vec3(.978,.99,1.046);white*=.53;}
 if(uCat>4.5){
   c=mix(vec3(.941,.657,.308),vec3(.662,.354,.166),smoothstep(.25,.76,y+n));
   if(face){c=vec3(.832,.512,.235);white=1.-smoothstep(-.088,-.068,y+n*.6);}
   else if(tail){c=vec3(.773,.439,.182);white=smoothstep(.59,.69,z+n);}
   else white=smoothstep(-.024,.019,max(.153-y,-z-.425-abs(x)*.56)+n);
 }
 c=mix(c,wool,white);
 if(uCustom>.5){
  vec2 pu=clamp(paintCoord(p),.002,.998);
  vec4 hand=texture2D(uPaint,pu);
  c=mix(c,hand.rgb,hand.a*.96);
 }
 if(face){
   float nose=length(vec2(p.x*1.35,p.y+.058));
   c=mix(c,vec3(.687,.398,.327),(1.-smoothstep(.041,.07,nose))*(1.-smoothstep(-.217,-.173,z))*.36);
   c*=.83+.17*smoothstep(-.135,.038,y);
 }else if(!tail&&!ear)c*=.78+.22*smoothstep(.115,.63,y);
 c*=1.+grain+.079*w+vGuard;
 return pow(clamp(c,0.,1.),vec3(2.19));
}
`
const materials=new Map()
export function coat(skin,part,hair=false,paint=null){
 const custom=!hair&&paint?paint:blank
 const key=skin+':'+part+':'+hair+':'+custom.uuid
 if(materials.has(key))return materials.get(key)
 const m=new T.MeshStandardMaterial({side:hair?T.DoubleSide:T.FrontSide,roughness:.86,metalness:0})
 m.customProgramCacheKey=()=>hair?'fluff-5':'pelage-5'
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{uStrands:{value:fuzz},uPaint:{value:custom},uPart:{value:part},uCat:{value:skin},uHot:{value:0},uCustom:{value:custom===blank?0:1}})
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRest; varying float vGuard;'+(hair?'attribute float guard;':''))
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;vGuard='+(hair?'guard;':'0.;'))
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+functions+textile)
    .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=fur(vRest);')
    .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n'+(hair?'normal *= faceDirection;':''))
    .replace('#include <opaque_fragment>',`
     float velvet=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
     outgoingLight+=vec3(.105,.084,.063)*velvet*mix(.43,1.,max(0.,normal.y));
     #include <opaque_fragment>`)
 }
 materials.set(key,m);return m
}

// Short, tapered guard hairs along the growth direction. Skin attributes are
// barycentrically interpolated at their roots so even a raised wrist stays covered.
function groom(g,head,count){
 const pos=g.attributes.position,norm=g.attributes.normal,idx=g.index.array
 const ids=g.attributes.skinIndex,w=g.attributes.skinWeight
 const rand=seeded(773+count),V=T.Vector3
 const root=new V(),a=new V(),b=new V(),c=new V(),n=new V(),comb=new V(),cross=new V(),tip=new V()
 const sums=[];let area=0
 for(let i=0;i<idx.length;i+=3){
  a.fromBufferAttribute(pos,idx[i]);b.fromBufferAttribute(pos,idx[i+1]);c.fromBufferAttribute(pos,idx[i+2])
  area+=b.sub(a).cross(c.sub(a)).length();sums.push(area)
 }
 let vertex=[],normal=[],bone=[],weight=[],tones=[]
 const all=new Float32Array(20)
 for(let h=0,i=0;h<count;h++){
  const r=(h+rand())*area/count
  while(sums[i]<r)i++
  const at=i*3
  let x=rand(),y=rand()
  if(x+y>1){x=1-x;y=1-y}
  const f=[x,y,1-x-y]
  root.setScalar(0);n.setScalar(0);all.fill(0)
  for(let j=0;j<3;j++){
   const k=idx[at+j]
   root.addScaledVector(a.fromBufferAttribute(pos,k),f[j]);n.addScaledVector(a.fromBufferAttribute(norm,k),f[j])
   if(ids)for(let l=0;l<4;l++)all[ids.array[k*4+l]]+=w.array[k*4+l]*f[j]
  }
  n.normalize()
  if(head){
   if(root.z<-.116&&root.y<.082)continue
   comb.set(root.x*4.7,root.y*.65-.25,.73)
  }else{
   if(root.y<.08)continue
   const k=T.MathUtils.smoothstep(root.y,.15,.62)
   comb.set(root.x*.55,-1.15+k*.91,.1+k*.87)
  }
  comb.addScaledVector(n,-comb.dot(n)).normalize().addScaledVector(n,.22+rand()*.43)
  cross.crossVectors(comb,n).normalize()
  comb.addScaledVector(cross,rand()*.38-.19)
  const len=(head?.013:.017)*(.28+rand()*.96)
  tip.copy(root).addScaledVector(comb,len)
  const ink=(rand()-.49)*.255
  cross.multiplyScalar(.00044+.00076*rand())
  root.addScaledVector(n,-.0014)
  a.copy(root).add(cross);b.copy(root).sub(cross)
  vertex.push(a.x,a.y,a.z,b.x,b.y,b.z,tip.x,tip.y,tip.z)
  tones.push(ink-.035,ink-.035,ink+.065)
  for(let k=0;k<3;k++)normal.push(n.x,n.y,n.z)
  if(ids){
   const ix=[],sw=[]
   for(let j=0;j<4;j++){const k=all.indexOf(Math.max(...all));ix.push(k);sw.push(all[k]);all[k]=0}
   const sum=sw.reduce((a,b)=>a+b)
   for(let j=0;j<3;j++){bone.push(...ix);weight.push(...sw.map(k=>k/sum))}
  }
 }
 const fur=new T.BufferGeometry()
 const attr=(name,a,n)=>fur.setAttribute(name,new T.Float32BufferAttribute(a,n))
 attr('position',vertex,3);attr('normal',normal,3);attr('guard',tones,1)
 if(ids){fur.setAttribute('skinIndex',new T.Uint8BufferAttribute(bone,4));attr('skinWeight',weight,4)}
 return fur
}
export const bodyFur=groom(trunk,false,21500),faceFur=groom(skull,true,8200)
