// Builds the installers of «Gli inquilini» with the official Node runtime inside.
//   node tools/dist/build.mjs [--only=win,mac,linux] [--node=v26.14.0]
// Output in dist/ at the repository root; downloads are cached in dist/.cache.
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {cp,mkdir,mkdtemp,readFile,readdir,rm,stat,writeFile} from 'node:fs/promises'
import {join,relative,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {ar,tarGz,zip} from './archive.mjs'

const here=fileURLToPath(new URL('.',import.meta.url))
const root=join(here,'..','..')
const game=join(root,'gli-inquilini')
const out=join(root,'dist')
const cache=join(out,'.cache')
const args=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('=')))
const pkg=JSON.parse(await readFile(join(game,'package.json'),'utf8'))
const version=pkg.version
// Pinned for repeatable builds: change it here (or with --node=) when a new LTS is out.
const NODE=args.node??'v26.14.0'
const targets=(args.only??'win,mac,linux').split(',')
const epoch=process.env.SOURCE_DATE_EPOCH
const mtime=new Date(epoch===undefined?Date.UTC(2026,0,1):Number(epoch)*1000)
if(epoch!==undefined&&(!/^\d+$/.test(epoch)||!Number.isFinite(mtime.getTime())))
 throw Error('SOURCE_DATE_EPOCH deve essere un numero di secondi intero e valido.')
const TITLE='Gli inquilini'
const ID='gli-inquilini'

// Files the server reads at runtime: tests, previews and dev tools stay out.
const APP_FILES=['server.js','rules.js','monitor.html','package.json','web']
// babylonjs ships 113 MB; the server only serves babylon.js.
const KEEP={babylonjs:['package.json','babylon.js','license.md','NOTICE.md']}

const log=msg=>console.log('· '+msg)

async function walk(dir,base=dir){
 const list=[]
 for(const d of await readdir(dir,{withFileTypes:true})){
  const p=join(dir,d.name)
  if(d.isDirectory())list.push(...await walk(p,base))
  else list.push(relative(base,p).split(sep).join('/'))
 }
 return list.sort()
}

// Production dependencies from the lockfile, copied from node_modules (no npm, no network).
async function stageApp(dir){
 await rm(dir,{recursive:true,force:true})
 await mkdir(dir,{recursive:true})
 for(const f of APP_FILES)await cp(join(game,f),join(dir,f),{recursive:true})
 const lock=JSON.parse(await readFile(join(game,'package-lock.json'),'utf8'))
 for(const [key,info] of Object.entries(lock.packages)){
  if(!key||info.dev||key.split('node_modules/').length>2)continue
  const src=join(game,key)
  const installed=JSON.parse(await readFile(join(src,'package.json'),'utf8').catch(()=>'{}'))
  if(installed.version!==info.version)
   throw Error(`${key}: installato ${installed.version??'nulla'}, il lockfile vuole ${info.version}. Esegui npm ci in gli-inquilini.`)
  const name=key.slice('node_modules/'.length)
  if(KEEP[name]){
   for(const f of KEEP[name])await cp(join(src,f),join(dir,key,f))
  }else await cp(src,join(dir,key),{recursive:true})
 }
 const size=(await Promise.all((await walk(dir)).map(f=>stat(join(dir,f)).then(s=>s.size)))).reduce((a,b)=>a+b,0)
 log(`app pronta: ${(size/1048576).toFixed(1)} MB`)
}

async function download(url,file){
 if(existsSync(file))return readFile(file)
 log('scarico '+url)
 const res=await fetch(url)
 if(!res.ok)throw Error(`${url}: HTTP ${res.status}`)
 const data=Buffer.from(await res.arrayBuffer())
 await mkdir(join(file,'..'),{recursive:true})
 await writeFile(file,data)
 return data
}

// Official Node binary for one platform, verified against SHASUMS256.txt.
async function node(platform){
 const ext=platform.startsWith('win')?'zip':'tar.gz'
 const name=`node-${NODE}-${platform}`
 const base=`https://nodejs.org/dist/${NODE}/`
 const sums=(await download(base+'SHASUMS256.txt',join(cache,NODE,'SHASUMS256.txt'))).toString()
 const file=`${name}.${ext}`
 const expected=sums.split('\n').find(l=>l.endsWith('  '+file))?.split(' ')[0]
 if(!expected)throw Error(file+' non è in SHASUMS256.txt')
 const archive=join(cache,NODE,file)
 const data=await download(base+file,archive)
 const actual=createHash('sha256').update(data).digest('hex')
 if(actual!==expected){
  await rm(archive)
  throw Error(`${file}: SHA-256 errato (${actual}), atteso ${expected}`)
 }
 const binary=platform.startsWith('win')?`${name}/node.exe`:`${name}/bin/node`
 // Only the archive was verified. Extract both files afresh, including on a cache hit.
 const dir=await mkdtemp(join(cache,NODE,'extract-'))
 try{
  // Windows bundles bsdtar, which also reads zip; GNU tar from Git Bash would not.
  const tool=process.platform==='win32'?join(process.env.SystemRoot??'C:\\Windows','System32','tar.exe'):'tar'
  execFileSync(tool,['-xf',archive,'-C',dir,binary,`${name}/LICENSE`],{stdio:'inherit'})
  return {binary:await readFile(join(dir,binary)),license:await readFile(join(dir,name,'LICENSE'))}
 }finally{await rm(dir,{recursive:true,force:true})}
}

// Archive entries of a staged folder under a prefix, with executable bits where needed.
async function entries(dir,prefix,exec=new Set()){
 const files=await walk(dir)
 const dirs=new Set()
 for(const f of files){
  const parts=(prefix+f).split('/')
  for(let i=1;i<parts.length;i++)dirs.add(parts.slice(0,i).join('/')+'/')
 }
 return [
  ...[...dirs].sort().map(name=>({name,mode:0o755})),
  ...await Promise.all(files.map(async f=>({name:prefix+f,mode:exec.has(f)?0o755:0o644,data:await readFile(join(dir,f))})))
 ]
}

const lf=s=>s.replace(/^\n/,'').replace(/\r\n/g,'\n')
const crlf=s=>lf(s).replace(/\n/g,'\r\n')

const UNIX_LAUNCHER=lf(`
#!/bin/sh
# Avvia il server di Gli inquilini e apre la pagina /pc nel browser.
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd) || exit 1
cd "$DIR/app" || exit 1
exec "$DIR/runtime/node" server.js --open
`)

async function buildWindows(){
 const stage=join(out,'stage','win-x64')
 await stageApp(join(stage,'app'))
 const {binary,license}=await node('win-x64')
 await mkdir(join(stage,'app','runtime'),{recursive:true})
 await writeFile(join(stage,'app','runtime','node.exe'),binary)
 await writeFile(join(stage,'app','runtime','LICENSE-node.txt'),license)
 await writeFile(join(stage,'app','Gli inquilini.cmd'),crlf(`
@echo off
setlocal DisableDelayedExpansion
title Gli inquilini - Server locale
cd /d "%~dp0" || goto errore
"%~dp0runtime\\node.exe" server.js --open
if errorlevel 1 goto errore
exit /b 0

:errore
echo Impossibile avviare Gli inquilini.
pause
exit /b 1
`))
 const iscc=[process.env.ISCC,join(process.env['ProgramFiles(x86)']??'','Inno Setup 6','ISCC.exe'),join(process.env.ProgramFiles??'','Inno Setup 6','ISCC.exe')]
  .find(p=>p&&existsSync(p))
 if(process.platform!=='win32'||!iscc){
  log('Windows saltato: serve Inno Setup 6 su Windows (o la variabile ISCC).')
  return
 }
 const name=`GliInquilini-${version}-win-x64-setup`
 execFileSync(iscc,['/Q',`/DAppVersion=${version}`,`/DStageDir=${join(stage,'app')}`,`/DOutputDir=${out}`,`/DOutputName=${name}`,join(here,'windows.iss')],{stdio:'inherit'})
 // Optional signing hook, e.g. SIGN_CMD="signtool sign /fd SHA256 /a"
 if(process.env.SIGN_CMD)execFileSync(process.env.SIGN_CMD+` "${join(out,name+'.exe')}"`,{stdio:'inherit',shell:true})
 log('creato dist/'+name+'.exe')
}

const plist=lf(`
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
 <key>CFBundleName</key><string>${TITLE}</string>
 <key>CFBundleDisplayName</key><string>${TITLE}</string>
 <key>CFBundleIdentifier</key><string>local.familygame.${ID}</string>
 <key>CFBundleVersion</key><string>${version}</string>
 <key>CFBundleShortVersionString</key><string>${version}</string>
 <key>CFBundlePackageType</key><string>APPL</string>
 <key>CFBundleExecutable</key><string>${ID}</string>
 <key>LSMinimumSystemVersion</key><string>13.5</string>
 <key>NSHighResolutionCapable</key><true/>
</dict>
</plist>
`)

async function buildMac(arch){
 const stage=join(out,'stage','mac-'+arch)
 const res=join(stage,`${TITLE}.app`,'Contents','Resources')
 await rm(stage,{recursive:true,force:true})
 await stageApp(join(res,'app'))
 const {binary,license}=await node('darwin-'+arch)
 await mkdir(join(res,'runtime'),{recursive:true})
 await writeFile(join(res,'runtime','node'),binary)
 await writeFile(join(res,'runtime','LICENSE-node.txt'),license)
 await writeFile(join(res,'Avvia Gli inquilini.command'),lf(`
#!/bin/sh
# Finestra del Terminale con il server: Ctrl+C o chiudere la finestra lo ferma.
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd) || exit 1
cd "$DIR/app" || exit 1
exec "$DIR/runtime/node" server.js --open
`))
 await mkdir(join(stage,`${TITLE}.app`,'Contents','MacOS'),{recursive:true})
 // The app opens a Terminal window with the server, like the console on Windows.
 await writeFile(join(stage,`${TITLE}.app`,'Contents','MacOS',ID),lf(`
#!/bin/sh
RES=$(CDPATH= cd -- "$(dirname -- "$0")/../Resources" && pwd) || exit 1
open -a Terminal "$RES/Avvia Gli inquilini.command" && exit 0
cd "$RES/app" && exec "$RES/runtime/node" server.js --open
`))
 await writeFile(join(stage,`${TITLE}.app`,'Contents','Info.plist'),plist)
 await writeFile(join(stage,'LEGGIMI.txt'),lf(`
${TITLE} ${version} per macOS (${arch==='arm64'?'Apple Silicon':'Intel'})

1. Trascina "${TITLE}.app" nella cartella Applicazioni.
2. L'app non è firmata: la prima volta macOS la blocca. Apri Impostazioni di
   Sistema > Privacy e sicurezza e premi "Apri comunque", oppure nel Terminale:
     xattr -dr com.apple.quarantine "/Applications/${TITLE}.app"
3. Avvia l'app: si apre il Terminale con il server e il browser con il QR.
   Per chiudere il gioco premi Ctrl+C o chiudi la finestra del Terminale.
`))
 const exec=new Set([`${TITLE}.app/Contents/MacOS/${ID}`,`${TITLE}.app/Contents/Resources/runtime/node`,`${TITLE}.app/Contents/Resources/Avvia Gli inquilini.command`])
 const name=`GliInquilini-${version}-macos-${arch}.zip`
 await writeFile(join(out,name),zip(await entries(stage,'',exec),mtime))
 log('creato dist/'+name)
}

async function buildLinux(){
 const top=`${ID}-${version}-linux-x64`
 const stage=join(out,'stage','linux-x64')
 const dir=join(stage,top)
 await rm(stage,{recursive:true,force:true})
 await stageApp(join(dir,'app'))
 const {binary,license}=await node('linux-x64')
 await mkdir(join(dir,'runtime'),{recursive:true})
 await writeFile(join(dir,'runtime','node'),binary)
 await writeFile(join(dir,'runtime','LICENSE-node.txt'),license)
 await writeFile(join(dir,ID),UNIX_LAUNCHER)
 const desktop=exec=>lf(`
[Desktop Entry]
Type=Application
Name=${TITLE}
Comment=Duello horror per due telefoni: il PC fa da server
Exec=${exec}
Icon=applications-games
Terminal=true
Categories=Game;
`)
 await writeFile(join(dir,'installa-collegamento.sh'),lf(`
#!/bin/sh
# Crea il collegamento nel menu delle applicazioni dell'utente.
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd) || exit 1
APPS="\${XDG_DATA_HOME:-$HOME/.local/share}/applications"
mkdir -p "$APPS" || exit 1
cat > "$APPS/${ID}.desktop" <<EOF
${desktop('"$DIR/'+ID+'"').trim()}
EOF
chmod +x "$APPS/${ID}.desktop"
echo "Collegamento creato: $APPS/${ID}.desktop"
`))
 const exec=new Set([`${top}/${ID}`,`${top}/runtime/node`,`${top}/installa-collegamento.sh`])
 const tgz=`${top}.tar.gz`
 await writeFile(join(out,tgz),tarGz(await entries(stage,'',exec),mtime))
 log('creato dist/'+tgz)

 // .deb: the same files under /opt, a command in /usr/bin and a menu entry.
 const deb=join(out,'stage','deb')
 await rm(deb,{recursive:true,force:true})
 await cp(join(dir,'app'),join(deb,'opt',ID,'app'),{recursive:true})
 await cp(join(dir,'runtime'),join(deb,'opt',ID,'runtime'),{recursive:true})
 await writeFile(join(deb,'opt',ID,ID),UNIX_LAUNCHER)
 await mkdir(join(deb,'usr','bin'),{recursive:true})
 await writeFile(join(deb,'usr','bin',ID),lf(`
#!/bin/sh
exec /opt/${ID}/${ID} "$@"
`))
 await mkdir(join(deb,'usr','share','applications'),{recursive:true})
 await writeFile(join(deb,'usr','share','applications',ID+'.desktop'),desktop(ID))
 const files=await entries(deb,'./',new Set([`opt/${ID}/${ID}`,`opt/${ID}/runtime/node`,`usr/bin/${ID}`]))
 const kb=Math.ceil(files.reduce((a,e)=>a+(e.data?.length??0),0)/1024)
 const md5=files.filter(e=>e.data).map(e=>createHash('md5').update(e.data).digest('hex')+'  '+e.name.slice(2)).join('\n')+'\n'
 const control=lf(`
Package: ${ID}
Version: ${version}
Architecture: amd64
Maintainer: ${TITLE} <${ID}@localhost>
Installed-Size: ${kb}
Recommends: xdg-utils
Section: games
Priority: optional
Description: Duello horror per due telefoni
 Il PC esegue il server e mostra il QR; i telefoni giocano nel browser
 collegati alla stessa rete Wi-Fi. Include il runtime Node.js ${NODE}.
`)
 const controlTar=tarGz([{name:'./',mode:0o755},{name:'./control',mode:0o644,data:Buffer.from(control)},{name:'./md5sums',mode:0o644,data:Buffer.from(md5)}],mtime)
 const debName=`${ID}_${version}_amd64.deb`
 await writeFile(join(out,debName),ar([
  {name:'debian-binary',data:Buffer.from('2.0\n')},
  {name:'control.tar.gz',data:controlTar},
  {name:'data.tar.gz',data:tarGz(files,mtime)},
 ],mtime))
 log('creato dist/'+debName)
}

if(!version)throw Error('Manca "version" in gli-inquilini/package.json.')
await mkdir(out,{recursive:true})
log(`Gli inquilini ${version}, Node ${NODE}, destinazioni: ${targets.join(', ')}`)
for(const t of targets){
 if(t==='win')await buildWindows()
 else if(t==='mac'){await buildMac('arm64');await buildMac('x64')}
 else if(t==='linux')await buildLinux()
 else throw Error('Destinazione sconosciuta: '+t+' (usa win, mac, linux)')
}
// --keep-stage leaves dist/stage for inspection (e.g. starting the Windows launcher before installing).
if(!('keep-stage' in args))await rm(join(out,'stage'),{recursive:true,force:true})
