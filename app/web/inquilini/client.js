import {zone,height,floors,move,sites,noises,indizi} from './mappa.js'
import {world} from './scena.js'
import {sound} from '../audio.js'
import {routesTo} from './fuga.js'
import {copione} from '../voce/inquilini/copione.js'
import {$,write,show,land,time,fx,cue,banners,guide} from '../kit/hud.js'
import {comandi} from '../kit/comandi.js'
import {stanza} from '../kit/stanza.js'
const {play,setTheme,stopVoice,say,beginRound,tick,onVoice}=sound($('sound'),{captions:copione,dir:'voce/inquilini/',themes:{carillon:'inquilini/carillon.mp3',fuga:'inquilini/fuga.mp3'}})
const c=comandi()
let render
try{render=world($('scene'))}
catch(e){write('status','Scena non disponibile. Verifica WebGL 2 e ricarica la pagina.');$('create').disabled=true;throw e}
// The other side of the same night, shown after the match.
const views=['Lui crede di essere venuto a svuotare l’interno 7 di sua madre. Non ricorda la notte del 1994 in cui lei lo portò via dal palazzo, in pigiama, prima della votazione. Ogni domenica, al telefono, gli diceva di non tornare mai. Lui pensava che fosse il dolore a parlare.','Per l’assemblea non sei mai uscito dal palazzo: nel registro del 1994 il bambino dell’interno 7 risulta ancora residente, e il regolamento non prevede traslochi. Chi ti insegue non ti odia: applica il regolamento. Articolo 7.']
let r,index,seen=0,caption='',until=0,ghost=0
let me,other,last=0
const folds=banners(),folded=guide(folds)
let scareAt=-Infinity,shake=0,danger=0,said={},ambient=15
// Captions always match the clip that is playing.
onVoice((id,seconds)=>{caption=id?'«'+copione[id]+'»':'';until=id?performance.now()+seconds*1000+400:0})
const slug=s=>s.toLowerCase().replace(/ /g,'-')
// Speak once per key, or again after a cooldown in game seconds.
function line(id,priority,key=id,cooldown=Infinity){
 if(r.t-(said[key]??-Infinity)<cooldown)return false
 if(say(id,priority)){said[key]=r.t;return true}
 return false
}
// Lines for the quiet stretches: one at a time, only after 12 s without any voice.
function ambience(list){
 if(performance.now()<until+12000)return
 const next=list.find(([id,at])=>r.t>=at&&said[id]==null)
 if(next)line(next[0],1)
}
// Warm the route graph before the doors open.
;(window.requestIdleCallback||setTimeout)(()=>routesTo(sites))
function quiet(){
 setTheme(null);stopVoice();scareAt=-Infinity
}
const room=stanza('inquilini',{quiet,stop:()=>c.stop(),state,payload:()=>({yaw:c.yaw,...c.direction()}),idle:()=>({dx:0,dz:0,yaw:c.yaw}),reset:()=>{r=me=other=null}})
function state(next,old,changed){
 r=next;index=room.index
 const game=r.stage==='play',p=r.ps?.[index],runner=p?.runner
 if(changed){
  write('roomType',(r.fast?'Collaudo · 45 + 45 s':'Duello · 8 + 3 min')+'   /   '+r.code+(room.cleartext?' · In chiaro':''))
  if(game){
   beginRound(r.code,r.round,index)
   folds.reset();me=other=null;c.yaw=p.yaw;c.pitch=0;until=0;seen=0;ghost=12;said={};shake=0;ambient=15
  }else if(r.stage==='wait'){
   const invite=index===0?'Sul secondo telefono, scegli «Entra con codice» nella home e inserisci '+r.code+'. ':'Sei nella stanza. '
   write('story',invite+'Ruotate i telefoni in orizzontale e toccate entrambi «Sono pronto». Il telefono dell’interno 7 squilla. Rispondi e raggiungi il registro in guardiola per aprire le uscite prima che finisca l’assemblea. Il vicino vince con tre colpi, cioè tre prese, o allo scadere del tempo. Contenuti horror per adulti.')
   write('more','Comandi')
   write('extra','Pollice sinistro per camminare: oltre il primo anello corri, ma fai rumore. Trascina a destra per guardarti intorno. In alto la bussola indica l’uscita più vicina, i metri e il piano. Dopo ogni colpo il fuggitivo è invisibile per 6 s e non può uscire finché non torna visibile. Se resta 20 s nella stessa zona, le lampade di quella zona diventano rosse e una voce dice al vicino dove si trova. Le scale sono in fondo ai corridoi: Scala A a sinistra, Scala B a destra. Sul PC: WASD, Shift per correre, trascina con il mouse.')
  }else{
   const out=r.result==='out',cancel=r.result==='cancel'
   write('roomTitle',cancel?'Duello annullato':out===runner?'Hai vinto':'Hai perso')
   const reason=out?'Il fuggitivo è uscito.':r.result==='caught'?'Terzo colpo. Vince il vicino.':'Tempo scaduto. Vince il vicino.'
   const final=runner?(out?'Dalla strada senti il telefono squillare un’ultima volta. Alla finestra del sette tua madre posa la cornetta e spegne la luce.':'L’assemblea approva all’unanimità. Ti consegnano le chiavi dell’interno 7. Sul campanello c’è già il tuo nome, scritto con la grafia di tua madre.'):
    (out?'Un appartamento vuoto va riempito: lo dice il regolamento. Stanotte l’assemblea mette ai voti il tuo nome. Hai già sentito bussare tre volte.':'L’interno 7 è di nuovo abitato. Al bambino lasciano la luce accesa, come piace a lui. Domani ha scuola. Domani ha sempre scuola.')
   write('story',cancel?'Un giocatore è rimasto assente per 60 secondi. Nessun vincitore.':reason+' '+final)
   write('more','Altra prospettiva');write('extra',views[runner?1:0])
   if(!cancel){if(out)play('cup');say(runner?(out?'m-salvo':'m-letto'):(out?'v-perso':'v-vinto'),5)}
  }
 }
 if(!game)return
 if(r.wait||document.hidden||!land()){
  if(old&&!old.wait)quiet()
  c.stop();return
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
  else noise(e.kind,e.angle-c.yaw,e.volume)
 }
}
const OPEN=r=>r.fast?45:480,END=r=>r.fast?90:660
// Voice director: every line answers something happening right now.
function director(old,p,runner){
 if(r.t<6&&!said.start)line(runner?'m-inizio':'v-inizio',2,'start')
 const open=!!r.exits.length
 if(!open&&runner&&r.registro<2&&OPEN(r)-r.t<=15)line('m-presto',2)
 if(open&&!old?.exits?.length){
  play('bell')
  // The lock clicks (only when the name was crossed out), then the nearest exit: queued one after the other.
  const g=routesTo(r.exits)(p),exit=g?.exit.id??r.exits[0].id
  if(runner){if(r.registro===2)line('m-aperte',4);line('m-uscita'+exit,4)}
  else{line('v-aperte',4);line('v-uscita'+exit,4)}
 }
 if(open&&!r.fast&&END(r)-r.t<=60)line(runner?'m-ultimo':'v-ultimo',3,'ultimo')
 if(runner){
  const q=r.ps[1-index]
  const d=q?Math.hypot(q.x-p.x,q.z-p.z,(q.f-p.f)*6):r.near
  if(d!=null&&d<7&&r.t>=r.safe&&line(said.alt?'m-vicino':'m-vicino2',2,'vicino',22))said.alt=!said.alt
  if(open&&r.safe>r.t&&r.exits.some(e=>e.f===p.f&&Math.hypot(p.x-e.x,p.z-e.z)<2.6))line('m-invisibile',3,'invisibile',15)
 }
 if(!open&&r.registro===1)line(runner?'m-chiama1':'v-colpi',3)
 if(runner)ambience([['m-chiama2',60],['m-chiama3',200]])
 // The building makes its own noises: the phone in flat 7, the porter's TV, knocks behind the bricks.
 if(r.t>=ambient){
  ambient=r.t+18+Math.random()*17
  const near=noises.filter(n=>n.f===p.f&&Math.hypot(n.x-p.x,n.z-p.z)<14)
  const n=near[Math.floor(Math.random()*near.length)]
  if(n&&(n.kind!=='phone'||r.registro===0))play(n.kind,Math.atan2(n.x-p.x,n.z-p.z)-c.yaw,Math.max(.25,1-Math.hypot(n.x-p.x,n.z-p.z)/14))
 }
}
function noise(kind,a,v){play(kind,a,v);cue(a)}
function smooth(prev,p,dt,predict){
 if(!p)return null
 const target={...p}
 if(predict){
  Object.assign(target,c.direction())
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
  write('goal',p.runner?(r.registro?'Cancella il tuo nome':'Rispondi al telefono'):(r.registro?'Proteggi il registro':'Trova il fuggitivo'))
  write('how',p.runner?(r.registro?'Guardiola, piano terra. Il registro apre le uscite.':'Interno 7, primo piano. Il telefono è nella stanza di tua madre.'):
   (r.registro?'Guardiola, piano terra. Se cancella il suo nome, le uscite si aprono.':'Va all’interno 7, primo piano: il telefono squilla per lui.'))
  if(!p.runner){arrow.hidden=true;return null}
  const key='indizio'+r.registro
  if(key!==routeKey){routeKey=key;route=routesTo([indizi[r.registro]])}
  const g=route(me)
  arrow.hidden=!g
  if(g)arrow.style.transform='rotate('+(Math.atan2(g.target.x-me.x,g.target.z-me.z)-c.yaw)+'rad)'
  return null
 }
 const key=r.exits.map(e=>e.id).join()
 if(key!==routeKey){routeKey=key;route=routesTo(r.exits)}
 const g=route(me)
 if(!g){write('goal','USCITA');write('how','Torna nel corridoio');arrow.hidden=true;return null}
 const t=g.target,angle=Math.atan2(t.x-me.x,t.z-me.z)-c.yaw,a=Math.atan2(Math.sin(angle),Math.cos(angle))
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
  const lost=room.lost(now)
  const brief=p.runner?'Sei il fuggitivo\nRispondi al telefono del sette. Cancella il tuo nome in guardiola.\nLe impronte ti guideranno fuori.':'Sei il vicino\nIl suo nome è nel registro. Raggiungilo tre volte prima che esca.'
  const overlay=!land()?'Ruota il telefono in orizzontale':lost?'Connessione persa · Riconnessione…':r.wait?'Partita in pausa · '+r.wait+' s\nIn attesa dell’altro giocatore':r.t<0?brief+'\n'+Math.ceil(-r.t):''
  if(lost||!land())setTheme(null)
  if(!overlay&&r.t-scareAt<.64)scareAge=r.t-scareAt
  show('overlay',!!overlay);write('overlay',overlay)
  if(overlay)c.stop()
  me=smooth(me,p,dt,!overlay);other=smooth(other,q,dt,false)
  write('place',zone(p)+' · '+floors[p.f]+(p.ramp!=null?' ↔ '+floors[p.f+1]:''))
  write('clock',(open?'Fuga ':'Assemblea ')+time((open?END(r):OPEN(r))-Math.max(0,r.t)))
  write('hits','Colpi '+'●'.repeat(r.hits)+'○'.repeat(3-r.hits))
  const hint=r.events.find(e=>e.kind==='hint')
  $('notice').classList.toggle('hint',!safe&&!!hint)
  const notice=safe?(p.runner?'Invisibile':'Fuggitivo invisibile')+' · '+Math.ceil(r.safe-r.t)+' s':hint?(p.runner?'Le lampade ti hanno visto: muoviti':'Lampade rosse · '+hint.place+' · '+floors[hint.f]):''
  write('noticeText',notice);show('notice',folds.open('notice',notice,now,7000))
  write('caption',now<until?caption:'')
  const running=c.running()
  $('feet').style.visibility=running?'visible':'hidden'
  if(!overlay&&me)trail=compass(p,safe)
  folded(now,overlay)
  // Danger rises as the two players close in: heartbeat, vignette, torch sputter.
  const d=me&&other?Math.hypot(other.x-me.x,other.z-me.z,(other.f-me.f)*6):r.near??99
  danger+=((overlay?0:Math.max(0,Math.min(1,(9-d)/7))*(p.runner?1:.55))-danger)*Math.min(1,dt*3)
  tick(danger,running&&p.runner)
 }else danger=0
 if(r?.stage==='end')r.compare=$('extra').hidden?null:r.ps[index].runner?'child':'adult'
 const out=render(now,me,other,c.yaw,c.pitch,r,game,scareAge,{trail,danger,shake})
 if(out?.apparition)fx('glitch')
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
room.start()
