import {giochi} from './kit/giochi.js'
const $=id=>document.getElementById(id)
const select=$('network')
const stages={wait:'In attesa',play:'In gioco',pause:'In pausa',end:'Conclusa'}
const set=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value}
let networks=[],previous='',roomState='',preferred=''
try{preferred=sessionStorage.monitorIP||''}catch{}

function showNetwork(){
 const net=networks.find(n=>n.ip===select.value)
 $('access').hidden=!net
 $('networkError').hidden=!!net
 if(!net){
  set('networkError','Collega il PC a una rete privata e riavvia il server.')
  return
 }
 preferred=net.ip
 try{sessionStorage.monitorIP=net.ip}catch{}
 set('address',net.url)
 set('security',net.url.startsWith('https:')?'Connessione cifrata':'Connessione in chiaro. Usa solo una rete fidata.')
 const img=new Image()
 img.alt='QR per aprire FamilyGame su '+net.name
 img.onerror=()=>{
  if(!img.isConnected)return
  set('networkError','QR non disponibile. Usa l’indirizzo o ricarica la pagina.')
  $('networkError').hidden=false
 }
 $('image').replaceChildren(img)
 img.src='/pc/qr?ip='+encodeURIComponent(net.ip)
}
select.onchange=showNetwork

function render(data){
 const signature=JSON.stringify(data.networks)
 if(signature!==previous){
  previous=signature
  networks=data.networks
  select.disabled=!networks.length
  select.replaceChildren(...networks.map(n=>new Option(n.name+' · '+n.ip,n.ip)))
  if(!networks.length)select.add(new Option('Nessuna rete privata',''))
  else select.value=(networks.find(n=>n.ip===preferred)||networks.find(n=>/wi-?fi|wlan/i.test(n.name))||networks[0]).ip
  showNetwork()
 }
 const snapshot=JSON.stringify(data.rooms)
 if(snapshot===roomState)return
 roomState=snapshot
 set('total',String(data.rooms.length))
 $('empty').hidden=!!data.rooms.length
 set('empty','Le stanze appariranno qui quando i giocatori le creeranno dai telefoni.')
 $('rooms').replaceChildren(...data.rooms.map(r=>{
  const row=document.createElement('li')
  function column(title,subtitle){
   const cell=document.createElement('span'),sub=document.createElement('small')
   cell.textContent=title
   sub.textContent=subtitle
   cell.append(sub)
   row.append(cell)
  }
  const timer=r.seconds==null?'':' · '+Math.floor(r.seconds/60)+':'+String(r.seconds%60).padStart(2,'0')
  column(r.code,(giochi[r.game]?.title??'')+' · '+(r.fast?'Collaudo':'Duello'))
  column(stages[r.stage]+timer,r.connected+'/2 collegati')
  return row
 }))
}

async function poll(){
 try{
  const res=await fetch('/pc/status',{signal:AbortSignal.timeout(3500)})
  if(!res.ok)throw Error()
  render(await res.json())
  set('health','Server attivo')
  $('health').classList.add('online')
 }catch{
  previous=roomState=''
  select.disabled=true
  select.replaceChildren(new Option('Reti non disponibili',''))
  $('access').hidden=$('networkError').hidden=true
  $('rooms').replaceChildren()
  set('total','')
  $('empty').hidden=false
  set('empty','Dati non disponibili. Riprovo automaticamente.')
  set('health','Server non raggiungibile')
  $('health').classList.remove('online')
 }
 setTimeout(poll,1000)
}
poll()
