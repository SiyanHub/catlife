// The server resolves contact. Both HUDs predict damage from the same rules.
export const HEAVY_AT=.45
export const windTime={counter:.17,heavy:.28,critical:.32,second:.235,jab:.34}
export function charged(p,now){
 return !!p.holding&&now-p.holding+1e-7>=HEAVY_AT
}
export function strokeAt(p,now){
 if(p.wind)return p.stroke
 return p.counter>now?'counter':p.rage>=100?'critical':charged(p,now)?'heavy':p.chain>now?'second':'jab'
}
export function damageFor(stroke,rage){
 if(stroke==='counter')return 17
 if(stroke==='critical')return 48
 const base=stroke==='heavy'?18:stroke==='second'?13:8
 return Math.min(43,Math.round(base+rage*.33))
}
