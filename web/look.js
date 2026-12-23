// Hand-painted coat layers are stored as compact vector strokes so they stay
// tiny on the wire and can be replayed at any resolution.
export const LOOK_LAYERS=['body','face','tail']
export const MAX_STROKES=180
export const MAX_POINTS=3600
const HEX=/^#[0-9a-f]{6}$/i
const finite=v=>typeof v==='number'&&Number.isFinite(v)
const unit=v=>Math.max(0,Math.min(1,Math.round(v*10000)/10000))

export function cleanLook(raw){
 if(!raw||typeof raw!=='object'||!Array.isArray(raw.strokes))return null
 const strokes=[];let points=0
 for(const s of raw.strokes){
  if(!s||typeof s!=='object'||!LOOK_LAYERS.includes(s.layer)||!Array.isArray(s.points)||s.points.length<4)continue
  if(strokes.length>=MAX_STROKES)break
  const erase=!!s.erase
  const color=HEX.test(s.color||'')?String(s.color).toLowerCase():null
  if(!erase&&!color)continue
  const r=finite(s.r)?Math.max(.004,Math.min(.22,Math.round(s.r*10000)/10000)):.03
  const pts=[]
  for(let i=0;i+1<s.points.length&&pts.length<128;i+=2){
   const x=s.points[i],y=s.points[i+1]
   if(!finite(x)||!finite(y))continue
   pts.push(unit(x),unit(y))
  }
  if(pts.length<4||points+pts.length/2>MAX_POINTS)continue
  points+=pts.length/2
  strokes.push(erase?{layer:s.layer,erase:true,r,points:pts}:{layer:s.layer,color,r,points:pts})
 }
 return strokes.length?{v:1,strokes}:null
}

// A simple flat canvas. Used both by the editor (to serialize a drawing) and
// by the renderer (as a texture layer), so the two can never drift apart.
export function paintStrokes(ctx,strokes,layer,size){
 ctx.clearRect(0,0,size,size)
 ctx.lineCap='round';ctx.lineJoin='round'
 for(const s of strokes){
  if(s.layer!==layer)continue
  ctx.save()
  if(s.erase)ctx.globalCompositeOperation='destination-out'
  else ctx.strokeStyle=s.color
  ctx.lineWidth=Math.max(1,s.r*size*2)
  ctx.beginPath()
  for(let i=0;i<s.points.length;i+=2){
   const x=s.points[i]*size,y=s.points[i+1]*size
   if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y)
  }
  if(s.points.length===2){ctx.lineTo(s.points[0]*size+.01,s.points[1]*size+.01)}
  ctx.stroke();ctx.restore()
 }
}
