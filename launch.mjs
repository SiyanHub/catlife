import {hostGame} from './server.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {spawn} from 'node:child_process'
const port=Number(process.env.PORT)||3786
const url='http://127.0.0.1:'+port+'/'
const key=join(tmpdir(),'CatLife-local-'+port+'.txt')
const existing=await fetch(url,{signal:AbortSignal.timeout(1800)}).then(r=>r.text()).then(v=>v.includes('楼下那群猫 · 榕树里')).catch(()=>false)
const marker=()=>{try{return readFileSync(key,'utf8').trim()}catch{return ''}}
if(process.argv.includes('--stop')){
 if(!existing||!marker().startsWith('running ')){console.log('没有找到本启动器开的房间。');process.exit(0)}
 writeFileSync(key,'stop')
 console.log('已通知这台电脑上的《楼下那群猫》关闭联机服务。')
 process.exit(0)
}
function openGame(){
 console.log('本机打开 '+url)
 if(process.platform==='win32'&&!process.argv.includes('--no-browser')){
  const win=spawn('explorer.exe',[url],{windowsHide:true,detached:true,stdio:'ignore'})
  win.on('error',()=>console.log('请用浏览器打开上面的网址。'));win.unref()
 }
}
if(existing){
 console.log('联机服务正在运行。')
 openGame()
}else{
 const srv=hostGame(port,process.env.HOST||'0.0.0.0')
 srv.on('error',err=>{console.error(err.code==='EADDRINUSE'?'端口已被其他应用占用。可以设置 PORT 环境变量换一个端口。':err.message);process.exit(1)})
 srv.on('listening',()=>{
  const ticket='running '+randomUUID()
  writeFileSync(key,ticket)
  setInterval(()=>{const v=marker();if(v&&v!==ticket){console.log('联机服务已关闭。');process.exit(0)}},850).unref()
  console.log('\n《楼下那群猫》  榕树里 · 联机试玩版\n游戏中点顶部的房间号，朋友连同一网络后扫码加入。\n保持此窗口开启。按 Ctrl+C 或关闭此窗口结束所有房间。\n')
  openGame()
 })
}
