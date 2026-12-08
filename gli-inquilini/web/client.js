import {zone,height,floors,move,sites,noises} from './map.js'
import {world} from './world.js'
import {sound} from './audio.js'
import {routesTo} from './escape-route.js'
import {copione} from './voce/copione.js'
const $=id=>document.getElementById(id)
const write=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s}
const show=(id,on)=>$(id).hidden=!on
const {play,setTheme,stopVoice,say,whisper,tick,onVoice}=sound($('sound')),land=()=>innerWidth>innerHeight
let render
try{render=world($('scene'))}
catch(e){write('status','Scena non disponibile. Verifica WebGL 2 e ricarica la pagina.');$('create').disabled=true;throw e}
const cleartext=location.protocol==='http:'
write('status',cleartext?'Connessione in chiaro · Usa solo un Wi-Fi fidato':'Due persone · Stesso Wi-Fi · Cuffie facoltative')
// The other side of the same night, shown after the match.
const views=['Lui non sa di essere il bambino. Crede di essere venuto a svuotare l’interno 7. Ogni domenica, al telefono, sua madre gli diceva di non tornare mai. Lui pensava che fosse il dolore a parlare.','Per l’assemblea non sei mai uscito dal palazzo. Il bambino del 1994 è ancora qui, e tu sei l’estraneo che ne porta la faccia. Chi ti insegue non ti odia: applica il regolamento. Articolo 7.']
let ws,token,index,r,yaw=0,pitch=0,joy=[0,0],keys=new Set(),retry,lastNet=0,seen=0,caption='',until=0,ghost=0
let me,other,last=0
// Banners: each new message stays in full for a few seconds, then folds away.
// Digits are ignored so a countdown does not count as a new message.
let folds={}
function banner(id,text,now,ms){
 const key=text.replace(/\d+/g,'#'),b=folds[id]??={}
 if(b.key!==key){b.key=key;b.at=now;b.closed=false}
 return !!text&&!b.closed&&now-b.at<ms
}
$('fold').onclick=()=>{
 const b=folds.how??={},now=performance.now()
 if(b.closed||now-b.at>=6000){b.at=now;b.closed=false}else b.closed=true
}
$('noticeClose').onclick=()=>{(folds.notice??={}).closed=true}
let scareAt=-Infinity,shake=0,danger=0,said={},quietSince=0,ambient=15
// Captions always match the clip that is playing.
onVoice((id,seconds)=>{caption=id?'«'+copione[id]+'»':'';until=id?performance.now()+seconds*1000+400:0})
const slug=s=>s.toLowerCase().replace(/ /g,'-')
// Speak once per key, or again after a cooldown in game seconds.
function line(id,priority,key=id,cooldown=Infinity){
 if(r.t-(said[key]??-Infinity)<cooldown)return false
 if(say(id,priority)){said[key]=r.t;quietSince=r.t;return true}
 return false
}
function fx(kind){
 const el=$('fx');el.classList.remove(kind);void el.offsetWidth;el.classList.add(kind)
}
// Warm the route graph before the doors open.
;(window.requestIdleCallback||setTimeout)(()=>routesTo(sites))
function quiet(){
 setTheme(null);stopVoice();scareAt=-Infinity
}
function send(m){if(ws?.readyState===1)ws.send(JSON.stringify(m))}
function reset(msg){
 quiet()
 clearTimeout(retry);const old=ws;ws=null;old?.close()
 if(token&&localStorage.room===JSON.stringify(token))localStorage.removeItem('room')
 show('resume',!!localStorage.room)
 token=r=me=other=null;sessionStorage.removeItem('room')
 show('home',true);show('room',false);show('hud',false);show('menu',true);write('status',msg);stop()
}
function connect(m){
 if(ws)return
 write('status','Collegamento al PC…')
 const s=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host)
 lastNet=performance.now()
 s.onopen=()=>s.send(JSON.stringify(m))
 s.onmessage=e=>{
  if(ws!==s)return
  lastNet=performance.now()
  const data=JSON.parse(e.data)
  if(data.error)return reset(data.error)
  if(data.token){
   token=data;index=data.index;localStorage.room=JSON.stringify(data);sessionStorage.setItem('room',JSON.stringify(data))
   show('home',false);show('room',true);input();return
  }
  state(data)
 }
 s.onclose=e=>{
  if(ws!==s)return
  ws=null;stop();quiet()
  if(!token||e.code===4000)return reset(e.code===4000?'Stanza chiusa o aperta in un’altra scheda.':'PC non raggiungibile. Riprova.')
  write('status','Connessione persa. Riprovo…')
  retry=setTimeout(()=>connect(token),750)
 }
}
$('create').onclick=()=>connect({action:'create',fast:$('mode').selectedIndex===1})
document.querySelector('form').onsubmit=e=>{e.preventDefault();connect({code:document.querySelector('input').value})}
$('ready').onclick=()=>input(true)
$('more').onclick=()=>show('extra',$('extra').hidden)
$('quit').onclick=$('leave').onclick=()=>{
 if(!confirm('Chiudere la stanza per entrambi?'))return
 send({action:'leave'});reset('Sei uscito dalla stanza.')
}
function state(next){
 const old=r;r=next
 const game=r.stage==='play',p=r.ps?.[index],runner=p?.runner
 const changed=old?.stage!==r.stage||r.round!==old?.round
 if(changed){
  quiet()
  stop();show('extra',false);show('menu',!game);show('hud',game)
  write('roomType',(r.fast?'Collaudo · 45 + 45 s':'Duello · 8 + 3 min')+'   /   '+r.code+(cleartext?' · In chiaro':''))
  if(game){
   document.querySelector('.quick-guide[open]')?.close()
   folds={};me=other=null;yaw=p.yaw;pitch=0;until=0;seen=0;ghost=12;said={};quietSince=0;shake=0;ambient=15
  }else if(r.stage==='wait'){
   write('roomTitle','Stanza '+r.code)
   const invite=index===0?'Sul secondo telefono, scegli «Entra con codice» nella home e inserisci '+r.code+'. ':'Sei nella stanza. '
   write('story',invite+'Ruotate i telefoni in orizzontale e toccate entrambi «Sono pronto». Il fuggitivo resiste finché le porte si aprono, poi esce da una porta con l’insegna rossa USCITA seguendo le impronte rosse. Il vicino vince con tre colpi, cioè tre prese, o allo scadere del tempo. Contenuti horror per adulti.')
   write('more','Comandi')
   write('extra','Pollice sinistro per camminare: oltre il primo anello corri, ma fai rumore. Trascina a destra per guardarti intorno. In alto la bussola indica l’uscita più vicina, i metri e il piano. Dopo ogni colpo il fuggitivo è invisibile per 6 s e non può uscire finché non torna visibile. Se resta 20 s nella stessa zona, le lampade di quella zona diventano rosse e una voce dice al vicino dove si trova. Le scale sono in fondo ai corridoi: Scala A a sinistra, Scala B a destra. Sul PC: WASD, Shift per correre, trascina con il mouse.')
  }else{
   const out=r.result==='out',cancel=r.result==='cancel'
   write('roomTitle',cancel?'Duello annullato':out===runner?'Hai vinto':'Hai perso')
   const reason=out?'Il fuggitivo è uscito.':r.result==='caught'?'Terzo colpo. Vince il vicino.':'Tempo scaduto. Vince il vicino.'
   const final=runner?(out?'A casa tua mescoli il latte e batti tre volte il cucchiaino sul bordo della tazza, come faceva lei. Dal corridoio buio qualcuno bussa tre volte. Non hai mai dato a nessuno il tuo nuovo indirizzo.':'L’assemblea approva all’unanimità. Ti consegnano le chiavi dell’interno 7. Sul campanello c’è già il tuo nome, scritto con la grafia di tua madre.'):
    (out?'Un appartamento vuoto va riempito: lo dice il regolamento. Stanotte l’assemblea mette ai voti il tuo nome. Hai già sentito bussare tre volte.':'L’interno 7 è di nuovo abitato. Al bambino lasciano la luce accesa, come piace a lui. Domani ha scuola. Domani ha sempre scuola.')
   write('story',cancel?'Un giocatore è rimasto assente per 60 secondi. Nessun vincitore.':reason+' '+final)
   write('more','Altra prospettiva');write('extra',views[runner?1:0])
   if(!cancel){if(out)play('cup');say(runner?(out?'m-salvo':'m-letto'):(out?'v-perso':'v-vinto'),5)}
  }
 }
 if(!game){
  $('ready').disabled=!!r.ready[index]
  write('ready',r.ready[index]?'Pronto ✓':r.stage==='end'?'Rivincita':'Sono pronto')
  write('status',!land()?'Ruota il telefono per iniziare.':r.ready.length<2?'Aspetto il secondo giocatore…':!r.online?'L’altro giocatore deve rientrare o ruotare il telefono.':r.ready[1-index]?'L’altro giocatore è pronto.':r.stage==='end'?'Alla rivincita si scambiano i ruoli.':'Siete in due. I ruoli saranno sorteggiati.')
  return
 }
 if(r.wait||document.hidden||!land()){
  if(old&&!old.wait)quiet()
  stop();return
 }
 if(r.t<0)return
 setTheme(r.exits.length?'fuga':'carillon')
 const continuous=!changed&&old&&!old.wait&&r.t-old.t<.75
 const caught=continuous&&r.hits>old.hits
 const firstAppearance=continuous&&old.t<24&&r.t>=24
 const scare=(caught||firstAppearance)&&r.t-scareAt>8
 if(scare){scareAt=r.t;play('scare')}
 if(caught){
  play('knock')
  if(!scare)play('hit')
  shake=1;fx('flash')
  if(r.hits<3)line((runner?'m-presa':'v-presa')+r.hits,4,'presa'+r.hits)
 }
 if(scare)fx('glitch')
 director(old,p,runner)
 if(r.t>=ghost){noise('step',Math.random()*6,.52);ghost=r.t+12+Math.random()*19}
 for(const e of r.events){
  if(e.n<=seen)continue
  seen=e.n
  if(r.t-e.t>.7)continue
  if(e.kind==='hint'){
   if(runner)line('m-fermo',2,'fermo',40)
   else{play('bell');line('v-luogo-'+slug(e.place)+'-'+e.f,3,'hint',8)}
   continue
  }
  if(!runner&&e.runner&&e.kind==='step'&&e.volume>=.55)line('v-passi',2,'passi',30)
  if(e.kind==='door')continue
  if(e.runner===runner)play(e.kind,0,.45)
  else noise(e.kind,e.angle-yaw,e.volume)
 }
}
const OPEN=r=>r.fast?45:480,END=r=>r.fast?90:660
// Voice director: every line answers something happening right now.
function director(old,p,runner){
 if(!said.start)line(runner?'m-inizio':'v-inizio',2,'start')
 const open=!!r.exits.length
 if(!open&&runner&&OPEN(r)-r.t<=30)line('m-presto',2)
 if(open&&!old?.exits?.length){
  play('bell')
  const g=routesTo(r.exits)(p)
  if(runner){line('m-aperte',3);line('m-uscita'+(g?.exit.id??r.exits[0].id),3)}
  else{line('v-aperte',3);for(const e of r.exits)line('v-uscita'+e.id,3)}
 }
 if(open&&!r.fast&&END(r)-r.t<=60)line(runner?'m-ultimo':'v-ultimo',3,'ultimo')
 if(runner){
  const q=r.ps[1-index]
  const d=q?Math.hypot(q.x-p.x,q.z-p.z,(q.f-p.f)*6):r.near
  if(d!=null&&d<7&&r.t>=r.safe&&line(said.alt?'m-vicino':'m-vicino2',2,'vicino',22))said.alt=!said.alt
  if(open&&r.safe>r.t&&r.exits.some(e=>e.f===p.f&&Math.hypot(p.x-e.x,p.z-e.z)<2.6))line('m-invisibile',3,'invisibile',15)
  if(!open&&r.t-quietSince>38&&r.t>20)line('m-chiama'+(1+Math.floor(Math.random()*3)),1,'chiama',38)
 }else if(!open&&r.t-quietSince>40&&r.t>25)line('v-colpi',1,'colpi',60)
 // The building makes its own noises: the phone in flat 7, the porter's TV, knocks behind the bricks.
 if(r.t>=ambient){
  ambient=r.t+18+Math.random()*17
  const near=noises.filter(n=>n.f===p.f&&Math.hypot(n.x-p.x,n.z-p.z)<14)
  const n=near[Math.floor(Math.random()*near.length)]
  if(n)play(n.kind,Math.atan2(n.x-p.x,n.z-p.z)-yaw,Math.max(.25,1-Math.hypot(n.x-p.x,n.z-p.z)/14))
 }
}
function noise(kind,a,v){
 play(kind,a,v)
 const el=document.createElement('i')
 el.style.cssText='left:'+(50+45*Math.sin(a))+'%;top:'+(50-35*Math.cos(a))+'%;transform:translate(-50%,-50%) rotate('+a+'rad)'
 $('cue').append(el);setTimeout(()=>el.remove(),900)
}
const pad=$('pad'),look=$('look')
let finger,eye,X,Y
function center(){joy=[0,0];finger=null;$('knob').style.transform=''}
function stop(){center();eye=null;keys.clear()}
pad.onpointerdown=e=>{finger=e.pointerId;pad.setPointerCapture(finger);pad.onpointermove(e)}
pad.onpointermove=e=>{
 if(e.pointerId!==finger)return
 const b=pad.getBoundingClientRect(),s=b.width/2,x=(e.clientX-b.left)/s-1,z=1-(e.clientY-b.top)/s
 const d=Math.max(1,Math.hypot(x,z));joy=[x/d,z/d]
 $('knob').style.transform='translate('+joy[0]*s+'px,'+-joy[1]*s+'px)'
}
pad.onlostpointercapture=center
look.onpointerdown=e=>{eye=e.pointerId;look.setPointerCapture(eye);X=e.clientX;Y=e.clientY}
look.onpointermove=e=>{
 if(e.pointerId!==eye)return
 yaw+=(e.clientX-X)*.007;pitch=Math.max(-1,Math.min(1,pitch+(e.clientY-Y)*.005))
 X=e.clientX;Y=e.clientY
}
look.onlostpointercapture=()=>eye=null
addEventListener('keydown',e=>keys.add(e.code))
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',stop)
document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet();stop();input()})
function direction(){
 let [x,z]=joy
 if(keys.size){
  x=+keys.has('KeyD')-keys.has('KeyA');z=+keys.has('KeyW')-keys.has('KeyS')
  const k=(keys.has('ShiftLeft')?1:.56)/Math.max(1,Math.hypot(x,z));x*=k;z*=k
 }
 return {dx:x*Math.cos(yaw)+z*Math.sin(yaw),dz:z*Math.cos(yaw)-x*Math.sin(yaw)}
}
function input(ready=false){
 if(!token||!ws)return
 const active=land()&&!document.hidden
 send({active,ready,round:r?.round,yaw,...(active&&r?.stage==='play'&&!r.wait?direction():{dx:0,dz:0})})
}
setInterval(()=>{
 if(ws&&performance.now()-lastNet>3500){
  const s=ws;s.onclose({code:1006});s.close()
 }else input()
},40)
const time=t=>{const n=Math.ceil(t);return [Math.floor(n/60),n%60].map(i=>String(i).padStart(2,'0')).join(':')}
function smooth(prev,p,dt,predict){
 if(!p)return null
 const target={...p}
 if(predict){
  Object.assign(target,direction())
  move(target,.035);move(target,.035)
 }
 target.y=height(target)
 if(prev)for(const k of ['x','y','z'])target[k]=prev[k]+(target[k]-prev[k])*(1-Math.exp(-dt*(predict?26:16)))
 return target
}
let route=null,routeKey=''
const arrow=$('arrow')
// Compass toward the nearest open exit, with metres and the stair to take.
function compass(p,safe){
 const open=!!r.exits.length
 $('guide').classList.toggle('open',open)
 if(!open){
  const left=time(OPEN(r)-Math.max(0,r.t))
  write('goal',p.runner?'Porte chiuse · si aprono tra '+left:'Tre colpi prima che si aprano le porte · '+left)
  write('how',p.runner?'Nasconditi dagli inquilini. Non restare fermo nella stessa zona.':'Ascolta i passi. Le lampade rosse e l’assemblea ti dicono dove si nasconde.')
  arrow.hidden=true;return null
 }
 const key=r.exits.map(e=>e.id).join()
 if(key!==routeKey){routeKey=key;route=routesTo(r.exits)}
 const g=route(me)
 if(!g){write('goal','USCITA');write('how','Torna nel corridoio');arrow.hidden=true;return null}
 const t=g.target,angle=Math.atan2(t.x-me.x,t.z-me.z)-yaw,a=Math.atan2(Math.sin(angle),Math.cos(angle))
 arrow.hidden=false;arrow.style.transform='rotate('+a+'rad)'
 const e=g.exit
 write('goal',(p.runner?'USCITA':'Uscita da sorvegliare')+' · '+g.meters+' m')
 write('how',e.f!==p.f?(e.f>p.f?'Sali':'Scendi')+' al '+floors[e.f]+(g.stair?' · '+g.stair:''):
  p.runner&&safe&&g.meters<4?'Sei invisibile: la porta si apre tra '+Math.ceil(r.safe-r.t)+' s':
  g.meters<4?(p.runner?'Attraversa la porta rossa!':'È qui che deve passare'):'Segui le impronte rosse')
 return p.runner?g.path:null
}
function frame(now){
 const dt=(now-last)/1000;last=now
 const game=r?.stage==='play'
 let scareAge=null,trail=null
 shake=Math.max(0,shake-dt*1.6)
 if(game){
  const p=r.ps[index],q=r.ps[1-index],open=!!r.exits.length
  const safe=r.safe>r.t&&r.t>=0
  const lost=!ws||now-lastNet>1550
  const brief=p.runner?'Sei il fuggitivo\nResisti finché le porte si aprono ('+time(OPEN(r))+').\nPoi segui le impronte rosse fino all’insegna USCITA.':'Sei il vicino\nTre colpi, tre prese, prima che esca. Articolo 7.\nLampade rosse e voci ti dicono dove si nasconde.'
  const overlay=!land()?'Ruota il telefono in orizzontale':lost?'Connessione persa · Riconnessione…':r.wait?'Partita in pausa · '+r.wait+' s\nIn attesa dell’altro giocatore':r.t<0?brief+'\n'+Math.ceil(-r.t):''
  if(lost||!land())setTheme(null)
  if(!overlay&&r.t-scareAt<.64)scareAge=r.t-scareAt
  show('overlay',!!overlay);write('overlay',overlay)
  if(overlay)stop()
  me=smooth(me,p,dt,!overlay);other=smooth(other,q,dt,false)
  write('place',zone(p)+' · '+floors[p.f]+(p.ramp?' ↔ '+floors[p.f+1]:''))
  write('clock',(r.fast?'Test · ':'')+(open?'Fuga ':'Porte tra ')+time((open?END(r):OPEN(r))-Math.max(0,r.t)))
  write('hits','Colpi '+'●'.repeat(r.hits)+'○'.repeat(3-r.hits))
  const hint=r.events.find(e=>e.kind==='hint')
  $('notice').classList.toggle('hint',!safe&&!!hint)
  const notice=safe?(p.runner?'Invisibile':'Fuggitivo invisibile')+' · '+Math.ceil(r.safe-r.t)+' s':hint?(p.runner?'Le lampade ti hanno visto: muoviti':'Lampade rosse · '+hint.place+' · '+floors[hint.f]):''
  write('noticeText',notice);show('notice',banner('notice',notice,now,7000))
  write('caption',now<until?caption:'')
  const running=Math.hypot(...Object.values(direction()))>.59
  $('feet').style.visibility=running?'visible':'hidden'
  if(!overlay&&me)trail=compass(p,safe)
  const full=!overlay&&banner('how',$('how').textContent,now,6000)
  show('how',full);$('guide').classList.toggle('folded',!full)
  const fold=$('fold');fold.textContent=full?'×':'i'
  fold.setAttribute('aria-expanded',full);fold.setAttribute('aria-label',full?'Nascondi dettagli':'Mostra dettagli')
  // Danger rises as the two players close in: heartbeat, vignette, torch sputter.
  const d=me&&other?Math.hypot(other.x-me.x,other.z-me.z,(other.f-me.f)*6):r.near??99
  danger+=((overlay?0:Math.max(0,Math.min(1,(9-d)/7))*(p.runner?1:.55))-danger)*Math.min(1,dt*3)
  tick(danger,running&&p.runner)
 }else danger=0
 if(r?.stage==='end')r.compare=$('extra').hidden?null:r.ps[index].runner?'child':'adult'
 const out=render(now,me,other,yaw,pitch,r,game,scareAge,{trail,danger,shake})
 if(out?.apparition){whisper(undefined,.55);fx('glitch')}
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
show('resume',!!localStorage.room)
$('resume').onclick=()=>{
 if(ws||!localStorage.room)return
 try{token=JSON.parse(localStorage.room);connect(token)}
 catch{localStorage.removeItem('room');show('resume',false)}
}
const intent=location.hash.slice(1)
if(intent)history.replaceState(null,'',location.pathname)
// A damaged saved session must not leave the buttons disabled.
let saved=null
try{saved=JSON.parse(sessionStorage.room||localStorage.room||'null')}
catch{sessionStorage.removeItem('room');localStorage.removeItem('room');show('resume',false)}
if(saved?.token&&(intent==='resume'||intent===saved.code||(!intent&&sessionStorage.room))){
 token=saved;connect(token)
}else if(/^\d{6}$/.test(intent)){
 document.querySelector('input').value=intent
 connect({code:intent})
}
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
$('create').disabled=false
document.querySelector('form button').disabled=false
