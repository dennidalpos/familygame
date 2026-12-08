import {giochi} from './kit/giochi.js'
const games = [
  {id:'inquilini', title:'Gli inquilini', art:'palazzo', color:'#f2ce93', url:'inquilini.html',
   meta:'Duello · 2 giocatori · Fino a 11 min',
   plot:'Tua madre è morta da undici giorni, ma domenica ti ha telefonato. Nel palazzo l’assemblea si riunisce ancora. Articolo 7: chi esce viene sostituito. Per loro tu sei il bambino che nel 1994 non è mai uscito.'},
  {id:'marea', title:'La bassa marea', art:'mare', color:'#a4dbdb', url:'marea.html',
   meta:'Duello · 2 giocatori · Fino a 10 min',
   plot:'Ogni anno il paese restituisce un bambino al mare in cambio di una buona stagione. Stanotte la marea si è ritirata di tre chilometri. Sul fondale asciutto ci sono le case dei bambini sacrificati, con la tavola ancora apparecchiata. Alla lotteria della festa tua figlia ha pescato un numero. È il tuo.'},
  {id:'onda', title:'Fuori onda', art:'radio', color:'#ffae94', url:'onda.html',
   meta:'Duello · 2 giocatori · Fino a 10 min',
   plot:'Conduci la notte di una radio di provincia. Alle 3:17 un’ascoltatrice chiama in diretta e descrive la tua cucina minuto per minuto, mentre qualcuno ci cammina dentro. La regia dice che quella linea è staccata da undici anni. La voce al telefono è la tua.'},
  {id:'negativo', title:'Il negativo', art:'foto', color:'#ddbee5', url:'negativo.html',
   meta:'Duello · 2 giocatori · Fino a 10 min',
   plot:'Al matrimonio di tua sorella, in ogni foto sviluppata c’è una persona in più, ogni volta più vicina a te. Nell’ultimo rullino ti tiene per mano. Nelle foto tu non ci sei più.'}
]
const $ = id => document.getElementById(id)
const rail = $('rail'), dots = $('dots')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const fromHash = () => Math.max(0,games.findIndex(g=>g.id===location.hash.slice(1)))
let current=-1, target=null, settle, offsets=[]
games.forEach((game,i)=>{
  const card=document.createElement('button')
  card.tabIndex=-1
  card.setAttribute('aria-label','Seleziona '+game.title)
  const img=new Image(480,300)
  img.alt='';img.draggable=false
  if(i===fromHash())img.fetchPriority='high'
  img.src=game.art+'.svg'
  card.append(img)
  card.onclick=()=>go(i)
  rail.append(card)
  const dot=document.createElement('button')
  dot.setAttribute('aria-label',game.title)
  dot.onclick=()=>go(i)
  dots.append(dot)
})
function display(i){
  if(i===current)return
  current=i
  const g=games[i]
  document.body.style.setProperty('--accent',g.color)
  $('title').textContent=g.title
  $('meta').textContent=g.meta||'In sviluppo · Solo anteprima'
  $('plot').textContent=g.plot
  if($('play')){
    $('play').hidden=!g.url
    if(g.url)$('play').href=g.url
    else $('play').removeAttribute('href')
  }
  $('count').textContent=String(i+1).padStart(2,'0')+' / '+String(games.length).padStart(2,'0')
  for(const list of [rail,dots])Array.from(list.children).forEach((b,n)=>b.setAttribute('aria-pressed',n===i))
  $('prev').disabled=i===0
  $('next').disabled=i===games.length-1
  if(location.hash!=='#'+g.id)history.replaceState(null,'','#'+g.id)
  if(!reduced.matches)$('detail').animate([{opacity:.48,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:180})
}
function nearest(){
  const x=rail.scrollLeft
  return offsets.reduce((best,n,i)=>Math.abs(n-x)<Math.abs(offsets[best]-x)?i:best,0)
}
function settleSoon(){
  clearTimeout(settle)
  settle=setTimeout(()=>{target=null;display(nearest())},150)
}
function go(i,instant=false){
  i=Math.max(0,Math.min(i,games.length-1))
  target=i
  display(i)
  rail.scrollTo({left:offsets[i],behavior:instant||reduced.matches?'instant':'smooth'})
  settleSoon()
}
function layout(){
  const max=rail.scrollWidth-rail.clientWidth
  offsets=Array.from(rail.children,b=>Math.max(0,Math.min(max,b.offsetLeft+(b.offsetWidth-rail.clientWidth)/2)))
  go(current<0?fromHash():current,true)
}
rail.addEventListener('scroll',()=>{
  if(target===null)display(nearest())
  settleSoon()
},{passive:true})
for(const action of ['pointerdown','wheel'])rail.addEventListener(action,()=>{target=null},{passive:true})
$('prev').onclick=()=>go(current-1)
$('next').onclick=()=>go(current+1)
document.addEventListener('keydown',e=>{
  if(e.target.closest?.('select')||document.querySelector('dialog[open]')||e.altKey||e.metaKey||e.ctrlKey)return
  const i={ArrowLeft:current-1,ArrowRight:current+1,Home:0,End:games.length-1}[e.key]
  if(i==null)return
  e.preventDefault();go(i)
  dots.children[current].focus({preventScroll:true})
})
layout()
new ResizeObserver(layout).observe(rail)
addEventListener('hashchange',()=>go(fromHash(),true))

if($('join')){
  if(location.protocol==='http:')document.querySelector('label[for="code"]').textContent='Codice di 6 cifre · Connessione in chiaro. Usa solo una rete fidata.'
  $('join').onclick=()=>$('roomCode').showModal()
  $('cancel').onclick=()=>$('roomCode').close()
  $('connect').onsubmit=e=>{
    e.preventDefault()
    $('roomCode').close()
    location.href='entra.html#'+$('code').value
  }
  function refresh(){
    let saved=null
    try{saved=JSON.parse(sessionStorage.room||localStorage.room||'null')}catch{}
    const game=giochi[saved?.game??'inquilini']
    $('resumeLink').hidden=!saved?.code||!game
    if(saved?.code&&game){
     $('resumeLink').textContent='Rientra nella stanza '+saved.code+' · '+game.title+' →'
     $('resumeLink').href=game.page+'#resume'
    }
  }
  addEventListener('pageshow',refresh)
  addEventListener('storage',refresh)

}
