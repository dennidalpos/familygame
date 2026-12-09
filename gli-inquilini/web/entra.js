import {giochi} from './kit/giochi.js'
// Joins a room by its code, then opens the page of the story the room is playing.
const code=location.hash.slice(1),status=document.getElementById('status')
function fail(msg){status.textContent=msg;document.getElementById('back').hidden=false}
if(!/^\d{6}$/.test(code))fail('Codice non valido: servono 6 cifre.')
else{
 const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host)
 ws.onopen=()=>ws.send(JSON.stringify({code}))
 ws.onmessage=e=>{
  const data=JSON.parse(e.data)
  if(data.error){ws.onclose=null;ws.close();return fail(data.error)}
  if(!data.token)return
  // A story this cached page does not know yet: say so instead of waiting forever.
  if(!giochi[data.game]){ws.onclose=null;ws.close();return fail('Gioco non riconosciuto. Ricarica la pagina e riprova.')}
  localStorage.room=JSON.stringify(data);sessionStorage.setItem('room',JSON.stringify(data))
  ws.onclose=null;ws.close()
  location.replace(giochi[data.game].page+'#'+data.code)
 }
 ws.onclose=()=>fail('PC non raggiungibile. Riprova.')
}
