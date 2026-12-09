import test from 'node:test'
import assert from 'node:assert/strict'
import {routesTo} from '../web/inquilini/fuga.js'
import {sites,move} from '../web/inquilini/mappa.js'

// Following the guidance from both spawn points must reach every exit.
test('la guida porta a ogni uscita da entrambi i punti di partenza',()=>{
 for(const exit of sites)for(const x of [-8,8]){
  const route=routesTo([exit])
  const p={x,z:-2,f:1,ramp:false,runner:true,dx:0,dz:0}
  let out=false,first=route(p)
  assert.ok(first&&first.path.length>0&&first.meters>0)
  if(exit.f!==p.f)assert.ok(first.stair)
  for(let i=0;i<4000&&!out;i++){
   const g=route(p)
   assert.ok(g,'percorso perso a '+JSON.stringify(p))
   const dx=g.target.x-p.x,dz=g.target.z-p.z,d=Math.hypot(dx,dz)||1
   p.dx=dx/d;p.dz=dz/d
   out=move(p,.025,[exit])
  }
  assert.ok(out,'uscita '+exit.id+' non raggiunta da x='+x)
 }
})
