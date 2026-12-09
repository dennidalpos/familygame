import {$,write,show,land} from './hud.js'
import {giochi} from './giochi.js'
// Room lifecycle shared by the stories: create or join with a 6-digit code, reconnect, resume,
// ready / rematch and the input loop. The page keeps the same element ids as «Gli inquilini».
// hooks: quiet() stops sound; stop() releases the controls; state(r,old,changed) draws the rest;
// payload() returns what the player sends while a match runs (movement and actions).
export function stanza(game,hooks){
 const s={ws:null,token:null,index:0,r:null,lastNet:0}
 const menu=$('hudMenu'),sound=$('sound')
 function gameMenu(playing){
  menu.open=false
  if(playing)menu.querySelector('.hud-options').prepend(sound)
  else document.body.append(sound)
 }
 document.addEventListener('pointerdown',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false})
 menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}})
 let retry
 const cleartext=location.protocol==='http:'
 s.cleartext=cleartext
 write('status',cleartext?'Connessione in chiaro · Usa solo un Wi-Fi fidato':'Due persone · Stesso Wi-Fi · Cuffie facoltative')
 s.send=m=>{if(s.ws?.readyState===1)s.ws.send(JSON.stringify(m))}
 function reset(msg,keepSavedRoom=false){
  gameMenu(false)
  hooks.quiet()
  clearTimeout(retry);const old=s.ws;s.ws=null;old?.close()
  if(!keepSavedRoom&&s.token&&localStorage.room===JSON.stringify(s.token))localStorage.removeItem('room')
  show('resume',!!localStorage.room)
  s.token=s.r=null;sessionStorage.removeItem('room')
  show('home',true);show('room',false);show('hud',false);show('menu',true);write('status',msg);hooks.stop()
  hooks.reset?.()
 }
 function connect(m){
  if(s.ws)return
  write('status','Collegamento al PC…')
  const ws=s.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host)
  s.lastNet=performance.now()
  ws.onopen=()=>ws.send(JSON.stringify(m))
  ws.onmessage=e=>{
   if(s.ws!==ws)return
   s.lastNet=performance.now()
   const data=JSON.parse(e.data)
   if(data.error)return reset(data.error)
   if(data.token){
    s.token=data;s.index=data.index;localStorage.room=JSON.stringify(data);sessionStorage.setItem('room',JSON.stringify(data))
    // A code for another story: continue there with the same seat.
    if(data.game&&data.game!==game){s.ws=null;ws.close();location.replace(giochi[data.game].page+'#'+data.code);return}
    show('home',false);show('room',true);input();return
   }
   state(data)
  }
  ws.onclose=e=>{
   if(s.ws!==ws)return
   s.ws=null;hooks.stop();hooks.quiet()
   if(e.code===4000&&e.reason==='replaced')return reset('Stanza aperta in un’altra scheda.',true)
   if(!s.token||e.code===4000)return reset(e.code===4000?'Stanza chiusa.':'PC non raggiungibile. Riprova.')
   write('status','Connessione persa. Riprovo…')
   retry=setTimeout(()=>connect(s.token),750)
  }
 }
 $('create').onclick=()=>connect({action:'create',game,fast:$('mode').selectedIndex===1})
 document.querySelector('#home form').onsubmit=e=>{e.preventDefault();connect({code:document.querySelector('#home input').value})}
 $('ready').onclick=()=>input(true)
 $('more').onclick=()=>show('extra',$('extra').hidden)
 $('quit').onclick=$('leave').onclick=()=>{
  if(!confirm('Chiudere la stanza per entrambi?'))return
  s.send({action:'leave'});reset('Sei uscito dalla stanza.')
 }
 function state(next){
  const old=s.r,r=s.r=next
  const game=r.stage==='play'
  const changed=old?.stage!==r.stage||r.round!==old?.round
  if(changed){
   gameMenu(game)
   hooks.quiet();hooks.stop()
   show('extra',false);show('menu',!game);show('hud',game)
   if(game)document.querySelector('.quick-guide[open]')?.close()
   else if(r.stage==='wait')write('roomTitle','Stanza '+r.code)
  }
  hooks.state(r,old,changed)
  if(!game){
   $('ready').disabled=!!r.ready[s.index]
   write('ready',r.ready[s.index]?'Pronto ✓':r.stage==='end'?'Rivincita':'Sono pronto')
   write('status',!land()?'Ruota il telefono per iniziare.':r.ready.length<2?'Aspetto il secondo giocatore…':!r.online?'L’altro giocatore deve rientrare o ruotare il telefono.':r.ready[1-s.index]?'L’altro giocatore è pronto.':r.stage==='end'?'Alla rivincita si scambiano i ruoli.':'Siete in due. I ruoli saranno sorteggiati.')
  }
 }
 function input(ready=false){
  if(!s.token||!s.ws)return
  const active=land()&&!document.hidden,r=s.r
  s.send({active,ready,round:r?.round,...(active&&r?.stage==='play'&&!r.wait?hooks.payload():hooks.idle?.()??{dx:0,dz:0,yaw:0})})
 }
 s.input=input
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hooks.quiet();hooks.stop();input()})
 setInterval(()=>{
  if(s.ws&&performance.now()-s.lastNet>3500){
   const ws=s.ws;ws.onclose({code:1006});ws.close()
  }else input()
 },40)
 // A player is offline when the PC has been silent for a moment.
 s.lost=now=>!s.ws||now-s.lastNet>1550
 show('resume',!!localStorage.room)
 $('resume').onclick=()=>{
  if(s.ws||!localStorage.room)return
  try{s.token=JSON.parse(localStorage.room);connect(s.token)}
  catch{localStorage.removeItem('room');show('resume',false)}
 }
 const intent=location.hash.slice(1)
 if(intent)history.replaceState(null,'',location.pathname)
 // A damaged saved session must not leave the buttons disabled.
 let saved=null
 try{saved=JSON.parse(sessionStorage.room||localStorage.room||'null')}
 catch{sessionStorage.removeItem('room');localStorage.removeItem('room');show('resume',false)}
 s.start=()=>{
  // Without an explicit intent, only a session of this story resumes by itself.
  if(saved?.token&&(intent==='resume'||intent===saved.code||(!intent&&sessionStorage.room&&(saved.game??'inquilini')===game))){
   s.token=saved;connect(s.token)
  }else if(/^\d{6}$/.test(intent)){
   document.querySelector('#home input').value=intent
   connect({code:intent})
  }
  addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
  $('create').disabled=false
  document.querySelector('#home form button').disabled=false
 }
 return s
}
