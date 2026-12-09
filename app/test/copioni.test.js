import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {giochi} from '../web/kit/giochi.js'

// Every recorded line must be reachable from its story's client: either named in full ('m-inizio')
// or built from a prefix ('m-uscita'+id, (runner?'m-presa':'v-presa')+hits, 'p-luogo-'+slug(place)). A line nobody plays is dead weight.
for(const id of Object.keys(giochi))test(id+': ogni battuta del copione viene riprodotta',async()=>{
 const {copione}=await import('../web/voce/'+id+'/copione.js')
 const src=readFileSync(new URL('../web/'+id+'/client.js',import.meta.url),'utf8')
 // A prefix counts when what follows it is a number or it ends with a dash: 'm-presa'+hits, 'v-luogo-'+slug.
 const prefix=(k,i)=>i>2&&(/^\d+$/.test(k.slice(i))||k[i-1]==='-')&&src.includes("'"+k.slice(0,i)+"'")
 const played=k=>src.includes("'"+k+"'")||[...k].some((_,i)=>prefix(k,i))
 const silent=Object.keys(copione).filter(k=>!played(k))
 assert.deepEqual(silent,[],'battute mai riprodotte in '+id)
})
