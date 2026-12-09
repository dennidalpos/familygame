import {space,zona,room as roomOf,rooms,gestures} from './mappa.js'
import {LEN,NEED,HITS,HOLD,band,MAX_CHARGES} from './regole.js'
import {campo} from '../kit/spazio.js'
import {casa} from './scena.js'
import {sound} from '../audio.js'
import {copione} from '../voce/onda/copione.js'
import {$,write,show,land,time,fx,banners,guide} from '../kit/hud.js'
import {comandi} from '../kit/comandi.js'
import {stanza} from '../kit/stanza.js'
// Static on the band, the phone ringing on a line, silence on air, a gesture landing.
const noise=(ctx,len,shape)=>{const b=ctx.createBuffer(1,ctx.sampleRate*len,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*shape(i/d.length);return b}
const sounds={
 statico:({ctx,pan,volume})=>{
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
  s.buffer=noise(ctx,.35,t=>Math.random()<.2?1:.3*(1-t));f.type='bandpass';f.frequency.value=1800+Math.random()*1500;f.Q.value=.7
  g.gain.value=.16*volume;s.connect(f).connect(g).connect(pan);s.start()
 },
 squillo:({tone})=>{for(const t of [0,.4]){tone(425,425,.12,.32,t,'square');tone(850,850,.04,.32,t)}},
 silenzio:({tone})=>{tone(220,40,.4,1.4,0,'sine');tone(60,30,.5,2,.2)},
 gesto:({tone})=>{tone(660,655,.12,1.4);tone(990,985,.06,1.8,.12)},
 risposta:({tone})=>{tone(1200,1200,.08,.12,0,'square')}
}
const {play,setTheme,stopVoice,say,beginRound,tick,onVoice}=sound($('sound'),{captions:copione,dir:'voce/onda/',sounds,themes:{notte:null},drone:[43.6,44,65.4]})
const c=comandi()
let render
try{render=casa($('scene'))}
catch(e){write('status','Scena non disponibile. Verifica WebGL 2 e ricarica la pagina.');$('create').disabled=true;throw e}
const views={
 conduttore:'La voce al telefono non è di un’ascoltatrice qualunque. È di chi viveva con te: undici anni fa, alle 3:17, chiamò la radio da casa tua mentre eri in onda, e tu lasciasti squillare la linea tre. Da allora la casa aspetta che qualcuno rifaccia i gesti di quella sera.',
 presenza:'Quella notte avevi chiamato la radio per dire una cosa sola. Nessuno rispose. Hai imparato la casa a memoria, gesto per gesto, aspettando che la linea tornasse attiva e che chi conduce, finalmente, ascoltasse.'
}
const titles={conduttore:'Conduci la diretta',presenza:'Sei la presenza'}
let r,index,me,last=0,seen=0,caption='',until=0,said={},shake=0,route=null,routeKey=null
let threatened=false,tune=band(3),target=3,silences=0,answers=0,line=0,trace=[],nextStatic=0,nextRing=0,wasOut=false
const folds=banners(),folded=guide(folds)
onVoice((id,seconds)=>{caption=id?'«'+copione[id]+'»':'';until=id?performance.now()+seconds*1000+400:0})
function say1(id,priority,key=id,cooldown=Infinity){
 if(r.t-(said[key]??-Infinity)<cooldown)return false
 if(say(id,priority)){said[key]=r.t;return true}
 return false
}
// Lines for the quiet stretches: one at a time, only after 12 s without any voice.
function ambience(list){
 if(performance.now()<until+12000)return
 const next=list.find(([id,at])=>r.t>=at&&said[id]==null)
 if(next)say1(next[0],1)
}
function quiet(){setTheme(null);stopVoice()}
const host=()=>r?.ps?.[index]?.role==='conduttore'
const room=stanza('onda',{quiet,stop:()=>c.stop(),state,
 payload:()=>host()?{dx:0,dz:0,yaw:0,tune,silences,room:target,answers,line}:{yaw:c.yaw,...c.direction()},
 idle:()=>host()?{dx:0,dz:0,yaw:0,tune,silences,room:target,answers,line}:{dx:0,dz:0,yaw:c.yaw},
 reset:()=>{r=me=null;document.body.classList.remove('regia','zitto')}})
// The console: the plan of the flat (north up), the dial bands.
const rects={Cucina:[0,5,6,10],Soggiorno:[5,10,6,10],Camera:[10,14,6,10],Corridoio:[0,14,4,6],Bagno:[0,4,0,4],Ingresso:[4,9,0,4],Balcone:[9,14,0,4]}
const plan=rooms.map((name,i)=>{
 const [x0,x1,z0,z1]=rects[name],b=document.createElement('button')
 b.type='button';b.className='stanza';b.textContent=name
 Object.assign(b.style,{left:x0/14*100+'%',width:(x1-x0)/14*100+'%',top:(10-z1)/10*100+'%',height:(z1-z0)/10*100+'%'})
 b.onclick=()=>{target=i;tune=band(i);$('tune').value=tune;room.input()}
 $('pianta').append(b);return b
})
$('bande').replaceChildren(...rooms.map(n=>{const s=document.createElement('span');s.textContent=n.slice(0,4);return s}))
$('tune').oninput=()=>{tune=+$('tune').value;room.input()}
for(const b of document.querySelectorAll('.linea'))b.onclick=()=>answer(+b.dataset.line)
$('silenzio').onclick=hush
function answer(n){if(!host()||r.t<0)return;answers++;line=n;play('risposta');room.input()}
function hush(){
 if(!host()||r.t<0||r.pend||r.t<r.out)return
 if(r.charges<=0){say1('c-zero',2,'zero',15);return}
 silences++;room.input()
}
addEventListener('keydown',e=>{
 if(r?.stage!=='play'||!host())return
 if(e.code==='ArrowLeft'||e.code==='ArrowRight'){tune=Math.max(0,Math.min(1,tune+(e.code==='ArrowRight'?.008:-.008)));$('tune').value=tune;e.preventDefault()}
 if(/^Digit[123]$/.test(e.code))answer(+e.code.slice(-1))
 if(e.code==='Space'){hush();e.preventDefault()}
})
function state(next,old,changed){
 r=next;index=room.index
 const game=r.stage==='play',p=r.ps?.[index],conductor=p?.role==='conduttore'
 if(changed){
  write('roomType',(r.fast?'Collaudo · 90 s':'Diretta · 10 min')+'   /   '+r.code+(room.cleartext?' · In chiaro':''))
  document.body.classList.toggle('regia',game&&conductor)
  if(game){
   beginRound(r.code,r.round,index)
   folds.reset();me=null;c.yaw=p.yaw??0;c.pitch=0;until=0;seen=0;said={};routeKey=null;trace=[];wasOut=false
   tune=conductor?p.tune:tune;target=3;silences=p.silences??0;answers=p.answers??0;line=0;$('tune').value=tune
   show('regia',conductor);$('fatti').replaceChildren()
  }else if(r.stage==='wait'){
   const invite=index===0?'Sul secondo telefono, scegli «Entra con codice» nella home e inserisci '+r.code+'. ':'Sei nella stanza. '
   write('story',invite+'Ruotate i telefoni in orizzontale e toccate entrambi «Sono pronto». Chi conduce resta in studio: gira la manopola sulle stanze di casa, risponde alle linee e manda in onda il silenzio. La presenza sente il prossimo gesto registrato undici anni fa. Ripetendo quattro gesti in ordine si riprende la casa. Chi conduce sente soltanto ciò che è già accaduto: deve localizzarla prima che il nastro finisca. Contenuti horror per adulti.')
   write('more','Comandi')
   write('extra','Presenza: pollice sinistro per camminare, oltre il primo anello corri; trascina a destra per guardarti intorno. Resta 2,5 s sul punto che luccica per compiere il gesto. Le tacche in alto a destra dicono quanto la radio è sintonizzata sulla tua stanza: chi si muove fa salire l’ago. Conduzione: tocca una stanza nella pianta e affina con la manopola; l’ago sale se lì qualcosa si muove. «Silenzio in onda» colpisce la stanza scelta dopo un attimo. Rispondi alle linee che squillano: ogni risposta dà un silenzio (massimo 3); se le lasci squillare il segnale salta per 10 s. Sul PC: frecce per la manopola, 1-3 per le linee, Spazio per il silenzio.')
  }else{
   const won=r.result==='gesti'?!conductor:conductor,cancel=r.result==='cancel'
   write('roomTitle',cancel?'Notte annullata':won?'Hai vinto':'Hai perso')
   const reason={gesti:'Quattro gesti compiuti. Vince la presenza.',silenzi:'Tre silenzi a segno. Vince la diretta.',alba:'È l’alba. Vince la diretta.'}[r.result]
   const final=conductor?(r.result==='gesti'?'Il nastro si ferma sul rumore '+(r.done.at(-1)===4?'della serratura':'del letto in camera')+'. Quando rientri dallo studio la tua chiave gira a vuoto. Da dentro, la tua voce ti chiede chi sei.':'Torni a casa all’alba. È tutto in ordine. Solo, sul tavolo, ci sono due tazze, e una è ancora calda.'):
    (r.result==='gesti'?'Hai rifatto tutto, come quella sera. Adesso la casa ti riconosce. Quando la chiave gira nella porta, sei già a tavola, e il posto di fronte è apparecchiato.':'Il silenzio ti rimanda nel filo del telefono. Aspetterai la prossima notte, alle 3:17, che qualcuno lasci di nuovo squillare la linea.')
   write('story',cancel?'Un giocatore è rimasto assente per 60 secondi. Nessun vincitore.':reason+' '+final)
   write('more','Altra prospettiva');write('extra',views[p.role])
   show('regia',false);document.body.classList.remove('regia','zitto')
   if(!cancel){play('silenzio');say(conductor?(won?'c-vinto':'c-perso'):(won?'p-vinto':'p-perso'),5)}
  }
 }
 if(!game)return
 if(r.wait||document.hidden||!land()){if(old&&!old.wait)quiet();c.stop();return}
 if(r.t<0)return
 setTheme('notte')
 if(conductor){trace.push(r.signal);if(trace.length>90)trace.shift()}
 if(r.done.length!==(old?.done?.length??0))names()
 director(p,conductor)
 for(const e of r.events){
  if(e.n<=seen)continue
  seen=e.n
  if(r.t-e.t>.7)continue
  const mine=!conductor&&roomOf(p)===e.room
  switch(e.kind){
   case 'gesto':play('gesto');shake=conductor?0:.4
    if(conductor){say1('c-gesto-'+e.id,3);if(r.done.length===NEED-1)say1('c-quattro',2)}
    else if(r.done.length<NEED)say1('p-conta'+r.done.length,4)
    break
   case 'chiamata':nextRing=0;if(conductor)say1('c-linea'+e.line,3,'linea'+e.n);break
   case 'risposta':if(conductor)say1('c-risposta'+e.line,3,'risposta'+e.n);break
   case 'persa':play('statico',0,1);if(conductor)say1('c-persa',3,'persa'+e.n);else say1('p-fuori',3,'fuori',20);break
   case 'silenzio':play('silenzio');if(conductor)say1('c-silenzio',3,'silenzio'+e.n);else{threatened=mine;if(mine)say1('p-silenzio',4,'silenzio'+e.n)};break
   case 'colpo':threatened=false;shake=1;fx('flash');play('hit');if(e.hits<HITS)say1((conductor?'c-colpo':'p-colpo')+e.hits,4,'colpo'+e.hits);break
   case 'mancato':if(conductor)say1('c-mancato',3,'mancato'+e.n);else if(threatened){threatened=false;say1('p-scampato',3,'scampato',20)};break
   case 'ultimo':say1(conductor?'c-ultimo':'p-ultimo',3,'ultimo');break
  }
 }
}
function names(){
 $('fatti').replaceChildren(...r.done.map(id=>{const s=document.createElement('span');s.textContent=gestures[id].room;return s}))
}
function director(p,conductor){
 if(r.t<6&&!said.start)say1(conductor?'c-inizio':'p-inizio',2,'start')
 if(conductor){
  if(r.t>6&&r.t<12)say1('c-chiama',2,'chiama')
  const out=r.t<r.out
  if(wasOut&&!out)say1('c-segnale',2,'segnale'+Math.round(r.t))
  wasOut=out
  return
 }
 if(r.ascolto>=.7)say1('p-ascolta',2,'ascolta',25)
 const next=r.prossimo
 if(next!=null&&(r.done.length>0||r.t>8))say1('p-cosa-'+next,3,'ordine'+next)
 ambience([['p-chiama1',70],['p-chiama2',230]])
}
function smooth(prev,p,dt,predict){
 if(!p)return null
 const target={...p}
 if(predict){Object.assign(target,c.direction());const o={walk:1.6,run:3.6,slow:1};space.move(target,.035,o);space.move(target,.035,o)}
 if(prev)for(const k of ['x','z'])target[k]=prev[k]+(target[k]-prev[k])*(1-Math.exp(-dt*(predict?26:16)))
 return target
}
// Guide the presence to the next sound on this recording.
function compass(){
 const key=r.prossimo
 if(key!==routeKey){routeKey=key;route=campo(space,[gestures[r.prossimo]])}
 const g=route({...me,f:0,ramp:null})
 if(!g){$('arrow').hidden=true;return}
 const a=Math.atan2(g.target.x-me.x,g.target.z-me.z)-c.yaw
 $('arrow').hidden=g.meters<1.5;$('arrow').style.transform='rotate('+Math.atan2(Math.sin(a),Math.cos(a))+'rad)'
 write('goal',(r.done.length+1)+'/4 · '+g.goal.what+' · '+g.meters+' m')
 write('how',g.meters<1.5?'Resta qui: il gesto si compie da solo in pochi secondi.':'Segui la freccia. Il punto da raggiungere luccica appena.')
}
function drawTrace(){
 const cv=$('traccia'),g=cv.getContext('2d'),w=cv.width,h=cv.height
 g.fillStyle='#1a0e08';g.fillRect(0,0,w,h)
 g.strokeStyle='#ffd8c822';for(let i=1;i<4;i++){g.beginPath();g.moveTo(0,h*i/4);g.lineTo(w,h*i/4);g.stroke()}
 g.strokeStyle='#ff7a5a';g.lineWidth=2;g.beginPath()
 trace.forEach((v,i)=>{const x=w*i/89,y=h-(v??0)*h*.92-2;i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke()
}
function console_(now){
 const out=r.t<r.out,s=out?0:r.signal??0
 drawTrace()
 $('lancetta').style.width=Math.round(s*100)+'%'
 const near=Math.round(tune*(rooms.length-1))
 write('frequenza',out?'Nessun segnale':(87.5+tune*20.5).toFixed(1)+' MHz · '+rooms[near])
 plan.forEach((b,i)=>{
  b.classList.toggle('scelta',i===target);b.classList.toggle('sintonia',i===near)
  b.classList.toggle('fatto',gestures.some(g=>r.done.includes(g.id)&&rooms.indexOf(g.room)===i))
  b.classList.toggle('zitta',r.pend?.room===i)
 })
 for(const b of document.querySelectorAll('.linea'))b.classList.toggle('squilla',r.call?.line===+b.dataset.line)
 const sil=$('silenzio');sil.disabled=r.t<0||r.charges<=0||!!r.pend||out
 write('silenzio','Silenzio in onda · '+rooms[target]+' · '+'●'.repeat(r.charges)+'○'.repeat(MAX_CHARGES-r.charges))
 if(r.call&&now>=nextRing){nextRing=now+1400;play('squillo')}
 if(now>=nextStatic){nextStatic=now+220+Math.random()*260;play('statico',0,out?.9:Math.max(.08,.7-s))}
 return s
}
function frame(now){
 const dt=(now-last)/1000;last=now
 const game=r?.stage==='play'
 shake=Math.max(0,shake-dt*1.6)
 let danger=0
 if(game){
  const p=r.ps[index],conductor=p.role==='conduttore'
  const lost=room.lost(now)
  const brief=titles[p.role]+'\n'+(conductor?'Trova la stanza dove si muove qualcosa.\nRispondi alle linee. Manda in onda il silenzio.':'Compi quattro gesti nella casa di chi conduce.\nIl silenzio in onda ti rimanda indietro.')
  const overlay=!land()?'Ruota il telefono in orizzontale':lost?'Connessione persa · Riconnessione…':r.wait?'Partita in pausa · '+r.wait+' s\nIn attesa dell’altro giocatore':r.t<0?brief+'\n'+Math.ceil(-r.t):''
  if(lost||!land())setTheme(null)
  show('overlay',!!overlay);write('overlay',overlay)
  if(overlay)c.stop()
  write('clock','Alba '+time(LEN(r)-Math.max(0,r.t)))
  write('hits','Silenzi '+'●'.repeat(r.hits)+'○'.repeat(HITS-r.hits)+' · Gesti '+r.done.length+'/'+NEED)
  const out=r.t<r.out&&r.t>=0
  if(conductor){
   write('place','In onda · Studio')
   danger=console_(now)
   const notice=out?'Segnale perso · '+Math.ceil(r.out-r.t)+' s':r.call?'Linea '+r.call.line+' squilla · '+Math.ceil(r.call.until-r.t)+' s':r.pend?'Silenzio in onda · '+rooms[r.pend.room]:''
   write('noticeText',notice);show('notice',folds.open('notice',notice,now,7000))
  }else{
   me=smooth(me,p,dt,!overlay)
   write('place',zona(p))
   const hush=r.pend&&r.pend.room===roomOf(p)
   document.body.classList.toggle('zitto',!!hush&&!overlay)
   const safe=r.safe>r.t&&r.t>=0
   const notice=hush?'Silenzio in arrivo qui · esci dalla stanza':safe?'Fuori sintonia · '+Math.ceil(r.safe-r.t)+' s':out?'La radio tace · muoviti ora':''
   write('noticeText',notice);show('notice',folds.open('notice',notice,now,7000))
   show('tieni',!!r.doing&&!overlay);if(r.doing)$('tieniBar').style.width=Math.round((1-r.doing.left/HOLD)*100)+'%'
   document.querySelectorAll('#ascolto b').forEach((b,i)=>b.classList.toggle('on',(r.ascolto??0)*5>i+.5))
   $('feet').style.visibility=c.running()?'visible':'hidden'
   if(!overlay&&me)compass()
   folded(now,overlay)
   danger=r.ascolto??0
  }
  write('caption',now<until?caption:'')
  tick(overlay?0:danger,!conductor&&c.running())
  if(conductor){requestAnimationFrame(frame);return}
 }
 if(game&&!me)return requestAnimationFrame(frame)
 const p=game?r.ps[index]:null
 render.render(now,me,c.yaw,c.pitch,{playing:game&&!!me,done:r?.done??[],prossimo:r?.prossimo,silence:p&&r.pend?rooms[r.pend.room]:null,out:game&&r.t<r.out,shake,listen:game?r.ascolto??0:0})
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
room.start()
