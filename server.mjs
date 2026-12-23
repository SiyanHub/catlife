import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {dirname,resolve,extname} from 'node:path'
import {randomBytes,randomInt} from 'node:crypto'
import {networkInterfaces} from 'node:os'
import {WebSocketServer,WebSocket} from 'ws'
import QRCode from 'qrcode'
import {Scene} from './game.mjs'
const root=dirname(fileURLToPath(import.meta.url))
const web=resolve(root,'web')
export const LAN=Object.values(networkInterfaces()).flat().filter(n=>n.family==='IPv4'&&!n.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address)).map(n=>n.address)
const types={'.bin':'application/octet-stream','.html':'text/html; charset=utf-8','.mp3':'audio/mpeg','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.hdr':'application/octet-stream'}
function local(req){return ['localhost','127.0.0.1','[::1]'].includes(req.headers.host?.replace(/:\d+$/,''))}
export function hostGame(port=3786,bind='0.0.0.0'){
 const rooms=new Map(),sessions=new Map()
 const srv=http.createServer(async(req,res)=>{
  try{
   const u=new URL(req.url,'http://localhost')
   if(!['GET','HEAD'].includes(req.method))throw 1
   const path=decodeURIComponent(u.pathname)
   let data,mime=types[extname(path)]
   if(path==='/room.svg'||path==='/link'){
    const code=u.searchParams.get('code')
    if(!rooms.has(code))throw 1
    const host=local(req)&&LAN.length?LAN[0]+':'+srv.address().port:req.headers.host
    if(!/^[a-z0-9.\-:\[\]]+$/i.test(host))throw 1
    let url='http://'+host+'/?room='+code
    data=path==='/link'?Buffer.from(url):Buffer.from(await QRCode.toString(url,{type:'svg',margin:2,width:240,errorCorrectionLevel:'M',color:{dark:'#16332f'}}))
    if(path==='/link')mime=types['.txt']
   }else{
    let file=path==='/'?'index.html':path.slice(1)
    if(!/^[a-zA-Z0-9_.\/-]+$/.test(file)||file.includes('..')||file.startsWith('/'))throw 1
    let loc=resolve(web,file)
    if(['three.module.js','three.core.js'].includes(file))loc=resolve(root,'node_modules/three/build',file)
    if(file==='merge.js')loc=resolve(root,'node_modules/three/examples/jsm/utils/BufferGeometryUtils.js')
    if(file.startsWith('addons/'))loc=resolve(root,'node_modules/three/examples/jsm',file.slice(7))
    mime=types[extname(file)];if(!mime)throw 1
    data=await readFile(loc)
   }
   let status=200
   if(req.headers.range&&mime==='audio/mpeg'){
    let m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
    if(m){const a=+m[1],b=Math.min(data.length-1,m[2]?+m[2]:data.length-1);if(a>b){res.writeHead(416);res.end();return}
    res.setHeader('Content-Range','bytes '+a+'-'+b+'/'+data.length);data=data.subarray(a,b+1);status=206}
   }
   res.writeHead(status,{'Content-Type':mime,'Content-Length':data.length,'X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes','Cache-Control':mime==='audio/mpeg'?'public,max-age=3600':'no-cache'})
   res.end(req.method==='HEAD'?undefined:data)
  }catch{res.writeHead(404);res.end('Not found')}
 })
 const wss=new WebSocketServer({server:srv,maxPayload:131072,path:'/live',perMessageDeflate:false,verifyClient:({origin,req})=>!origin||origin==='http://'+req.headers.host||origin==='https://'+req.headers.host})
 const send=(s,x)=>{if(s.readyState===WebSocket.OPEN)s.send(JSON.stringify(x))}
 wss.on('connection',sock=>{
  let count=0,last=Date.now()
  sock.on('pong',()=>sock.alive=true)
  sock.on('message',raw=>{
   try{
    if(Date.now()-last>1000){count=0;last=Date.now()}
    if(++count>110)return
    const m=JSON.parse(raw)
    if(!m||typeof m!=='object')return
    if(!sock.p){
     if(m.op!=='enter')return
     let r,p,token,prev=sessions.get(m.token)
     if(prev&&prev.r.code===m.code&&prev.p.offline&&prev.r.players.has(prev.p.id)){
      r=prev.r;p=prev.p;token=m.token;r.wake(p)
     }else{
      if(m.code){
       r=rooms.get(m.code)
       if(!r)return send(sock,{error:'没找到这个房间，请确认四位房间码'})
      }else{
       if(rooms.size>=100)return send(sock,{error:'房间已满，稍后再试'})
       let code;do{code=String(randomInt(1000,10000))}while(rooms.has(code))
       r=new Scene(code);rooms.set(code,r)
      }
      const name=[...String(m.name||'小狸').replace(/[^\p{L}\p{N} _-]/gu,'').trim()].slice(0,7).join('')||'小狸'
      p=r.enter(name,[0,1,2,3,4].includes(m.skin)?m.skin:0,m.look,m.accessory)
      if(!p)return send(sock,{error:'这个小区住满了，最多八位玩家'})
      token=randomBytes(16).toString('hex');sessions.set(token,{r,p})
     }
     sock.scene=r;sock.p=p;send(sock,{welcome:true,code:r.code,id:p.id,token,state:r.snapshot(),looks:r.looksForClient()});return
    }
    const {p,scene}=sock
    if(m.op==='move')scene.input(p,m.x,m.z)
    if(m.op==='face'&&Number.isFinite(m.yaw)&&!p.duel&&!p.act&&!p.running)p.yaw=m.yaw%(2*Math.PI)
    if(m.op==='act'&&typeof m.key==='string')scene.act(p,m.key)
    if(m.op==='appearance')scene.setAppearance(p,m.look,m.accessory)
    if(m.op==='ping')send(sock,{pong:m.t})
    if(m.op==='leave'){scene.disconnect(p);scene.players.delete(p.id);sock.p=null;sock.close()}
   }catch{}
  })
  sock.on('close',()=>{if(sock.scene&&sock.p)sock.scene.disconnect(sock.p)})
  sock.on('error',()=>{})
 })
 let turn=0
 const timer=setInterval(()=>{
  turn++
  for(const [code,r] of rooms){
   r.tick()
   if(!r.humans.length){rooms.delete(code);continue}
   let s=JSON.stringify({state:r.snapshot(),events:r.log.splice(0)},(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v)
   for(const sock of wss.clients)if(sock.scene===r&&sock.readyState===1&&sock.bufferedAmount<85000)sock.send(s)
  }
  if(turn%300===0){
   for(const [k,x] of sessions)if(!x.r.players.has(x.p.id))sessions.delete(k)
   for(const s of wss.clients)if(s.alive===false)s.terminate();else{s.alive=false;s.ping()}
  }
 },50)
 srv.on('close',()=>clearInterval(timer))
 srv.listen(port,bind,()=>console.log(['127.0.0.1',...LAN].map(x=>'http://'+x+':'+srv.address().port).join('\n')))
 return srv
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url))hostGame(Number(process.env.PORT)||3786,process.env.HOST||'0.0.0.0')
