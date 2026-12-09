import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {start,tick,input,view,LEN,roles,band,quality,signal,HOLD,RING,OUTAGE} from '../web/onda/regole.js'
import {space,zona,room,rooms,gestures,nastri,spawn,props} from '../web/onda/mappa.js'
import {campo} from '../web/kit/spazio.js'
import {copione} from '../web/voce/onda/copione.js'
function duel(fast=false){const r={fast,first:false};start(r);r.t=0;r.next=1e9;r.nastro=nastri[0];return r}
const step=(r,n=1,dt=.025)=>{for(let i=0;i<n;i++)tick(r,dt,true,10)}
const send=(r,C,m)=>input(r,C,{dx:0,dz:0,yaw:0,...m})

test('ruoli, partenza libera e rivincita a ruoli scambiati',()=>{
 const r=duel(),[C,P]=roles(r)
 assert.equal(r.ps[0].role,'conduttore');assert.ok(C&&P)
 assert.ok(space.free(0,P.x,P.z))
 start(r);assert.equal(r.ps[0].role,'presenza')
})

test('mappa: una stanza per banda, un gesto per stanza tranne il corridoio, tutti raggiungibili',()=>{
 assert.equal(zona(spawn.presenza),'Corridoio')
 for(const g of gestures){
  assert.equal(zona(g),g.room,'gesto '+g.id)
  assert.ok(space.free(0,g.x,g.z,.3),'gesto sopra un mobile '+g.id)
  const route=campo(space,[g]),s=route({f:0,x:spawn.presenza.x,z:spawn.presenza.z,ramp:null})
  assert.ok(s&&s.meters>0,'irraggiungibile '+g.id)
 }
 assert.deepEqual([...new Set(gestures.map(g=>g.room))].sort(),rooms.filter(n=>n!=='Corridoio').sort())
 for(const p of props)assert.ok(p.x>0&&p.x<14&&p.z>0&&p.z<10,p.kind)
})

test('gesto: fermo sul posto per 2,5 s, annunciato a entrambi',()=>{
 const r=duel(),[,P]=roles(r),g=gestures[0]
 Object.assign(P,{x:g.x,z:g.z})
 step(r,Math.ceil(HOLD/.025)-10);assert.deepEqual(r.done,[])
 step(r,12);assert.deepEqual(r.done,[0])
 for(const i of [0,1]){const e=view(r,{},i,0).events.find(e=>e.kind==='gesto');assert.equal(e.room,rooms.indexOf('Cucina'))}
})

test('ogni registrazione termina solo completando i quattro gesti in ordine',()=>{
 for(const tape of nastri){
  const r=duel(),[,P]=roles(r)
  r.nastro=tape
  const wrong=gestures[tape[1]]
  Object.assign(P,{x:wrong.x,z:wrong.z});step(r,110);assert.deepEqual(r.done,[])
  for(const id of tape){const g=gestures[id];Object.assign(P,{x:g.x,z:g.z});step(r,Math.ceil(HOLD/.025)+2)}
  assert.equal(r.result,'gesti')
 }
})

test('segnale: forte sulla stanza giusta se si muove, rumore altrove, niente durante il guasto',()=>{
 const r=duel(),[C,P]=roles(r)
 Object.assign(P,{x:7.5,z:9.4,dx:1,dz:0});step(r)
 C.tune=band(room(P));let hi=0;for(let i=0;i<20;i++)hi+=signal(r);assert.ok(hi/20>.6,'sintonizzato '+hi/20)
 C.tune=band(0);let lo=0;for(let i=0;i<20;i++)lo+=signal(r);assert.ok(lo/20<.1,'fuori banda '+lo/20)
 assert.equal(quality(band(2),2),1);assert.equal(quality(band(2),3),0)
 r.out=r.t+5;assert.equal(signal(r),null)
 const pi=r.ps.indexOf(P);assert.equal(view(r,{},pi,0).ascolto,0)
})

test('vista: il conduttore non riceve la posizione della presenza, la presenza non riceve la manopola',()=>{
 const r=duel(),[C,P]=roles(r),ci=r.ps.indexOf(C),pi=r.ps.indexOf(P)
 const vc=view(r,{},ci,0);assert.equal(vc.ps[pi],null);assert.ok('signal' in vc);assert.ok(!('ascolto' in vc));assert.ok(!('prossimo' in vc))
 const vp=view(r,{},pi,0);assert.equal(vp.ps[ci],null);assert.ok(!('signal' in vp));assert.equal(vp.prossimo,r.nastro[0])
 C.tune=band(room(P));assert.equal(view(r,{},pi,0).ascolto,1)
})

test('silenzio: colpisce solo nella stanza giusta, dopo un attimo; tre colpi vincono',()=>{
 const r=duel(),[C,P]=roles(r),here=room(P)
 r.charges=3
 send(r,C,{silences:1,room:0});step(r);assert.equal(r.charges,2);assert.ok(r.pend)
 step(r,60);assert.equal(r.hits,0);assert.equal(r.pend,null)
 Object.assign(P,{x:7.5,z:9.4})
 send(r,C,{silences:2,room:room(P)});step(r,60);assert.equal(r.hits,1)
 assert.equal(room(P),here,'ritorno al corridoio');assert.ok(r.safe>r.t)
 send(r,C,{silences:3,room:here});step(r,60);assert.equal(r.hits,1,'grazia')
 r.charges=3;r.safe=0;send(r,C,{silences:4,room:here});step(r,60);assert.equal(r.hits,2)
 r.safe=0;send(r,C,{silences:5,room:here});step(r,60);assert.equal(r.result,'silenzi')
})

test('silenzio: contatore idempotente, cariche finite',()=>{
 const r=duel(),[C]=roles(r)
 r.charges=1
 send(r,C,{silences:1,room:2});send(r,C,{silences:1,room:2});step(r);assert.equal(r.charges,0)
 step(r,60);send(r,C,{silences:2,room:2});step(r);assert.equal(r.pend,null)
 send(r,C,{silences:9,room:2});assert.equal(C.silences,2)
})

test('chiamate: rispondere dà una carica, lasciarle squillare spegne il segnale',()=>{
 const r=duel(),[C]=roles(r)
 r.next=r.t;step(r);assert.ok(r.call);const line=r.call.line
 send(r,C,{answers:1,line:line%3+1});step(r);assert.ok(r.call,'linea sbagliata')
 const c=r.charges;send(r,C,{answers:2,line});step(r);assert.equal(r.call,null);assert.equal(r.charges,c+1)
 r.next=r.t;step(r);step(r,Math.ceil(RING/.025)+2);assert.equal(r.call,null);assert.ok(r.out>r.t+OUTAGE-1)
 send(r,C,{silences:1,room:1});step(r);assert.equal(r.pend,null,'niente silenzio senza segnale')
})

test('all’alba vince il conduttore',()=>{
 const r=duel(true);r.t=LEN(r);step(r);assert.equal(r.result,'alba')
})

test('copione: ogni battuta ha il suo file',()=>{
 for(const id of Object.keys(copione))assert.ok(existsSync(new URL('../web/voce/onda/'+id+'.mp3',import.meta.url)),id)
 for(const g of gestures)assert.ok(copione['c-gesto-'+g.id],'gesto '+g.id)
})
