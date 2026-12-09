import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {zone,zonesOf,sites,floors,walls,props,noises} from '../web/inquilini/mappa.js'
import {copione} from '../web/voce/inquilini/copione.js'
const slug=s=>s.toLowerCase().replace(/ /g,'-')
const clip=id=>existsSync(new URL('../web/voce/inquilini/'+id+'.mp3',import.meta.url))

// The neighbour hears where the fugitive hides: every zone of every storey needs its line.
test('ogni zona e ogni uscita hanno voce e sottotitolo',()=>{
 for(let f=0;f<floors.length;f++)for(const z of zonesOf(f)){
  const id='v-luogo-'+slug(z)+'-'+f
  assert.ok(copione[id],'manca il sottotitolo '+id)
  assert.ok(clip(id),'manca la clip '+id)
 }
 for(const s of sites)for(const who of ['m','v']){
  assert.ok(copione[who+'-uscita'+s.id]&&clip(who+'-uscita'+s.id),'manca '+who+'-uscita'+s.id)
 }
 for(const id of Object.keys(copione))assert.ok(clip(id),'clip mancante: '+id)
})
test('zone() restituisce solo zone dichiarate',()=>{
 for(let f=0;f<floors.length;f++)for(let x=-15.5;x<=15.5;x+=.5)for(let z=-3.5;z<=11.5;z+=.5)
  assert.ok(zonesOf(f).includes(zone({x,z,f})),zone({x,z,f}))
})
test('le sorgenti di rumore stanno dentro il palazzo',()=>{
 for(const n of noises)assert.ok(Math.abs(n.x)<12&&n.z>-4&&n.z<12&&n.f>=0&&n.f<floors.length,JSON.stringify(n))
 // The television is a prop of its own; the others hang on walls.
 assert.ok(props.some(o=>o.kind==='tv'&&o.f===0)&&walls.length>0)
})
