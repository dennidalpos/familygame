import test from 'node:test'
import assert from 'node:assert/strict'
import {tick,start} from '../web/inquilini/regole.js'
import {move,contact,sites,doors,height,indizi} from '../web/inquilini/mappa.js'
function duel(fast=false){
 const r={fast,first:false};start(r);r.t=0;return r
}
const step=r=>tick(r,.025,true,10)
test('telefono e registro aprono le uscite in anticipo e solo in ordine',()=>{
 const r=duel(),runner=r.ps.find(p=>p.runner)
 Object.assign(runner,indizi[1]);step(r);assert.equal(r.registro,0)
 Object.assign(runner,indizi[0]);step(r);assert.equal(r.registro,1)
 assert.equal(r.exits.length,0)
 Object.assign(runner,indizi[1]);step(r);assert.equal(r.exits.length,2)
 start(r);assert.equal(r.registro,0)
})
test('tre prese, protezione e rivincita',()=>{
 const r=duel(),[a,b]=r.ps
 Object.assign(b,{x:a.x,z:a.z,f:a.f});step(r)
 r.t=r.safe-.1;step(r);assert.equal(r.hits,1)
 r.t=r.safe;step(r);assert.equal(r.hits,2)
 r.t=r.safe;step(r);assert.equal(r.result,'caught')
 start(r);assert.equal(r.ps[1].runner,true)
})
test('muro e solaio impediscono la presa',()=>{
 const a={f:1,x:-6,z:-.41}
 assert(!contact(a,{...a,z:.41}));assert(!contact(a,{...a,f:0}))
 assert(contact({...a,x:0},{...a,x:0,z:.41}))
})
test('entrambe le scale si percorrono in salita e discesa',()=>{
 for(const x of [-14,14])for(const f of [0,1]){
  const p={x,f,z:-1,dx:0,dz:1,runner:true}
  for(let i=0;i<100;i++)move(p,.025)
  assert.equal(p.f,f+1);assert.equal(p.ramp,null)
  p.dz=-1
  for(let i=0;i<100;i++)move(p,.025)
  assert.equal(height(p),f*3.6)
 }
})
test('tempi e piani delle uscite',()=>{
 for(const fast of [true,false]){
  const r=duel(fast);r.t=(fast?45:480)-.04
  step(r);assert.equal(r.exits.length,0)
  step(r);assert.notEqual(r.exits[0].f,r.exits[1].f)
  r.t=fast?90:660;step(r);assert.equal(r.result,'time')
 }
})
test('tutte le soglie richiedono visibilità e attraversamento',()=>{
 for(const e of sites){
  const r=duel();r.t=500;r.exits=[e];r.safe=506
  Object.assign(r.ps[0],{x:e.x,f:e.f,z:e.z<0?-3:11,dz:Math.sign(e.z)})
  for(let i=0;i<60;i++)step(r)
  assert.equal(r.stage,'play')
  r.t=506
  for(let i=0;i<10;i++)step(r)
  assert.equal(r.result,'out')
 }
})
test('pausa congela tutto e annulla a 60 s',()=>{
 const r=duel();r.t=20;r.safe=24
 tick(r,1,false,0);tick(r,1,false,59999);tick(r,1,true,59999)
 assert.equal(r.safe-r.t,4);assert.equal(r.pause,null)
 tick(r,1,false,60000);tick(r,1,false,120000);assert.equal(r.result,'cancel')
})
test('tutte le porte segnalano la corsa, non il passo',()=>{
 for(const d of doors)for(const speed of [.5,1]){
  const r=duel()
  Object.assign(r.ps[0],{x:d.x,z:d.z,f:d.f,[d.side?'dx':'dz']:-speed})
  step(r)
  assert.ok(r.events.some(e=>e.kind===(speed===1?'slam':'door')))
 }
})
test('indizio dopo 20 s senza posizione esatta',()=>{
 const r=duel();step(r);r.t=20.1;step(r)
 assert.equal(r.events[0].place,'Pianerottolo');assert.equal(r.events[0].x,null)
})
