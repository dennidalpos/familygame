import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
import WebSocket from 'ws'
import {create,privateIP} from '../server.js'
import {start} from '../web/inquilini/regole.js'
import {doors,sight} from '../web/inquilini/mappa.js'

const next=async s=>JSON.parse((await once(s,'message',{signal:AbortSignal.timeout(2000)}))[0])
// Skip a frame that may have left before the test changed the state.
const fresh=async s=>{await next(s);return next(s)}
async function fixture(t,localPlay=true){
 const {server,rooms}=create(undefined,undefined,{localPlay})
 await once(server.listen(0,'127.0.0.1'),'listening')
 const origin='http://127.0.0.1:'+server.address().port
 const clients=[]
 t.after(async()=>{
  for(const s of clients)s.terminate()
  await new Promise(resolve=>server.close(resolve))
 })
 async function connect(message){
  const s=new WebSocket(origin,{origin})
  clients.push(s)
  await once(s,'open')
  s.send(JSON.stringify(message))
  return {s,...await next(s)}
 }
 return {rooms,origin,connect}
}

test('home locale in sola lettura, QR limitati alle interfacce abilitate',async t=>{
 const {origin}=await fixture(t,false)
 for(const path of ['/','/index.html','/inquilini.html','/entra.html']){
  assert.equal((await fetch(origin+path,{method:'POST',redirect:'manual'})).status,404)
  const res=await fetch(origin+path)
  assert.equal(res.url,origin+'/pc')
  const html=await res.text()
  assert.match(html,/id="network"/)
  assert.doesNotMatch(html,/id="(play|join|resumeLink)"/)
 }
 const denied=new WebSocket(origin,{origin})
 assert.match((await once(denied,'error'))[0].message,/401/)
 const status=await fetch(origin+'/pc/status')
 assert.equal(status.headers.get('cache-control'),'no-store')
 const {networks,rooms}=await status.json()
 assert.deepEqual(rooms,[])
 for(const {ip,url} of networks){
  assert.equal(new URL(url).hostname,ip)
  assert.equal((await fetch(origin+'/pc/qr?ip='+ip)).headers.get('content-type'),'image/png')
 }
 assert.equal((await fetch(origin+'/pc/qr?ip=8.8.8.8')).status,404)
 assert.equal((await fetch(origin+'/pc/status',{method:'POST'})).status,404)
 assert.equal((await fetch(origin+'/style.css')).status,200)
 for(const method of ['POST','PUT','DELETE'])assert.equal((await fetch(origin+'/style.css',{method})).status,404)
})

test('il monitor espone solo il riepilogo della stanza',async t=>{
 const {origin,connect}=await fixture(t)
 const {code}=await connect({action:'create',game:'inquilini'})
 const {rooms}=await (await fetch(origin+'/pc/status')).json()
 assert.deepEqual(rooms,[{code,game:'inquilini',stage:'wait',fast:false,connected:1,seconds:null}])
})

test('limiti per IP e scadenza delle stanze abbandonate',async t=>{
 const {rooms,connect}=await fixture(t)
 const make=()=>connect({action:'create',game:'inquilini'})
 for(let i=0;i<4;i++){
  const {s,code}=await make()
  assert.match(code,/^\d{6}$/)
  s.close()
 }
 assert.ok((await make()).error)
 assert.equal(rooms.size,4)
 for(const r of rooms.values())r.users[0].last-=31000
 await sleep(80)
 assert.equal(rooms.size,0)
 assert.ok((await make()).token)
 assert.match((await make()).error,/minuto/)
})

test('il posto scade, il vecchio token è revocato e il rientro valido supera il limite',async t=>{
 const {rooms,connect}=await fixture(t)
 const {code,s}=await connect({action:'create',game:'inquilini'})
 const guest=await connect({code})
 guest.s.close()
 const r=rooms.get(code)
 r.users[0].ready=true
 r.users[1].last-=31000
 await sleep(80)
 assert.equal(r.users[0].ready,false)
 assert.ok((await connect({code,token:guest.token})).error)
 const replacement=await connect({code})
 assert.equal(replacement.index,1)
 for(let i=0;i<9;i++)await connect({code:'000000'})
 assert.match((await connect({code,token:'wrong'})).error,/minuto/)
 assert.equal((await connect({code,token:replacement.token})).index,1)
 assert.equal((await next(s)).owner,undefined)
})

test('suoni nascosti senza coordinate o porta, anche dopo la fine della protezione',async t=>{
 const {rooms,connect}=await fixture(t)
 const a=await connect({action:'create',game:'inquilini'}),b=await connect({code:a.code})
 const r=rooms.get(a.code)
 start(r)
 const hunter=r.first?b:a
 const p=r.ps[hunter.index]
 r.t=2;r.safe=6
 const event={runner:true,t:2,f:p.f,x:p.x+1,z:p.z,concealed:true}
 r.events=[{...event,kind:'slam',i:7,n:1},{...event,kind:'step',n:2,x:p.x+12}]
 const state=await next(hunter.s)
 assert.equal(state.ps[1-hunter.index],null)
 assert.equal(state.events.length,1)
 assert.deepEqual(Object.keys(state.events[0]).sort(),['angle','kind','n','runner','t','volume'])
 p.x+=10;r.safe=0
 assert.deepEqual((await next(hunter.s)).events,state.events)
})

test('posizione avversaria solo in linea di vista, altrimenti distanza approssimata',async t=>{
 const {rooms,connect}=await fixture(t)
 const a=await connect({action:'create',game:'inquilini'}),b=await connect({code:a.code})
 const r=rooms.get(a.code)
 start(r);r.t=10;r.safe=0
 const hunter=r.first?b:a,runner=r.first?a:b
 const H=r.ps[hunter.index],R=r.ps[runner.index]
 // Same corridor: both see each other.
 Object.assign(H,{f:1,x:-6,z:-2,ramp:false});Object.assign(R,{f:1,x:6,z:-2,ramp:false})
 const seen=await fresh(hunter.s)
 assert.equal(seen.ps[runner.index].x,6)
 // Partition between two rooms, 2 m apart: hidden, only a rounded distance.
 Object.assign(H,{x:-5,z:2});Object.assign(R,{x:-3,z:2})
 for(const u of r.users)u.sight=0
 const blind=await fresh(hunter.s)
 assert.equal(blind.ps[runner.index],null)
 assert.equal(blind.near,2)
 assert.equal((await fresh(runner.s)).ps[hunter.index],null)
 // Another floor, far away: nothing at all.
 Object.assign(R,{f:2,x:8,z:8})
 for(const u of r.users)u.sight=0
 const far=await fresh(hunter.s)
 assert.equal(far.ps[runner.index],null)
 assert.equal(far.near,null)
})

test('porta sbattuta: indice solo se la porta è in vista',async t=>{
 const {rooms,connect}=await fixture(t)
 const a=await connect({action:'create',game:'inquilini'}),b=await connect({code:a.code})
 const r=rooms.get(a.code)
 start(r);r.t=10;r.safe=0
 const hunter=r.first?b:a,H=r.ps[hunter.index]
 Object.assign(H,{f:1,x:-6,z:-2,ramp:false})
 const seen=doors.findIndex(d=>d.f===1&&sight(H,{...d,ramp:false}))
 const blind=doors.findIndex(d=>d.f===1&&!sight(H,{...d,ramp:false})&&Math.hypot(d.x-H.x,d.z-H.z)<14)
 assert.ok(seen>=0&&blind>=0)
 const slam=(i,n)=>({kind:'slam',runner:true,t:10,f:1,x:doors[i].x,z:doors[i].z,concealed:false,i,n})
 r.events=[slam(seen,1),slam(blind,2)]
 const {events}=await fresh(hunter.s)
 assert.equal(events.find(e=>e.n===1).i,seen)
 assert.equal('i' in events.find(e=>e.n===2),false)
})

test('massimo 8 connessioni in attesa per dispositivo',async t=>{
 const {origin}=await fixture(t)
 const sockets=[]
 t.after(()=>sockets.forEach(s=>s.terminate()))
 for(let i=0;i<8;i++){const s=new WebSocket(origin,{origin});sockets.push(s);await once(s,'open')}
 const extra=new WebSocket(origin,{origin});sockets.push(extra)
 const [code]=await once(extra,'close')
 assert.equal(code,1013)
 sockets[0].close();await once(sockets[0],'close');await sleep(30)
 const again=new WebSocket(origin,{origin});sockets.push(again)
 await once(again,'open')
 again.send(JSON.stringify({action:'create',game:'inquilini'}))
 assert.ok((await next(again)).token)
})

test('reti private, origine WebSocket e cache del motore',async t=>{
 const {origin}=await fixture(t)
 for(const ip of ['10.0.0.1','172.31.2.1','192.168.2.3'])assert.ok(privateIP(ip))
 for(const ip of ['172.32.1.1','8.8.8.8','169.254.1.2','::1'])assert.ok(!privateIP(ip))
 assert.throws(()=>create(undefined,'0.0.0.0'),/INQUILINI_IP/)
 const bad=new WebSocket(origin,{origin:'http://wrong.invalid'})
 assert.match((await once(bad,'error'))[0].message,/401/)
 const html=await (await fetch(origin+'/inquilini.html')).text()
 const path=html.match(/engine\.js\?v=[a-f0-9]{64}/)[0]
 const head=async(path,encoding)=>(await fetch(origin+'/'+path,{method:'HEAD',headers:{'accept-encoding':encoding}})).headers
 const zipped=await head(path,'gzip'),plain=await head(path,'gzip;q=0')
 assert.equal(zipped.get('content-encoding'),'gzip')
 assert.equal(plain.get('content-encoding'),null)
 assert.match(zipped.get('cache-control'),/immutable/)
 assert.equal(zipped.get('vary'),'Accept-Encoding')
 assert.equal((await head('engine.js?v=old','gzip')).get('cache-control'),'no-cache')
 assert.ok(Number(zipped.get('content-length'))<Number(plain.get('content-length')))
 t.diagnostic(plain.get('content-length')+' → '+zipped.get('content-length')+' byte')
})

test('header di sicurezza sulle pagine e sui file',async t=>{
 const {origin}=await fixture(t)
 for(const path of ['/','/inquilini.html']){
  const res=await fetch(origin+path)
  assert.equal(res.headers.get('x-content-type-options'),'nosniff')
  const csp=res.headers.get('content-security-policy')
  assert.match(csp,/script-src 'self';/)
  assert.match(csp,new RegExp("connect-src 'self' ws://"+new URL(origin).host+';'))
  assert.match(csp,/frame-ancestors 'none'/)
 }
 assert.equal((await fetch(origin+'/inquilini/client.js')).headers.get('x-content-type-options'),'nosniff')
})

test('texture e voci servite solo dalle cartelle previste',async t=>{
 const {origin}=await fixture(t)
 const tex=await fetch(origin+'/tex/muro.jpg')
 assert.equal(tex.headers.get('content-type'),'image/jpeg')
 assert.equal((await fetch(origin+'/voce/inquilini/m-inizio.mp3')).headers.get('content-type'),'audio/mpeg')
 for(const bad of ['/altro/muro.jpg','/tex/../server.js','/tex/sub/muro.jpg','/voce/%2e%2e/rules.js'])
  assert.equal((await fetch(origin+bad)).status,404)
})

test('stanze per gioco: gioco ignoto rifiutato, chi entra riceve gioco e pagina',async t=>{
 const {rooms,connect}=await fixture(t)
 assert.match((await connect({action:'create',game:'tetris'})).error,/Gioco/)
 assert.match((await connect({action:'create',game:'__proto__'})).error,/Gioco/)
 const a=await connect({action:'create',game:'inquilini'})
 assert.equal(a.game,'inquilini');assert.equal(a.page,'inquilini.html')
 const b=await connect({code:a.code})
 assert.equal(b.game,'inquilini');assert.equal(rooms.get(a.code).game,'inquilini')
})

test('kit, pagina di ingresso e catalogo serviti; percorsi estranei rifiutati',async t=>{
 const {origin}=await fixture(t)
 for(const path of ['/kit/giochi.js','/kit/stanza.js','/entra.html','/entra.js'])assert.equal((await fetch(origin+path)).status,200,path)
 for(const bad of ['/kit/../rules.js','/kit/a/b.js','/voce/altro/x.mp3','/negativo/../server.js'])assert.equal((await fetch(origin+bad)).status,404,bad)
})
