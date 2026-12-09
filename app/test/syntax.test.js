import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'

const root=fileURLToPath(new URL('..',import.meta.url))
// Browser modules are not imported by the other tests: at least make sure every file parses.
test('ogni file JavaScript del gioco è sintatticamente valido',()=>{
 const files=[...readdirSync(root).filter(f=>f.endsWith('.js')),...readdirSync(join(root,'web'),{recursive:true}).filter(f=>f.endsWith('.js')).map(f=>join('web',f))]
 assert.ok(files.includes(join('web','inquilini','scena.js')))
 for(const file of files)execFileSync(process.execPath,['--check',join(root,file)],{stdio:'pipe'})
})
