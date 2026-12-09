import test from 'node:test'
import assert from 'node:assert/strict'
import {tar,zip} from './archive.mjs'

const file={name:'prova',mode:0o644,data:Buffer.from('ok')}

test('ZIP limita le date al calendario DOS sia nel file sia nella directory centrale',()=>{
 for(const [input,expected] of [
  [new Date(0),new Date(Date.UTC(1980,0,1))],
  [new Date(Date.UTC(2200,0,1)),new Date(Date.UTC(2107,11,31,23,59,58))]
 ]){
  assert.deepEqual(zip([file],input),zip([file],expected))
 }
})

test('ustar conserva i percorsi UTF-8 rappresentabili e rifiuta i prefissi troppo lunghi',()=>{
 const prefix='è'.repeat(77)
 const suffix='a'.repeat(99)
 const archive=tar([{...file,name:prefix+'/'+suffix}],new Date(0))
 const field=(start,length)=>archive.subarray(start,start+length).toString().replace(/\0+$/,'')
 assert.equal(field(345,155)+'/'+field(0,100),prefix+'/'+suffix)
 assert.throws(()=>tar([{...file,name:'è'.repeat(80)+'/file'}],new Date(0)),/Percorso troppo lungo/)
})
