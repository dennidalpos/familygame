import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {start,tick,input,view,LEN,TURN,tide,flooded,roles,PRINT_LIFE} from '../web/marea/regole.js'
import {space,zona,zones,houses,things,stairs,channels,spawn,BOUND} from '../web/marea/mappa.js'
import {campo} from '../web/kit/spazio.js'
import {copione} from '../web/voce/marea/copione.js'
const slug=s=>s.toLowerCase().replace(/ /g,'-')
function duel(fast=false){const r={fast,first:false};start(r);r.t=0;return r}
const step=(r,n=1,dt=.025)=>{for(let i=0;i<n;i++)tick(r,dt,true,10)}

test('partenze libere, ruoli e rivincita a ruoli scambiati',()=>{
 const r=duel(),[G,P]=roles(r)
 assert.equal(r.ps[0].role,'genitore')
 for(const p of [G,P])assert.ok(space.free(0,p.x,p.z),p.role)
 for(const s of things)assert.ok(space.free(0,s.x,s.z,.3),'oggetto irraggiungibile '+s.id)
 start(r);assert.equal(r.ps[1].role,'genitore')
})

test('ogni casa e ogni scaletta si raggiungono dal punto di partenza',()=>{
 for(const target of [...things,...stairs.map(s=>({f:0,x:s.x,z:-1}))]){
  const route=campo(space,[target]),g=route({f:0,x:spawn.genitore.x,z:spawn.genitore.z,ramp:null})
  assert.ok(g&&g.meters>0,'irraggiungibile '+JSON.stringify(target))
 }
})

test('tre oggetti e la scaletta: vince il genitore; senza oggetti la riva non basta',()=>{
 const r=duel(),[G,P]=roles(r)
 Object.assign(G,{x:-6,z:.6,dz:-1,dx:0})
 step(r,40);assert.equal(r.stage,'play');assert.ok(G.z<0)
 for(const s of things.slice(0,3)){Object.assign(G,{x:s.x,z:s.z,dx:0,dz:0});step(r)}
 assert.deepEqual(r.taken,[0,1,2])
 Object.assign(G,{x:-18,z:-1.3,dz:0});step(r);assert.equal(r.stage,'play')
 Object.assign(G,{x:6,z:.6,dz:-1});step(r,40)
 assert.equal(r.result,'riva')
})

test('impronte nella sabbia: ogni 0,6 m, svaniscono, mai nell’acqua né nella nebbia',()=>{
 const r=duel(),[G]=roles(r)
 Object.assign(G,{x:0,z:44,dx:1,dz:0})
 step(r,40);const n=r.prints.length;assert.ok(n>=3,'impronte '+n)
 r.t+=PRINT_LIFE+1;step(r);assert.ok(r.prints.length<n)
 r.safe=r.t+6;r.prints=[];step(r,40);assert.equal(r.prints.length,0)
 r.safe=0;r.flood[2]=r.t+30;Object.assign(G,{x:-2,z:37,dx:1,dz:0});step(r,40)
 assert.ok(G.wet);assert.equal(r.prints.length,0)
})

test('la marea risale dal faro fino alla riva e rallenta',()=>{
 const r=duel(true)
 r.t=TURN(r)-1;assert.ok(tide(r)>BOUND.z1)
 r.t=(TURN(r)+LEN(r))/2;assert.ok(tide(r)>0&&tide(r)<BOUND.z1)
 const [G]=roles(r);Object.assign(G,{x:0,z:tide(r)+5,dx:1,dz:0})
 assert.ok(flooded(r,G))
 const x=G.x;step(r,40);const wet=G.x-x
 Object.assign(G,{z:tide(r)-8,x:0});const y=G.x;step(r,40);assert.ok(G.x-y>wet*1.8)
 r.t=LEN(r);step(r);assert.equal(r.result,'marea')
})

test('la campana allaga il canale più vicino al paese, due volte sole',()=>{
 const r=duel(),[,P]=roles(r)
 Object.assign(P,{x:0,z:20})
 input(r,P,{dx:0,dz:0,yaw:0,bells:1});step(r)
 assert.ok(r.flood[1]>r.t);assert.equal(r.bells,1)
 input(r,P,{dx:0,dz:0,yaw:0,bells:2});input(r,P,{dx:0,dz:0,yaw:0,bells:3});step(r)
 assert.equal(r.bells,0)
})

test('tre prese con la nebbia in mezzo',()=>{
 const r=duel(),[G,P]=roles(r)
 Object.assign(P,{x:G.x,z:G.z+.5});step(r);assert.equal(r.hits,1)
 step(r);assert.equal(r.hits,1)
 r.t=r.safe;step(r);r.t=r.safe;step(r);assert.equal(r.result,'presa')
})

test('vista: il paese legge le impronte vicine, il genitore no; nebbia nasconde',()=>{
 const r=duel(),[G,P]=roles(r),gi=r.ps.indexOf(G),pi=1-gi
 r.t=10;Object.assign(G,{x:-10,z:30});Object.assign(P,{x:-10,z:12})
 r.prints=[{x:-10,z:20,yaw:0,t:9,side:0},{x:10,z:45,yaw:0,t:9,side:1}]
 const v=view(r,{},pi,0);assert.equal(v.prints.length,1);assert.equal(v.ps[gi],null)
 assert.deepEqual(view(r,{},gi,0).prints,[])
 Object.assign(P,{x:-10,z:26});r.safe=r.t+3
 assert.equal(view(r,{},pi,0).ps[gi],null)
})

test('zone, voci e sottotitoli',()=>{
 const clip=id=>existsSync(new URL('../web/voce/marea/'+id+'.mp3',import.meta.url))
 for(let x=-23.5;x<=23.5;x+=.5)for(let z=-5.5;z<=55.5;z+=.5)if(space.free(0,x,z))assert.ok(zones.includes(zona({f:0,x,z})))
 for(const z of zones){const id='p-luogo-'+slug(z);assert.ok(copione[id]&&clip(id),'manca '+id)}
 for(const h of houses)assert.ok(copione['g-cosa'+h.id].includes(h.child))
 for(const id of Object.keys(copione))assert.ok(clip(id),'clip mancante '+id)
 assert.equal(channels.length,3)
})
