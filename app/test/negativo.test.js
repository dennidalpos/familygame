import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {start,tick,input,view,LEN,roles,pose} from '../web/negativo/regole.js'
import {space,zona,zones,guests,spawn,floors,lights} from '../web/negativo/mappa.js'
import {campo} from '../web/kit/spazio.js'
import {copione} from '../web/voce/negativo/copione.js'
const slug=s=>s.toLowerCase().replace(/ /g,'-')
function duel(fast=false){const r={fast,first:false};start(r);r.t=0;return r}
const step=(r,n=1,dt=.025)=>{for(let i=0;i<n;i++)tick(r,dt,true,10)}
const face=(p,q)=>{p.yaw=Math.atan2(q.x-p.x,q.z-p.z)}

test('la bussola porta la fotografa dal salone alla vasca di sviluppo',()=>{
 const room={f:0,x:4,z:-7.5}
 const route=campo(space,[room],{step:.5})
 const p={...spawn.foto,ramp:null}
 for(let i=0;i<1200;i++){
  const guide=route(p)
  assert.ok(guide)
  if(p.f===room.f&&Math.hypot(p.x-room.x,p.z-room.z)<.5)return
  const dx=guide.target.x-p.x,dz=guide.target.z-p.z,d=Math.hypot(dx,dz)||1
  p.dx=dx/d;p.dz=dz/d;space.move(p,.025)
 }
 assert.fail('La guida si interrompe prima della camera oscura')
})

test('ruoli, rivincita a ruoli scambiati e posizioni di partenza libere',()=>{
 const r=duel(),[F,O]=roles(r)
 assert.equal(r.ps[0].role,'foto');assert.equal(r.pose,12)
 for(const p of [F,O])assert.ok(space.free(p.f,p.x,p.z),p.role)
 start(r);assert.equal(r.ps[1].role,'foto');assert.equal(r.round,2)
 for(const s of guests)assert.ok(!space.blocked({f:s.f,ramp:null},s.x,s.z,.2),'invitato in un muro '+JSON.stringify(s))
})

test('l’ospite resta immobile quando il fotografo lo guarda, si muove alle sue spalle',()=>{
 const r=duel(),[F,O]=roles(r)
 Object.assign(F,{f:1,x:0,z:4,yaw:0});Object.assign(O,{f:1,x:0,z:9,dz:-1,dx:0})
 const z=O.z;step(r,10);assert.equal(O.z,z);assert.ok(O.frozen)
 F.yaw=Math.PI;O.dz=-1;step(r,10);assert.ok(O.z<z);assert.ok(!O.frozen)
})

test('scatto: pose, ricarica, colpo da vicino, inquadrato ma lontano, tre negativi',()=>{
 const r=duel(),[F,O]=roles(r)
 Object.assign(F,{f:1,x:0,z:-5.3});Object.assign(O,{f:1,x:0,z:-1.5});face(F,O)
 input(r,F,{dx:0,dz:0,yaw:F.yaw,shots:1});step(r)
 assert.equal(r.negativi,1);assert.equal(r.pose,11)
 // Grace: the next photo neither counts nor freezes the guest.
 r.t=r.safe-1;input(r,F,{dx:0,dz:0,yaw:F.yaw,shots:2});step(r)
 assert.equal(r.negativi,1);assert.equal(r.pose,10)
 // Cooldown: two requests in a row take one photo.
 r.t=r.safe+.5;input(r,F,{dx:0,dz:0,yaw:F.yaw,shots:3});step(r);input(r,F,{dx:0,dz:0,yaw:F.yaw,shots:4});step(r)
 assert.equal(r.pose,9);assert.equal(r.negativi,2)
 // Far: in the frame but beyond the range.
 r.t=r.safe+2;Object.assign(O,{x:3,z:5});Object.assign(F,{x:3,z:-5.3});face(F,O)
 input(r,F,{dx:0,dz:0,yaw:F.yaw,shots:5});step(r)
 const far=r.events.find(e=>e.kind==='scatto'&&e.shot===5)
 assert.ok(far.inframe&&!far.hit,JSON.stringify(far))
 r.t+=2;Object.assign(O,{z:-1.5});face(F,O);input(r,F,{dx:0,dz:0,yaw:F.yaw,shots:6});step(r)
 assert.equal(r.negativi,3);assert.equal(r.stage,'play')
 r.pose=0;r.rullini=0;step(r,200);assert.equal(r.stage,'play')
 Object.assign(F,{f:0,x:4,z:-7});step(r,100)
 F.f=1;step(r);F.f=0;step(r,100);assert.equal(r.stage,'play')
 step(r,70)
 assert.equal(r.result,'negativi')
})

test('la mano presa alle spalle, poi la protezione; tre mani vincono per l’ospite',()=>{
 const r=duel(),[F,O]=roles(r)
 Object.assign(F,{f:1,x:-1,z:4,yaw:Math.PI});Object.assign(O,{f:1,x:-1,z:4.5})
 step(r);assert.equal(r.mani,1)
 step(r);assert.equal(r.mani,1)
 r.t=r.safe;step(r);assert.equal(r.mani,2)
 // Seen from the front: no hand.
 r.t=r.safe;F.yaw=0;step(r);assert.equal(r.mani,2)
 F.yaw=Math.PI;step(r);assert.equal(r.result,'mani')
})

test('camera oscura: rullino nuovo dopo qualche secondo; pellicola finita',()=>{
 const r=duel(true),[F]=roles(r)
 Object.assign(F,{f:0,x:4,z:-7,ramp:null})
 assert.equal(zona(F),'Camera oscura')
 step(r,200);assert.equal(r.pose,8)
 r.pose=4;step(r,200);assert.equal(r.pose,4);assert.equal(r.rullini,2)
 r.pose=3;step(r,200);assert.equal(r.pose,6);assert.equal(r.rullini,1)
 const e=r.events.find(e=>e.kind==='sviluppo');assert.ok(zones.includes(e.place))
 r.pose=0;r.rullini=0;r.shotAt=r.t-1;step(r);assert.equal(r.result,'pellicola')
})

test('tempo scaduto e pausa',()=>{
 const r=duel(true);r.t=LEN(r);step(r);assert.equal(r.result,'time')
 const q=duel();tick(q,1,false,0);tick(q,1,false,60000);assert.equal(q.result,'cancel')
})

test('lo scalone porta dalla villa alla cantina e ritorno',()=>{
 const p={f:1,ramp:null,x:14.5,z:1.6,dx:0,dz:-1}
 for(let i=0;i<300;i++)space.move(p,.025)
 assert.equal(p.f,0);assert.equal(p.ramp,null);assert.ok(p.z<-4.6)
 p.dz=1
 for(let i=0;i<300;i++)space.move(p,.025)
 assert.equal(p.f,1);assert.ok(Math.abs(space.height(p)-3.2)<1e-9)
})

test('vista: l’ospite fuori vista non lascia il server, i suoni sono solo direzioni',()=>{
 const r=duel(),[F,O]=roles(r),users=[{},{}]
 r.t=10;Object.assign(F,{f:1,x:0,z:-5.3});Object.assign(O,{f:0,x:4,z:-7,ramp:null})
 const fi=r.ps.indexOf(F)
 const v=view(r,users[fi],fi,0)
 assert.equal(v.ps[1-fi],null)
 r.events=[{kind:'step',role:'ospite',x:1,z:-5,f:1,n:1,t:10}]
 const cue=view(r,users[fi],fi,0).events[0]
 assert.deepEqual(Object.keys(cue).sort(),['angle','kind','n','t','volume'])
})

test('ogni zona ha voci e sottotitoli per entrambi i ruoli',()=>{
 const clip=id=>existsSync(new URL('../web/voce/negativo/'+id+'.mp3',import.meta.url))
 for(let f=0;f<floors.length;f++)for(let x=-15.5;x<=15.5;x+=.5)for(let z=-9.5;z<=9.5;z+=.5)
  if(space.free(f,x,z))assert.ok(zones.includes(zona({f,x,z,ramp:null})))
 for(const z of zones)for(const who of ['f','o']){
  const id=who+'-luogo-'+slug(z);assert.ok(copione[id]&&clip(id),'manca '+id)
 }
 for(const id of Object.keys(copione))assert.ok(clip(id),'clip mancante '+id)
 assert.ok(lights.every(l=>l.f===0||l.f===1))
})
