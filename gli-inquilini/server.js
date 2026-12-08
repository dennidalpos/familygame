import http from 'node:http'
import https from 'node:https'
import {readFileSync,realpathSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {once} from 'node:events'
import {isIPv4} from 'node:net'
import {networkInterfaces} from 'node:os'
import {readFile} from 'node:fs/promises'
import {randomBytes,randomInt,createHash} from 'node:crypto'
import {spawn} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {WebSocketServer} from 'ws'
import QR from 'qrcode'
import {start,tick} from './rules.js'
import {sight,doors} from './web/map.js'
const engine=readFileSync(new URL('./node_modules/babylonjs/babylon.js',import.meta.url))
const compressed=gzipSync(engine)
const version=createHash('sha256').update(engine).digest('hex')
export const privateIP=ip=>isIPv4(ip)&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
const loop='127.0.0.1'
const sounds=new WeakMap()
function eventsFor(r,p,hidden){
 return r.events.flatMap(e=>{
  if(e.runner===p.runner||e.kind==='hint')return [e]
  if(e.kind==='door')return []
  // Freeze the cue at first delivery so moving cannot triangulate old sounds.
  if(!sounds.has(e)){
   const radius=e.kind==='slam'?16:9
   const d=Math.hypot(e.x-p.x,e.z-p.z,(e.f-p.f)*7)
   const angle=Math.round(Math.atan2(e.x-p.x,e.z-p.z)*4/Math.PI)*Math.PI/4
   sounds.set(e,d>radius?null:{kind:e.kind,n:e.n,t:e.t,runner:e.runner,angle,volume:d<radius/3?.9:d<2*radius/3?.55:.2})
  }
  const cue=sounds.get(e)
  if(!cue)return []
  // The door index pins the slam to a spot: only for a door the listener can see.
  const door=doors[e.i]
  return [e.kind==='slam'&&!hidden&&!e.concealed&&door&&sight(p,{...door,ramp:false})?{...cue,i:e.i}:cue]
 })
}
// The opponent's position leaves the server only while it could be on screen (plus a short grace
// against flicker at corners); otherwise just a coarse distance for the heartbeat, within 9 m.
function visible(r,u,i,now){
 const me=r.ps[i],j=1-i,them=r.ps[j]
 const hidden=them.runner&&r.t>=0&&r.t<r.safe
 if(hidden)return {ps:r.ps.map((p,k)=>k===j?null:p),hidden,near:null}
 if(sight(me,them))u.sight=now+400
 if(now<(u.sight??0))return {ps:r.ps,hidden,near:null}
 const d=Math.hypot(them.x-me.x,them.z-me.z,(them.f-me.f)*6)
 return {ps:r.ps.map((p,k)=>k===j?null:p),hidden,near:d<9?Math.round(d):null}
}
export function create(tls,bindIP,{localPlay=false}={}){
 const interfaces=networkInterfaces()
 const available=[...new Set(Object.values(interfaces).flat().filter(n=>!n.internal&&privateIP(n.address)).map(n=>n.address))]
 if(bindIP&&!available.includes(bindIP))throw Error('INQUILINI_IP deve essere un indirizzo IPv4 privato del PC.')
 const ips=bindIP?[bindIP]:available
 const protocol=tls?'https':'http'
 const valid=req=>{
  const {remoteAddress,localAddress,localPort}=req.socket
  const suffix=localPort===(tls?443:80)?'':':'+localPort
  return (remoteAddress===loop||privateIP(remoteAddress))&&
   (localAddress===loop||ips.includes(localAddress))&&
   (req.headers.host===localAddress+suffix||(localAddress===loop&&req.headers.host==='localhost'+suffix))
 }
 const rooms=new Map()
 const limits=new Map(),pending=new Map()
 function allow(ip,key,max){
  const now=performance.now()
  let bucket=limits.get(ip)
  if(!bucket||now>=bucket.until){
   if(!bucket&&limits.size>=4096)return false
   limits.set(ip,bucket={until:now+60000,create:0,join:0})
  }
  return ++bucket[key]<=max
 }
 const makeServer=handler=>tls?https.createServer(tls,handler):http.createServer(handler)
 const handler=async(req,res)=>{
  try{
   if(!valid(req))throw Error()
   const path=req.url.split('?')[0]
   res.setHeader('X-Content-Type-Options','nosniff')
   res.setHeader('Referrer-Policy','no-referrer')
   // Pages load only their own files and talk only to this server.
   const csp="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; worker-src 'self' blob:; connect-src 'self' "+(tls?'wss':'ws')+'://'+req.headers.host+"; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
   const local=req.socket.localAddress===loop&&req.socket.remoteAddress===loop
   if(!localPlay&&local&&['/','/index.html','/inquilini.html'].includes(path))
    return res.writeHead(302,{Location:'/pc'}).end()
   if(path==='/pc'||path.startsWith('/pc/')){
    if(!local||!['GET','HEAD'].includes(req.method))throw Error()
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy',csp)
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    const url=ip=>protocol+'://'+ip+':'+server.address().port
    if(path==='/pc'){
     res.setHeader('Content-Type','text/html; charset=utf-8')
     return res.end(await readFile(new URL('./monitor.html',import.meta.url)))
    }
    if(path==='/pc/qr'){
     const ip=new URLSearchParams(req.url.split('?')[1]).get('ip')
     if(!ips.includes(ip))throw Error()
     res.setHeader('Content-Type','image/png')
     return res.end(await QR.toBuffer(url(ip),{scale:10,margin:4}))
    }
    if(path!=='/pc/status')throw Error()
    const networks=ips.map(ip=>({ip,url:url(ip),
     name:Object.keys(interfaces).find(name=>interfaces[name].some(n=>n.address===ip))}))
    const summary=[...rooms.values()].map(r=>({
     code:r.code,stage:r.pause!=null?'pause':r.stage,fast:r.fast,
     connected:r.users.filter(u=>u.s?.readyState===1).length,
     seconds:r.stage==='play'?Math.max(0,Math.ceil((r.fast?90:660)-Math.max(0,r.t))):null
    }))
    res.setHeader('Content-Type','application/json')
    return res.end(JSON.stringify({networks,rooms:summary}))
   }
   const file=path==='/'?'index.html':path.slice(1)
   if(!/^(?:(?:tex|voce)\/)?[\w-]+\.(js|html|css|wav|mp3|woff2|svg|jpg|png)$/.test(file))throw Error()
   res.setHeader('Cache-Control','no-cache')
   if(file==='engine.js'){
    const gzip=(req.headers['accept-encoding']||'').split(',').some(v=>{
     const match=/^gzip(?:\s*;\s*q\s*=\s*([\d.]+))?$/i.exec(v.trim())
     return match&&Number(match[1]??1)>0
    })
    const data=gzip?compressed:engine
    res.setHeader('Vary','Accept-Encoding')
    res.setHeader('Content-Type','text/javascript')
    if(req.url==='/engine.js?v='+version)res.setHeader('Cache-Control','public, max-age=31536000, immutable')
    if(gzip)res.setHeader('Content-Encoding','gzip')
    res.setHeader('Content-Length',data.length)
    return res.end(data)
   }
   let data=await readFile(new URL('./web/'+file,import.meta.url))
   if(file.endsWith('.html'))res.setHeader('Content-Security-Policy',csp)
   if(file==='inquilini.html')data=data.toString().replace('src="engine.js"','src="engine.js?v='+version+'"')
   res.setHeader('Content-Type',({js:'text/javascript',html:'text/html',css:'text/css',wav:'audio/wav',mp3:'audio/mpeg',woff2:'font/woff2',svg:'image/svg+xml',jpg:'image/jpeg',png:'image/png'})[file.split('.').pop()])
   res.end(data)
  }catch{res.writeHead(404).end()}
 }
 const server=makeServer(handler)
 const ws=new WebSocketServer({noServer:true,maxPayload:1024,verifyClient:({req})=>valid(req)&&(localPlay||req.socket.localAddress!==loop)&&req.headers.origin===protocol+'://'+req.headers.host})
 const upgrade=(req,socket,head)=>ws.handleUpgrade(req,socket,head,s=>ws.emit('connection',s,req))
 server.on('upgrade',upgrade)
 const send=(s,m)=>{if(s?.readyState===1&&s.bufferedAmount<64000)s.send(JSON.stringify(m))}
 ws.on('connection',(s,req)=>{
  const ip=req.socket.remoteAddress
  // A few sockets per device may wait to join; the rest are refused until one settles.
  if((pending.get(ip)||0)>=8)return s.close(1013)
  pending.set(ip,(pending.get(ip)||0)+1)
  let waiting=true
  const settle=()=>{if(!waiting)return;waiting=false;const n=pending.get(ip)-1;n?pending.set(ip,n):pending.delete(ip)}
  const deadline=setTimeout(()=>s.terminate(),10000)
  let r,u
  // Before joining, an error ends the attempt and frees the device's waiting slot.
  const error=msg=>{send(s,{error:msg});if(!u)s.close(4001)}
  s.on('error',()=>s.terminate())
  s.on('message',data=>{
   try{
    const m=JSON.parse(data)
    if(!u){
     if(m.action==='create'){
      if(m.token)return error('Richiesta non valida.')
      if(!allow(ip,'create',6))return error('Troppe creazioni. Riprova tra un minuto.')
      if([...rooms.values()].filter(room=>room.owner===ip).length>=4)return error('Chiudi una delle tue stanze prima di crearne un’altra.')
      if(rooms.size>=32)return error('Troppe stanze aperte.')
      let code
      do{code=String(randomInt(100000,1000000))}while(rooms.has(code))
      rooms.set(code,r={code,owner:ip,users:[],fast:m.fast===true,stage:'wait'})
     }else{
      r=rooms.get(m.code)
      if(!(m.token&&r?.users.some(v=>v.token===m.token))&&!allow(ip,'join',12))return error('Troppi tentativi. Riprova tra un minuto.')
     }
     if(!r)return error('Stanza non trovata.')
     if(m.token){
      u=r.users.find(v=>v.token===m.token)
      if(!u)return error('Sessione scaduta.')
      u.s?.close(4000)
     }else{
      if(r.stage!=='wait'||r.users.length>=2)return error('Stanza occupata. Create una nuova stanza.')
      r.users.push(u={token:randomBytes(24).toString('hex'),ready:false})
     }
     clearTimeout(deadline);settle()
     Object.assign(u,{s,last:performance.now(),active:false})
     send(s,{token:u.token,code:r.code,index:r.users.indexOf(u)})
     return
    }
    if(u.s!==s||rooms.get(r.code)!==r)return
    if(m.action==='leave'){
     for(const v of r.users){send(v.s,{error:'Stanza chiusa.'});v.s?.close(4000)}
     rooms.delete(r.code);return
    }
    u.last=performance.now()
    u.active=m.active===true
    if(m.ready&&r.stage!=='play')u.ready=true
    if(r.stage==='play'&&m.round===r.round&&[m.dx,m.dz,m.yaw].every(Number.isFinite)){
     const p=r.ps[r.users.indexOf(u)]
     p.dx=Math.max(-1,Math.min(1,m.dx));p.dz=Math.max(-1,Math.min(1,m.dz));p.yaw=m.yaw%(2*Math.PI)
    }
   }catch{s.close(1008)}
  })
  s.on('close',()=>{clearTimeout(deadline);settle();if(u?.s===s){u.active=u.ready=false;u.s=null}})
 })
 let prev=performance.now(),frame=0
 const timer=setInterval(()=>{
  const now=performance.now(),dt=Math.min(.05,(now-prev)/1000);prev=now;frame++
  if(frame%40===0)for(const [ip,b] of limits)if(now>=b.until)limits.delete(ip)
  for(const [key,r] of rooms){
   if(r.stage!=='play'){
    const expired=u=>now-u.last>(r.stage==='wait'?30000:90000)
    if(expired(r.users[0])){
     rooms.delete(key)
     for(const u of r.users){send(u.s,{error:'Stanza scaduta.'});u.s?.close(4000)}
     continue
    }
    if(r.users[1]&&expired(r.users[1])){
     const guest=r.users.pop()
     guest.s?.close(4000);guest.s=null
     r.users[0].ready=false
     const {owner,code,fast,users,round}=r
     for(const field of Object.keys(r))delete r[field]
     Object.assign(r,{owner,code,fast,users,round,stage:'wait'})
    }
   }
   const online=r.users.length===2&&r.users.every(u=>u.s?.readyState===1&&u.active&&now-u.last<1500)
   if(online&&r.stage!=='play'&&r.users.every(u=>u.ready)){
    start(r);r.users.forEach(u=>u.ready=false)
   }
   tick(r,dt,online,now)
   if(frame%2)continue
   const {users,owner,area,since,events,...state}=r
   users.forEach((u,i)=>{
    const view=r.stage==='play'&&r.ps?visible(r,u,i,now):{ps:r.ps,hidden:false,near:null}
    send(u.s,{...state,ps:view.ps,near:view.near,events:view.ps?eventsFor(r,view.ps[i],view.hidden):[],online,ready:users.map(v=>v.ready),wait:r.pause==null?0:Math.ceil(60-(now-r.pause)/1000)})
   })
  }
 },25)
 server.on('close',()=>{clearInterval(timer);ws.close()})
 async function listen(port){
  const listeners=[server]
  try{
   await once(server.listen(port,loop),'listening')
   for(const ip of ips){
    const peer=makeServer(handler)
    peer.on('upgrade',upgrade)
    listeners.push(peer)
    await once(peer.listen(server.address().port,ip),'listening')
   }
  }catch(e){
   for(const listener of listeners)listener.close()
   clearInterval(timer);ws.close();throw e
  }
  server.once('close',()=>listeners.slice(1).forEach(peer=>peer.close()))
 }
 return {server,rooms,ips,listen}
}
// import.meta.main, with a fallback for older Node releases (also for `node server` without .js).
const entry=process.argv[1]
const main=import.meta.main??(!!entry&&[entry,entry+'.js'].some(f=>{
 try{return pathToFileURL(realpathSync.native(f)).href===import.meta.url}catch{return false}
}))
if(main){
 const port=Number(process.env.PORT||8091)
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('Porta non valida.')
 const {INQUILINI_CERT:cert,INQUILINI_KEY:key}=process.env
 if(Boolean(cert)!==Boolean(key))throw Error('Specifica sia INQUILINI_CERT sia INQUILINI_KEY.')
 const tls=cert?{cert:readFileSync(cert),key:readFileSync(key)}:undefined
 const url=(tls?'https':'http')+'://127.0.0.1:'+port+'/pc'
 const app=create(tls,process.env.INQUILINI_IP)
 try{
  await app.listen(port)
  console.log('Rete privata:',app.ips.join(', '),'· Ctrl+C per chiudere')
 }catch(err){
  if(err.code!=='EADDRINUSE'||err.address!==loop)throw err
  const page=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(2500)})
  if(!page.ok||!(await page.text()).includes('<title>Gli inquilini · PC</title>'))throw err
  console.log('Server già attivo. Per applicare nuove impostazioni, chiudilo e riavvialo.')
 }
 if(!tls)console.warn('Connessione in chiaro. Usa solo reti fidate. Per HTTPS imposta INQUILINI_CERT e INQUILINI_KEY.')
 console.log('QR sul PC:',url)
 // Ctrl+C is the normal way to close: exit cleanly so the launcher does not report an error.
 process.once('SIGINT',()=>{console.log('Server chiuso.');app.server.close();process.exit(0)})
 if(process.argv.includes('--open')&&process.env.INQUILINI_NO_OPEN!=='1'){
  // Default browser of each desktop: Windows, macOS, then Linux and other Unix systems.
  const opener={win32:'explorer.exe',darwin:'open'}[process.platform]??'xdg-open'
  spawn(opener,[url],{stdio:'ignore'}).on('error',()=>console.error('Apri '+url)).unref()
 }
}
