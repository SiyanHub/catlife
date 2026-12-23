import {cleanLook,LOOK_LAYERS} from './look.js'
import {$} from './ui.js'

const KEY='catLookV1'
const DRAFT='catLookDraftV1'
const COLORS=['#2b2624','#4a423d','#6f665f','#9b9186','#d8d0c3','#f6f0e4','#e7c9a0','#c6925d','#a86232','#d67a35','#e6974f','#7a4630','#567d8a','#4d9b8f','#c56778','#d9b44b']
const COATS=[
 ['#d88642','#b5682f','#f6e6ce'],
 ['#f2e6d5','#40383b','#d68a49'],
 ['#f7f2e7','#e5dccc','#fffbf3'],
 ['#38363c','#232329','#f1e8d6'],
 ['#9f9b93','#66625c','#e8e0d2']
]
const TIPS={
 body:'画在身体两侧（左右会同步），也可以给四条腿涂上“白袜子”。',
 face:'画在额头、脸颊和嘴周；眼睛、鼻子会保留真正的立体结构。',
 tail:'尾巴是一根竖直展开的长条：下方是尾根，上方是尾尖。'
}
let strokes=[],layer='body',tool='brush',brushPx=22,color='#d67a35',bound=false,skin=0
let drawing=null,getSkin=()=>0,onApply=()=>{}
const canvas=$('paintCanvas'),guide=$('paintGuide')

function flatten(){return{strokes:strokes.map(s=>({...s,points:[...s.points]}))}}
function store(key,value){try{value?localStorage.setItem(key,JSON.stringify(value)):localStorage.removeItem(key)}catch{}}
function load(){
 let saved=null
 for(const k of [KEY,DRAFT]){
  if(saved)break
  try{saved=cleanLook(JSON.parse(localStorage.getItem(k)))}catch{}
 }
 return saved?.strokes||[]
}
function redrawPaint(){
 const ctx=canvas.getContext('2d')
 ctx.clearRect(0,0,canvas.width,canvas.width)
 for(const l of LOOK_LAYERS)paintLayer(ctx,l)
}
function paintLayer(ctx,l){
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round'
 for(const s of strokes){
  if(s.layer!==l)continue
  ctx.save()
  if(s.erase)ctx.globalCompositeOperation='destination-out'
  else ctx.strokeStyle=s.color
  ctx.lineWidth=Math.max(1,s.r*ctx.canvas.width*2)
  ctx.beginPath()
  for(let i=0;i<s.points.length;i+=2){
   const x=s.points[i]*ctx.canvas.width,y=s.points[i+1]*ctx.canvas.width
   if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y)
  }
  ctx.stroke();ctx.restore()
 }
 ctx.restore()
}
function roundRect(c,x,y,w,h,r){
 c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()
}
function drawGuide(){
 const c=guide.getContext('2d'),W=guide.width
 const pal=COATS[Math.max(0,Math.min(4,skin))],base=pal[0],shade=pal[1],light=pal[2]
 const bg=c.createLinearGradient(0,0,W,W);bg.addColorStop(0,'#f8f1e5');bg.addColorStop(1,'#e7dcc9')
 c.clearRect(0,0,W,W);c.fillStyle=bg;c.fillRect(0,0,W,W)
 // a soft paper grid gives the eye a stable place to work
 c.strokeStyle='rgba(76,59,42,.055)';c.lineWidth=1
 for(let i=0;i<=16;i++){c.beginPath();c.moveTo(i*W/16,0);c.lineTo(i*W/16,W);c.moveTo(0,i*W/16);c.lineTo(W,i*W/16);c.stroke()}
 c.save()
 if(layer==='body'){
  c.fillStyle=light
  for(const [x,y] of [[118,300],[205,292],[348,300],[420,292]])roundRect(c,x,y,48,178,23),c.fill()
  c.fillStyle=base
  c.beginPath();c.ellipse(272,238,198,99,-.035,0,Math.PI*2);c.fill()
  c.beginPath();c.moveTo(104,216);c.quadraticCurveTo(20,180,39,106);c.quadraticCurveTo(90,150,160,160);c.fill()
  c.fillStyle=light;c.globalAlpha=.7
  c.beginPath();c.ellipse(267,305,165,38,0,0,Math.PI*2);c.fill()
  c.globalAlpha=.35;c.fillStyle=shade
  c.beginPath();c.ellipse(278,175,177,42,-.035,0,Math.PI*2);c.fill()
 }else if(layer==='face'){
  c.fillStyle=base
  c.beginPath();c.moveTo(112,202);c.lineTo(100,73);c.quadraticCurveTo(108,42,140,64);c.lineTo(218,122);c.lineTo(294,122);c.lineTo(371,64);c.quadraticCurveTo(405,41,413,74);c.lineTo(400,202);c.closePath();c.fill()
  c.beginPath();c.ellipse(256,270,155,140,0,0,Math.PI*2);c.fill()
  c.fillStyle=light
  c.beginPath();c.ellipse(256,343,104,62,0,0,Math.PI*2);c.fill()
  c.fillStyle='rgba(255,255,255,.25)'
  c.beginPath();c.ellipse(193,164,30,15,-.3,0,Math.PI*2);c.fill()
 }else{
  c.fillStyle=base
  c.beginPath();c.moveTo(207,500);c.bezierCurveTo(177,366,198,170,222,37);c.quadraticCurveTo(256,8,290,37);c.bezierCurveTo(314,170,335,366,305,500);c.closePath();c.fill()
  c.fillStyle='rgba(255,255,255,.22)';c.beginPath();c.ellipse(244,298,31,222,.035,0,Math.PI*2);c.fill()
 }
 c.restore()
 c.strokeStyle='rgba(57,44,32,.45)';c.lineWidth=4;c.lineJoin='round'
 if(layer==='body'){
  c.beginPath();c.ellipse(272,238,198,99,-.035,0,Math.PI*2);c.stroke()
  for(const [x,y] of [[118,300],[205,292],[348,300],[420,292]])roundRect(c,x,y,48,178,23),c.stroke()
 }else if(layer==='face'){
  c.beginPath();c.ellipse(256,270,155,140,0,0,Math.PI*2);c.stroke()
  c.beginPath();c.moveTo(112,202);c.lineTo(100,73);c.lineTo(218,122);c.stroke();c.moveTo(294,122);c.lineTo(371,64);c.lineTo(413,74);c.lineTo(400,202);c.stroke()
  // faint original eyes/nose keep the guide readable without stealing attention
  c.fillStyle='rgba(32,29,26,.26)'
  c.beginPath();c.ellipse(196,258,25,31,0,0,Math.PI*2);c.fill();c.beginPath();c.ellipse(316,258,25,31,0,0,Math.PI*2);c.fill()
  c.beginPath();c.moveTo(238,320);c.lineTo(274,320);c.lineTo(256,340);c.closePath();c.fill()
 }else{
  c.beginPath();c.moveTo(207,500);c.bezierCurveTo(177,366,198,170,222,37);c.quadraticCurveTo(256,8,290,37);c.bezierCurveTo(314,170,335,366,305,500);c.stroke()
 }
 c.fillStyle='rgba(38,49,43,.62)';c.font='600 20px "Microsoft YaHei",sans-serif';c.textAlign='left'
 const labels={body:['脖子','尾巴一侧'],face:['额头','脸颊'],tail:['尾尖','尾根']}
 c.fillText(labels[layer][0],22,35)
 c.textAlign='right';c.fillText(labels[layer][1],W-22,W-22)
}
function updateUI(){
 $('paintTip').textContent=TIPS[layer]
 $('paintCount').textContent=strokes.length+' 笔'
 for(const b of document.querySelectorAll('#paintLayers button'))b.classList.toggle('chosen',b.dataset.layer===layer)
 $('paintErase').classList.toggle('chosen',tool==='erase')
 $('paintDot').style.background=color
 $('paintDot').style.opacity=tool==='erase'?.35:1
 $('paintDot').style.width=$('paintDot').style.height=Math.max(5,Math.min(34,brushPx*.72))+'px'
}
function renderAll(){drawGuide();redrawPaint();updateUI()}
function point(e){
 const b=canvas.getBoundingClientRect(),u=x=>Math.max(0,Math.min(1,Math.round(x*10000)/10000))
 return [u((e.clientX-b.left)/b.width),u((e.clientY-b.top)/b.height)]
}
function dot(stroke,x,y){
 stroke.points.push(x,y)
}
export function openPainter(baseSkin,onChange){
 skin=baseSkin;getSkin=()=>baseSkin;onApply=onChange||(()=>{})
 if(!bound)bind()
 renderAll()
 $('paintDialog').showModal()
}
export function savedLook(){
 try{return cleanLook(JSON.parse(localStorage.getItem(KEY)||'null'))}catch{return null}
}
export function clearSavedLook(){try{localStorage.removeItem(KEY)}catch{}}
function bind(){
 bound=true
 for(const l of LOOK_LAYERS){
  const b=document.createElement('button');b.type='button';b.dataset.layer=l;b.textContent={body:'身体',face:'脸和嘴周',tail:'尾巴'}[l]
  b.onclick=()=>{layer=l;renderAll()}
  $('paintLayers').appendChild(b)
 }
 for(const c of COLORS){
  const b=document.createElement('button');b.type='button';b.className='swatch';b.style.background=c;b.title=c;b.setAttribute('aria-label','画笔颜色 '+c)
  b.onclick=()=>{color=c;tool='brush';updateUI()}
  $('paintSwatches').appendChild(b)
 }
 $('paintColor').oninput=e=>{color=e.target.value;tool='brush';updateUI()}
 $('paintSize').oninput=e=>{brushPx=+e.target.value;updateUI()}
 $('paintErase').onclick=()=>{tool=tool==='erase'?'brush':'erase';updateUI()}
 $('paintUndo').onclick=()=>{
  for(let i=strokes.length-1;i>=0;i--)if(strokes[i].layer===layer){strokes.splice(i,1);break}
  renderAll()
 }
 $('paintClear').onclick=()=>{strokes=strokes.filter(s=>s.layer!==layer);renderAll()}
 $('paintPlain').onclick=()=>{strokes=[];renderAll()}
 $('paintClose').onclick=()=>{store(DRAFT,{strokes});$('paintDialog').close()}
 $('paintApply').onclick=()=>{
  const look=cleanLook(flatten())
  store(KEY,look);store(DRAFT,null)
  onApply(look)
  $('paintDialog').close()
 }
 canvas.addEventListener('pointerdown',e=>{
  e.preventDefault();canvas.setPointerCapture(e.pointerId)
  const s={layer,color,r:brushPx/512,points:[]};if(tool==='erase')s.erase=true
  const p=point(e);dot(s,...p)
  drawing={stroke:s,last:p}
  const c=canvas.getContext('2d');c.lineCap='round';c.lineJoin='round';c.globalCompositeOperation='source-over'
  c.fillStyle=tool==='erase'?'rgba(0,0,0,1)':color
  if(tool==='erase'){c.save();c.globalCompositeOperation='destination-out';c.beginPath();c.arc(p[0]*canvas.width,p[1]*canvas.width,brushPx/2,0,Math.PI*2);c.fill();c.restore()}
  else{c.beginPath();c.arc(p[0]*canvas.width,p[1]*canvas.height,brushPx/2,0,Math.PI*2);c.globalCompositeOperation='source-over';c.fill()}
 })
 canvas.addEventListener('pointermove',e=>{
  if(!drawing||!canvas.hasPointerCapture(e.pointerId))return
  const p=point(e),last=drawing.last
  if(Math.hypot(p[0]-last[0],p[1]-last[1])<.003)return
  if(drawing.stroke.points.length<128)dot(drawing.stroke,...p)
  drawing.last=p
  const c=canvas.getContext('2d');c.lineWidth=Math.max(1,brushPx)
  c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.globalCompositeOperation=tool==='erase'?'destination-out':'source-over'
  c.beginPath();c.moveTo(last[0]*canvas.width,last[1]*canvas.width);c.lineTo(p[0]*canvas.width,p[1]*canvas.width);c.stroke()
  c.globalCompositeOperation='source-over'
 })
 const finish=e=>{
  if(!drawing)return
  const s=drawing.stroke;drawing=null
  if(s.points.length===2)s.points.push(Math.min(1,s.points[0]+.001),s.points[1])
  strokes.push(s);renderAll()
 }
 canvas.addEventListener('pointerup',finish);canvas.addEventListener('pointercancel',finish)
 strokes=load()
}
