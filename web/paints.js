import * as T from 'three'
import {LOOK_LAYERS,paintStrokes} from './look.js'

// Replay the compact strokes at painting resolution. All layers use the same
// rest-space layout as coat.js: body side, face front, tail (root at bottom).
export function createPaints(look,size=256){
 if(!look?.strokes?.length)return null
 const out={}
 for(const layer of LOOK_LAYERS){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size
  paintStrokes(canvas.getContext('2d'),look.strokes,layer,size)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.NoColorSpace
  tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  out[layer]=tex
 }
 return out
}
export function disposePaints(p){
 if(!p)return
 for(const layer of LOOK_LAYERS)p[layer]?.dispose()
}
