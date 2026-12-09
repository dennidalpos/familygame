import {space,zona,floors,H} from './mappa.js'
import {LEN,puoSviluppare,SHOT_RANGE,COOLDOWN,DEVELOP} from './regole.js'
import {campo} from '../kit/spazio.js'
import {villa} from './scena.js'
import {sound} from '../audio.js'
import {copione} from '../voce/negativo/copione.js'
import {$,write,show,land,time,fx,cue,banners,guide} from '../kit/hud.js'
import {comandi} from '../kit/comandi.js'
import {stanza} from '../kit/stanza.js'
// A music box plays a slow waltz in the hall; the shutter clicks and the flash whines.
const melody=[440,523.3,659.3,587.3,523.3,493.9,440,0,329.6,392,440,493.9,523.3,493.9,440,415.3,0,0,349.2,440,523.3,493.9,440,392,329.6,0,0]
const sounds={
 shutter:({tone})=>{tone(2400,1800,.18,.03,0,'square');tone(900,500,.12,.05,.03,'square');tone(1800,9000,.03,.7,.06,'sine')},
 flash:({tone})=>{tone(3000,8000,.04,.6,0,'sine');tone(220,120,.12,.25,0,'triangle')},
 hand:({tone})=>{tone(260,90,.3,1.4,0,'sine');tone(523,515,.08,1.6,.1,'sine');tone(784,775,.05,1.8,.2,'sine')}
}
melody.forEach((hz,i)=>{if(hz)sounds['nota'+i]=({tone})=>{tone(hz*2,hz*2,.06,1.1,0,'sine');tone(hz*4,hz*4,.018,.5,0,'sine')}})
const {play,setTheme,stopVoice,say,beginRound,tick,onVoice}=sound($('sound'),{captions:copione,dir:'voce/negativo/',sounds,themes:{festa:null},drone:[55,55.5,82.4]})
const c=comandi()
let render
try{render=villa($('scene'))}
catch(e){write('status','Scena non disponibile. Verifica WebGL 2 e ricarica la pagina.');$('create').disabled=true;throw e}
const views={
 foto:'Lui non sa di essere morto. Crede di essere arrivato in ritardo al matrimonio di sua sorella. Gira tra gli invitati e cerca soltanto qualcuno che gli dia la mano.',
 ospite:'Lei è la sorella della sposa. Il fotografo era bloccato in autostrada, e la macchina gliel’hanno messa in mano gli invitati, perché qualcuno doveva contarli. Ogni volta che conta, ne trova uno in più.'
}
const titles={foto:'Sei la fotografa',ospite:'Sei l’invitato in più'}
let r,index,me,other,last=0,seen=0,caption='',until=0,said={},shots=0,still={x:0,z:0,at:0},danger=0,shake=0
let beat=0,note=0,lastHint=null,darkroom=null,wasFrozen=false,themPrev=null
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
const room=stanza('negativo',{quiet,stop:()=>c.stop(),state,
 payload:()=>({yaw:c.yaw,...(mine()?.frozen?{dx:0,dz:0}:c.direction()),shots}),
 idle:()=>({dx:0,dz:0,yaw:c.yaw,shots}),reset:()=>{r=me=other=null}})
const mine=()=>r?.ps?.[index]
const role=()=>mine()?.role
function state(next,old,changed){
 r=next;index=room.index
 const game=r.stage==='play',p=r.ps?.[index],foto=p?.role==='foto'
 if(changed){
  write('roomType',(r.fast?'Collaudo · 90 s':'Festa · 10 min')+'   /   '+r.code+(room.cleartext?' · In chiaro':''))
  if(game){
   beginRound(r.code,r.round,index)
   folds.reset();me=other=null;c.yaw=p.yaw;c.pitch=0;until=0;seen=0;said={};shots=p.shots;lastHint=null;wasFrozen=false
   $('rullino').replaceChildren();show('mirino',foto);show('scatta',foto)
   still={x:p.x,z:p.z,at:0}
  }else if(r.stage==='wait'){
   const invite=index===0?'Sul secondo telefono, scegli «Entra con codice» nella home e inserisci '+r.code+'. ':'Sei nella stanza. '
   write('story',invite+'Ruotate i telefoni in orizzontale e toccate entrambi «Sono pronto». La fotografa ha un rullino: tre foto ravvicinate rivelano il volto dell’intruso. Per fissarlo deve portare la pellicola in camera oscura. L’invitato si muove solo quando lei non lo guarda: tre volte la mano alle spalle, o la fine della festa, e vince lui. Contenuti horror per adulti.')
   write('more','Comandi')
   write('extra','Pollice sinistro per camminare: oltre il primo anello corri, ma fai rumore. Trascina a destra per guardarti intorno. La fotografa scatta con il pulsante bianco (sul PC: barra spaziatrice): conta solo una foto da meno di '+SHOT_RANGE+' m con l’invitato dentro il mirino. Pose finite? In cantina, nella camera oscura, si sviluppa il rullino e se ne carica uno nuovo (due volte). L’invitato sembra uno degli ospiti: quando entra nello sguardo della fotografa resta immobile. Dopo ogni foto riuscita o ogni mano presa, 6 s di tregua. Chi resta 25 s nella stessa zona viene tradito all’altro. Sul PC: WASD, Shift per correre, trascina con il mouse.')
  }else{
   const won=r.result==='negativi'?p.role==='foto':p.role==='ospite',cancel=r.result==='cancel'
   write('roomTitle',cancel?'Festa annullata':won?'Hai vinto':'Hai perso')
   const reason={negativi:'Il volto è fissato sulla carta.',mani:'Terza mano presa. Vince l’invitato in più.',time:'La festa è finita. Vince l’invitato in più.',pellicola:'Pellicola finita. Vince l’invitato in più.'}[r.result]
   const final=foto?(r.result==='negativi'?'Alla luce rossa della cantina riconosci la giacca, l’orologio di papà, infine il volto di vostro fratello, che sorride accanto alla sposa. In tutte le altre foto la festa è al completo, nessuno di troppo. Solo in una, in fondo al salone, c’è una macchia chiara a forma di mano.':'Il fotografo vero arriva alle due e scatta la foto di gruppo. Quando la sviluppa, tu non ci sei. C’è qualcuno che ti assomiglia, e tiene per mano tua sorella.'):
    (r.result==='negativi'?'Il flash ti ha fissato sulla carta. Adesso sei una macchia in fondo al salone, in un album che nessuno sfoglierà.':'Lei sorride nella foto di gruppo, mano nella mano con te. Al tavolo degli sposi, al suo posto, resta soltanto una sedia vuota.')
   write('story',cancel?'Un giocatore è rimasto assente per 60 secondi. Nessun vincitore.':reason+' '+final)
   write('more','Altra prospettiva');write('extra',views[p.role])
   show('mirino',false);show('scatta',false);document.body.classList.remove('guardato')
   if(!cancel){play('hand');say(foto?(won?'f-vinto':'f-perso'):(won?'o-vinto':'o-perso'),5)}
  }
 }
 if(!game)return
 if(r.wait||document.hidden||!land()){if(old&&!old.wait)quiet();c.stop();return}
 if(r.t<0)return
 setTheme('festa')
 const continuous=!changed&&old&&!old.wait&&r.t-old.t<.75
 if(continuous&&r.negativi>old.negativi){
  shake=1;play('hit')
  if(r.negativi===3)line(foto?'f-provino':'o-provino',4)
  else line((foto?'f-negativo':'o-negativo')+r.negativi,4,'neg'+r.negativi)
  if(!foto)fx('flash')
 }
 if(continuous&&r.mani>old.mani){
  shake=1;play('hand');fx(foto?'flash':'glitch')
  if(r.mani<3)line((foto?'f-mano':'o-mano')+r.mani,4,'mano'+r.mani)
 }
 director(old,p,foto)
 for(const e of r.events){
  if(e.n<=seen)continue
  seen=e.n
  if(r.t-e.t>.7)continue
  if(e.kind==='hint'){lastHint={place:e.place,f:e.of,t:r.t};play('bell');line((foto?'f-luogo-':'o-luogo-')+slug(e.place),3,'hint',10);continue}
  if(e.kind==='sviluppo'){
   if(foto){lastHint={place:e.place,f:e.of,t:r.t};line('f-sviluppo',3);if(e.place)line('f-luogo-'+slug(e.place),3,'hint')}
   else line('o-sviluppo',3)
   continue
  }
  if(e.kind==='mano')continue
  if(e.kind==='scatto'){
   if(foto){annotate(e);if(!e.hit&&!e.grace)line(e.inframe?'f-vicino-foto':'f-mancato',2,'esito',12)}
   else{play('flash',e.angle-c.yaw,e.volume);cue(e.angle-c.yaw);fx('bianco');line('o-lampo',2,'lampo',25)}
   continue
  }
  if(e.kind==='step'){
   if(foto&&e.volume>=.55)line('f-passi',2,'passi',30)
   play('step',e.angle-c.yaw,e.volume);cue(e.angle-c.yaw)
  }
 }
}
function director(old,p,foto){
 if(r.t<6&&!said.start)line(foto?'f-inizio':'o-inizio',2,'start')
 if(!r.fast&&LEN(r)-r.t<=60)line(foto?'f-ultimo':'o-ultimo',3,'ultimo')
 if(r.negativi<3&&r.pose<=3&&r.rullini>0)line(foto?'f-pellicola':'o-pellicola',2,'pellicola',90)
 const q=r.ps[1-index],d=q?Math.hypot(q.x-p.x,q.z-p.z,(q.f-p.f)*6):r.near
 if(d!=null&&d<6&&r.t>=r.safe)line(foto?'f-vicino':'o-vicina',2,'vicino',25)
 if(!foto&&p.frozen&&!wasFrozen)line('o-guardato',2,'guardato',30)
 wasFrozen=!!p.frozen
 // Standing still for long is a bad idea for the photographer.
 if(Math.hypot(p.x-still.x,p.z-still.z)>1.5)still={x:p.x,z:p.z,at:r.t}
 if(foto&&r.t-still.at>18)line('f-fermo',2,'fermo',45)
 ambience(foto?[['f-chiama1',50],['f-chiama2',170],['f-chiama3',300]]:[['o-chiama1',60],['o-chiama2',220]])
}
// The shutter: a print of what the camera saw, marked when the PC says what it caught.
function shoot(){
 const p=mine()
 if(!p||p.role!=='foto'||r.negativi===3||r.pose<=0||r.t<0||performance.now()-(shoot.at??0)<COOLDOWN*1000)return
 shoot.at=performance.now();shots++
 play('shutter');fx('bianco');render.flash(me.x,me.y,me.z)
 const fig=document.createElement('figure'),img=new Image(),cap=document.createElement('figcaption')
 fig.dataset.shot=shots;cap.textContent='Sviluppo…';img.alt=''
 render.shot(data=>{img.src=data})
 fig.append(img,cap);$('rullino').append(fig)
 while($('rullino').children.length>6)$('rullino').firstChild.remove()
 room.input()
}
function annotate(e){
 const fig=$('rullino').querySelector('[data-shot="'+e.shot+'"]')
 if(!fig)return
 fig.className=e.hit?'preso':e.inframe?'lontano':''
 fig.querySelector('figcaption').textContent=e.hit?'Preso':e.grace?'In tregua':e.inframe?'Troppo lontano · '+e.d+' m':'Nessuno di troppo'
}
$('scatta').onclick=shoot
addEventListener('keydown',e=>{if(e.code==='Space'&&r?.stage==='play'){e.preventDefault();shoot()}})
function smooth(prev,p,dt,predict){
 if(!p)return null
 const target={...p}
 if(predict&&!p.frozen){
  Object.assign(target,c.direction())
  const speed=p.role==='foto'?{walk:1.65,run:3.6}:{walk:1.5,run:4.2}
  space.move(target,.035,speed);space.move(target,.035,speed)
 }
 target.y=space.height(target)
 if(prev&&prev.f===target.f)for(const k of ['x','y','z'])target[k]=prev[k]+(target[k]-prev[k])*(1-Math.exp(-dt*(predict?26:16)))
 return target
}
// The compass leads the photographer to the darkroom when the roll runs low.
function compass(p){
 const foto=p.role==='foto'
 const finale=r.negativi===3
 const low=foto&&(finale||puoSviluppare(r))
 $('guide').classList.toggle('open',low)
 if(foto){
  if(!low)write('goal','Trova l’invitato · '+r.pose+' pose')
  write('how',finale?'Resta quattro secondi nella camera oscura per fissare il volto.':low?'Scendi in cantina e resta 4 s nella camera oscura: rullino nuovo.':'Inquadralo da meno di '+SHOT_RANGE+' m e scatta. Quando lo guardi resta immobile.')
 }else{
  write('goal',finale?'Ferma lo sviluppo':p.frozen?'Ti guarda: sei una statua':'Prendile la mano alle spalle')
  write('how',p.frozen?'Aspetta che si volti. Ogni foto da vicino ti brucia.':'Muoviti solo quando non ti guarda. Correre fa rumore, i lampi dicono dov’è.')
 }
 if(!low){$('arrow').hidden=true;return}
 if(r.sviluppo>0){
  write('goal','Sviluppo · '+Math.max(1,Math.ceil(DEVELOP-r.sviluppo))+' s')
  $('arrow').hidden=true;return
 }
 darkroom??=campo(space,[{f:0,x:4,z:-7.5}],{step:.5})
 const g=darkroom(me)
 if(!g){write('goal',finale?'Sviluppa il volto in cantina':'Camera oscura');$('arrow').hidden=true;return}
 const a=Math.atan2(g.target.x-me.x,g.target.z-me.z)-c.yaw
 $('arrow').hidden=false;$('arrow').style.transform='rotate('+Math.atan2(Math.sin(a),Math.cos(a))+'rad)'
 write('goal',(finale?'Sviluppa il volto':'Camera oscura')+' · '+g.meters+' m'+(g.floorChange===false?' · scendi dallo scalone':''))
}
function frame(now){
 const dt=(now-last)/1000;last=now
 const game=r?.stage==='play'
 shake=Math.max(0,shake-dt*1.6)
 let them=null,frozen=false
 if(game){
  const p=r.ps[index],q=r.ps[1-index],foto=p.role==='foto'
  const lost=room.lost(now)
  const brief=titles[p.role]+'\n'+(foto?'Fotografa tre volte l’intruso. Sviluppa la prova in cantina.\nQuando lo guardi non può muoversi.':'Prendile la mano tre volte, alle spalle.\nQuando ti guarda sei una statua.')
  const overlay=!land()?'Ruota il telefono in orizzontale':lost?'Connessione persa · Riconnessione…':r.wait?'Partita in pausa · '+r.wait+' s\nIn attesa dell’altro giocatore':r.t<0?brief+'\n'+Math.ceil(-r.t):''
  if(lost||!land())setTheme(null)
  show('overlay',!!overlay);write('overlay',overlay)
  if(overlay)c.stop()
  me=smooth(me,p,dt,!overlay);other=smooth(other,q,dt,false)
  frozen=!foto&&p.frozen&&!overlay
  document.body.classList.toggle('guardato',frozen)
  write('place',zona(p)+' · '+floors[p.f])
  write('clock','Festa '+time(LEN(r)-Math.max(0,r.t)))
  const dots=n=>'●'.repeat(n)+'○'.repeat(3-n)
  write('hits',foto?'Negativi '+dots(r.negativi)+' · Mani '+dots(r.mani):'Mani '+dots(r.mani)+' · Negativi '+dots(r.negativi))
  write('pose',String(r.pose))
  $('scatta').disabled=r.negativi===3||r.pose<=0||r.t<0
  const safe=r.safe>r.t&&r.t>=0
  const hint=lastHint&&r.t-lastHint.t<8?lastHint:null
  const notice=safe?(foto?'Tregua · ':'Sovraesposto: scappa · ')+Math.ceil(r.safe-r.t)+' s':
   hint?(foto?'Una candela si è spenta · ':'La sposa la chiama · ')+hint.place:''
  $('notice').classList.toggle('hint',!!hint&&!safe)
  write('noticeText',notice);show('notice',folds.open('notice',notice,now,7000))
  write('caption',now<until?caption:'')
  $('feet').style.visibility=c.running()&&!frozen?'visible':'hidden'
  if(!overlay&&me)compass(p)
  folded(now,overlay)
  if(other&&q){
   const moving=themPrev?Math.hypot(q.x-themPrev.x,q.z-themPrev.z)>.004:false
   themPrev={x:q.x,z:q.z}
   them={...other,role:q.role,yaw:q.yaw,moving}
  }else themPrev=null
  const d=me&&other?Math.hypot(other.x-me.x,other.z-me.z,(other.f-me.f)*6):r.near??99
  danger+=((overlay?0:Math.max(0,Math.min(1,(8-d)/6))*(foto?.8:.5))-danger)*Math.min(1,dt*3)
  tick(danger,c.running()&&foto)
  // The music box, one note every 0.42 s while the party lasts.
  if(!overlay&&now>=beat){beat=now+420;const i=note++%melody.length;if(melody[i])play('nota'+i,.6,.5)}
 }else danger=0
 if(game&&!me)return requestAnimationFrame(frame)
 render.render(now,me,them,c.yaw,c.pitch,{role:role(),playing:game&&!!me,look:r?.look??0,shake,frozen})
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
room.start()
