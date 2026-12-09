import {space,zona,houses,things,ritrovo} from './mappa.js'
import {LEN,TURN,NEED,BELLS,flooded} from './regole.js'
import {campo} from '../kit/spazio.js'
import {fondale} from './scena.js'
import {sound} from '../audio.js'
import {copione} from '../voce/marea/copione.js'
import {$,write,show,land,time,fx,cue,banners,guide} from '../kit/hud.js'
import {comandi} from '../kit/comandi.js'
import {stanza} from '../kit/stanza.js'
// Waves on the far shore, the feast bell, water around the ankles.
const sounds={
 splash:({ctx,pan,volume})=>{
  const len=.5,b=ctx.createBuffer(1,ctx.sampleRate*len,ctx.sampleRate),d=b.getChannelData(0)
  for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2)
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
  f.type='lowpass';f.frequency.value=1400;g.gain.value=.35*volume;s.buffer=b;s.connect(f).connect(g).connect(pan);s.start()
 },
 wave:({ctx,pan,volume})=>{
  const len=4,b=ctx.createBuffer(1,ctx.sampleRate*len,ctx.sampleRate),d=b.getChannelData(0)
  for(let i=0;i<d.length;i++){const t=i/d.length;d[i]=(Math.random()*2-1)*Math.sin(Math.PI*t)*Math.pow(t,.4)}
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
  f.type='lowpass';f.frequency.value=700;g.gain.value=.22*volume;s.buffer=b;s.connect(f).connect(g).connect(pan);s.start()
 },
 campana:({tone})=>{for(const t of [0,1.4]){tone(392,390,.3,3,t);tone(587,580,.18,2.5,t+.02);tone(196,195,.2,3.5,t)}},
 preso:({tone})=>{tone(880,870,.12,1.2);tone(1320,1310,.06,1.4,.15)}
}
const {play,setTheme,stopVoice,say,beginRound,tick,onVoice}=sound($('sound'),{captions:copione,dir:'voce/marea/',sounds,themes:{mare:null},drone:[46.2,46.6,69.3]})
const c=comandi()
let render
try{render=fondale($('scene'))}
catch(e){write('status','Scena non disponibile. Verifica WebGL 2 e ricarica la pagina.');$('create').disabled=true;throw e}
const views={
 genitore:'Il paese non ti odia. Ogni anno, alla festa, il banditore estrae un numero e un bambino scende al fondale; poi la stagione è buona. Quest’anno è uscito il numero di tua figlia. Gli altri anni, la lanterna l’hai tenuta anche tu.',
 paese:'Sul fondale ci sono sei tavole apparecchiate, una per ogni numero estratto. Alle famiglie era stato detto che quei bambini erano partiti sulle barche grandi, a lavorare lontano. Il genitore che hai inseguito voleva soltanto riportare a riva le loro cose, perché le madri le riconoscessero.'
}
const titles={genitore:'Sei il genitore',paese:'Sei il paese'}
let r,index,me,other,last=0,seen=0,caption='',until=0,said={},bells=0,danger=0,shake=0,ambient=20,lastHint=null,themPrev=null,route=null,routeKey=null
const folds=banners(),folded=guide(folds)
onVoice((id,seconds)=>{caption=id?'«'+copione[id]+'»':'';until=id?performance.now()+seconds*1000+400:0})
const slug=s=>s.toLowerCase().replace(/ /g,'-')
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
function quiet(){setTheme(null);stopVoice()}
const room=stanza('marea',{quiet,stop:()=>c.stop(),state,
 payload:()=>({yaw:c.yaw,...c.direction(),bells}),idle:()=>({dx:0,dz:0,yaw:c.yaw,bells}),reset:()=>{r=me=other=null}})
const role=()=>r?.ps?.[index]?.role
function names(){
 $('nomi').replaceChildren(...r.taken.map(id=>{const s=document.createElement('span');s.textContent=houses[id].child;return s}))
}
function state(next,old,changed){
 r=next;index=room.index
 const game=r.stage==='play',p=r.ps?.[index],parent=p?.role==='genitore'
 if(changed){
  write('roomType',(r.fast?'Collaudo · 90 s':'Marea · 10 min')+'   /   '+r.code+(room.cleartext?' · In chiaro':''))
  if(game){
   beginRound(r.code,r.round,index)
   folds.reset();me=other=null;c.yaw=p.yaw;c.pitch=0;until=0;seen=0;said={};bells=p.bells;ambient=20;lastHint=null;routeKey=null
   show('campana',!parent);$('nomi').replaceChildren()
  }else if(r.stage==='wait'){
   const invite=index===0?'Sul secondo telefono, scegli «Entra con codice» nella home e inserisci '+r.code+'. ':'Sei nella stanza. '
   write('story',invite+'Ruotate i telefoni in orizzontale e toccate entrambi «Sono pronto». Il genitore prende tre cose dalle case sommerse e le consegna alla figlia sulla scaletta della festa prima dell’alta marea. Il paese segue le impronte nella sabbia: tre colpi, o la marea alta, e vince. Contenuti horror per adulti.')
   write('more','Comandi')
   write('extra','Pollice sinistro per camminare: oltre il primo anello corri, ma fai rumore. Trascina a destra per guardarti intorno. Il genitore lascia impronte sulla sabbia bagnata: durano 20 s, nell’acqua non restano. A metà partita la marea torna dal faro verso la riva; nell’acqua si va piano. Il paese ha una lanterna e può suonare due volte la campana della festa: il canale più vicino si allaga per 30 s. Dopo ogni colpo la nebbia nasconde il genitore per 6 s. Se il genitore resta 20 s nello stesso posto, il banditore annuncia dove si trova. Sul PC: WASD, Shift per correre, B per la campana.')
  }else{
   const won=r.result==='riva'?parent:!parent,cancel=r.result==='cancel'
   write('roomTitle',cancel?'Notte annullata':won?'Hai vinto':'Hai perso')
   const reason={riva:'Il genitore è risalito sulla riva con tre nomi.',presa:'Terzo colpo. Vince il paese.',marea:'La marea è tornata. Vince il paese.'}[r.result]
   const final=parent?(r.result==='riva'?'Tua figlia legge i nomi dal palco: '+r.taken.map(id=>houses[id].child).join(', ')+'. Le famiglie riconoscono le cose sui gradini. Quando il banditore tende il sacchetto, nessuno ci mette la mano.':'Ti siedi al posto vuoto della tavola. Il piatto è caldo. Gli altri bambini ti guardano, e aspettano che tu dica la preghiera.'):
    (r.result==='riva'?'La festa finisce in silenzio. Le barche restano a terra tutta l’estate. A settembre il banditore estrae due numeri, e uno è il tuo.':'Il mare si richiude sul fondale. Domani le reti saranno piene, e nessuno chiederà di chi era la sedia vuota alla festa.')
   write('story',cancel?'Un giocatore è rimasto assente per 60 secondi. Nessun vincitore.':reason+' '+final)
   write('more','Altra prospettiva');write('extra',views[p.role])
   show('campana',false);document.body.classList.remove('bagnato')
   if(!cancel){play('campana');say(parent?(won?'g-salvo':'g-perso'):(won?'p-vinto':'p-perso'),5)}
  }
 }
 if(!game)return
 if(r.wait||document.hidden||!land()){if(old&&!old.wait)quiet();c.stop();return}
 if(r.t<0)return
 setTheme('mare')
 const continuous=!changed&&old&&!old.wait&&r.t-old.t<.75
 if(continuous&&r.hits>old.hits){
  shake=1;play('knock');play('hit');fx('flash')
  if(r.hits<3)line((parent?'g-presa':'p-presa')+r.hits,4,'presa'+r.hits)
 }
 if(r.taken.length!==(old?.taken?.length??0))names()
 director(p,parent)
 for(const e of r.events){
  if(e.n<=seen)continue
  seen=e.n
  if(r.t-e.t>.7)continue
  if(e.kind==='hint'){lastHint={place:e.place,t:r.t};play('bell');line('p-luogo-'+slug(e.place),3,'hint',8);continue}
  if(e.kind==='preso'){
   play('preso')
   if(parent){
    // The memory of the child, then how many are still missing (queued after it).
    line('g-cosa'+e.thing,4)
    line(r.taken.length>=NEED?'g-tre':'g-conta'+r.taken.length,3)
   }
   else line(r.taken.length>=NEED?'p-tre':'p-preso',3,'preso'+r.taken.length)
   continue
  }
  if(e.kind==='campana'){play('campana');line(parent?'g-canale':'p-campana',3,'campana'+e.n);continue}
  if(e.kind==='marea'){play('wave',0,1);line(parent?'g-marea':'p-marea',3);continue}
  if(!parent&&(e.kind==='splash'||e.volume>=.55))line('p-passi',2,'passi',30)
  play(e.kind,e.angle-c.yaw,e.volume);cue(e.angle-c.yaw)
 }
}
function director(p,parent){
 if(r.t<6&&!said.start)line(parent?'g-inizio':'p-inizio',2,'start')
 if(!r.fast&&LEN(r)-r.t<=60)line(parent?'g-ultimo':'p-ultimo',3,'ultimo')
 const q=r.ps[1-index],d=q?Math.hypot(q.x-p.x,q.z-p.z):r.near
 if(parent&&d!=null&&d<10&&r.t>=r.safe)line('g-vicino',2,'vicino',22)
 if(parent&&lastHint&&r.t-lastHint.t<1)line('g-fermo',2,'fermo',40)
 // The village learns to read the sand at the first fresh footprints.
 if(!parent&&r.prints?.some(s=>s[3]<3))line('p-impronte',2)
 ambience(parent?[['g-chiama1',45],['g-chiama2',150],['g-chiama3',280]]:[['p-colpi',120]])
 if(r.t>=ambient){ambient=r.t+14+Math.random()*12;play('wave',Math.random()*6.28,.6)}
}
function ring(){
 if(role()!=='paese'||r.t<0||bells>=BELLS||r.bells<=0)return
 bells++;room.input()
}
$('campana').onclick=ring
addEventListener('keydown',e=>{if(e.code==='KeyB'&&r?.stage==='play')ring()})
function smooth(prev,p,dt,predict){
 if(!p)return null
 const target={...p}
 if(predict){
  Object.assign(target,c.direction())
  const o={walk:1.6,run:p.role==='genitore'?4:4.2,slow:flooded(r,p)?.45:1}
  space.move(target,.035,o);space.move(target,.035,o)
 }
 target.y=0
 if(prev)for(const k of ['x','z'])target[k]=prev[k]+(target[k]-prev[k])*(1-Math.exp(-dt*(predict?26:16)))
 return target
}
// The parent's compass: the nearest house with something left, then the nearest stair up the wall.
function compass(p){
 const parent=p.role==='genitore',done=r.taken.length>=NEED
 $('guide').classList.toggle('open',parent&&done)
 if(!parent){
  write('goal',done?'Sorveglia la scaletta della festa':'Segui le impronte')
  write('how',done?'Il genitore deve raggiungere la figlia con la lampada.':'Tre prese fermano il genitore. La campana allaga il canale più vicino.');$('arrow').hidden=true;return
 }
 const key=done?'riva':r.taken.join()
 if(key!==routeKey){routeKey=key;route=campo(space,done?[ritrovo]:things.filter(s=>!r.taken.includes(s.id)))}
 const g=route(me)
 write('how',done?'Tua figlia ti aspetta con una lampada sulla scaletta della festa.':g?'Raccogli '+houses[g.goal.id].thing+' dalla tavola.':'Cerca sulle tavole delle case.')
 if(!g){write('goal',done?'RIVA':'Le case');$('arrow').hidden=true;return}
 const a=Math.atan2(g.target.x-me.x,g.target.z-me.z)-c.yaw
 $('arrow').hidden=false;$('arrow').style.transform='rotate('+Math.atan2(Math.sin(a),Math.cos(a))+'rad)'
 write('goal',(done?'Raggiungi tua figlia':'Casa di '+houses[g.goal.id].child)+' · '+g.meters+' m · '+r.taken.length+'/'+NEED)
}
function frame(now){
 const dt=(now-last)/1000;last=now
 const game=r?.stage==='play'
 shake=Math.max(0,shake-dt*1.6)
 let them=null
 if(game){
  const p=r.ps[index],q=r.ps[1-index],parent=p.role==='genitore'
  const lost=room.lost(now)
  const brief=titles[p.role]+'\n'+(parent?'Prendi tre cose dalle case sommerse e risali sulla riva.\nLa marea torna a metà notte.':'Segui le impronte del genitore. Tre colpi.\nLa campana allaga un canale, due volte.')
  const overlay=!land()?'Ruota il telefono in orizzontale':lost?'Connessione persa · Riconnessione…':r.wait?'Partita in pausa · '+r.wait+' s\nIn attesa dell’altro giocatore':r.t<0?brief+'\n'+Math.ceil(-r.t):''
  if(lost||!land())setTheme(null)
  show('overlay',!!overlay);write('overlay',overlay)
  if(overlay)c.stop()
  me=smooth(me,p,dt,!overlay);other=smooth(other,q,dt,false)
  const wet=flooded(r,p)
  document.body.classList.toggle('bagnato',wet&&!overlay)
  write('place',zona(p)+(wet?' · nell’acqua':''))
  const turning=r.t<TURN(r)
  write('clock',(turning?'Marea tra ':'Alta marea ')+time((turning?TURN(r):LEN(r))-Math.max(0,r.t)))
  write('hits','Colpi '+'●'.repeat(r.hits)+'○'.repeat(3-r.hits)+' · Nomi '+r.taken.length+'/'+NEED)
  write('rintocchi','Campana\n'+r.bells)
  $('campana').disabled=r.bells<=0||r.t<0
  const safe=r.safe>r.t&&r.t>=0
  const hint=lastHint&&r.t-lastHint.t<8?lastHint:null
  const notice=safe?(parent?'Nebbia: non lasci impronte · ':'Nebbia: lo hai perso · ')+Math.ceil(r.safe-r.t)+' s':hint&&!parent?'Il banditore · '+hint.place:hint?'Il banditore ti ha visto: muoviti':''
  $('notice').classList.toggle('hint',!!hint&&!safe)
  write('noticeText',notice);show('notice',folds.open('notice',notice,now,7000))
  write('caption',now<until?caption:'')
  $('feet').style.visibility=c.running()?'visible':'hidden'
  if(!overlay&&me)compass(p)
  folded(now,overlay)
  if(other&&q){
   const moving=themPrev?Math.hypot(q.x-themPrev.x,q.z-themPrev.z)>.004:false
   themPrev={x:q.x,z:q.z};them={...other,role:q.role,yaw:q.yaw,moving}
  }else themPrev=null
  const d=me&&other?Math.hypot(other.x-me.x,other.z-me.z):r.near??99
  danger+=((overlay?0:Math.max(0,Math.min(1,(9-d)/7))*(parent?1:.5))-danger)*Math.min(1,dt*3)
  tick(danger,c.running()&&parent)
 }else danger=0
 if(game&&!me)return requestAnimationFrame(frame)
 render.render(now,me,them,c.yaw,c.pitch,{role:role(),playing:game&&!!me,tide:r?.tide??99,flood:r?.flood??[],taken:r?.taken??[],prints:r?.prints??[],shake,t:r?.t??0})
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
room.start()
