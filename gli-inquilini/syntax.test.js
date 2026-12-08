import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

// Browser modules are not imported by the other tests: at least make sure every file parses.
test('ogni file JavaScript del gioco è sintatticamente valido',()=>{
 const files=[...readdirSync('.').filter(f=>f.endsWith('.js')),...readdirSync('web',{recursive:true}).filter(f=>f.endsWith('.js')).map(f=>'web/'+f.replaceAll('\\','/'))]
 assert.ok(files.includes('web/world.js'))
 for(const file of files)execFileSync(process.execPath,['--check',file],{stdio:'pipe'})
})
