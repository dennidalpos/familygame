// Per-story voice clips, corresponding subtitles,
// extra synthesized sounds, theme files (null = drone only) and the drone's pitches.
export function sound(button,{dir='voce/',captions={},sounds={},themes={},drone:pitches=[41.2,41.7,61.8]}={}){
 let ctx,bus,musicBus,voiceBus,reverb,music,muted=false,theme=null,musicRequest=0
 let voice=null,pending=null,captionTimer,roundKey='',spoken=new Set(),onVoice=()=>{},drone=null,nextBeat=0,nextBreath=0,nextCreak=0
 const buffers=new Map()
 function load(file){
  if(!buffers.has(file)){
   const promise=fetch(file).then(res=>{
    if(!res.ok)throw Error(file)
    return res.arrayBuffer()
   }).then(bytes=>ctx.decodeAudioData(bytes)).catch(()=>{buffers.delete(file);return null})
   buffers.set(file,promise)
  }
  return buffers.get(file)
 }
 const live=()=>ctx&&ctx.state==='running'&&!muted&&!document.hidden
 // A generated room: two seconds of decaying, darkening noise.
 function impulse(seconds=2.4){
  const rate=ctx.sampleRate,len=rate*seconds,buf=ctx.createBuffer(2,len,rate)
  for(let c=0;c<2;c++){
   const d=buf.getChannelData(c);let lp=0
   for(let i=0;i<len;i++){const t=i/len;lp+=(Math.random()*2-1-lp)*(.55-.45*t);d[i]=lp*Math.pow(1-t,2.6)}
  }
  return buf
 }
 function changeMusic(){
  const request=++musicRequest
  if(music){
   const {source,gain}=music
   const now=ctx.currentTime,level=gain.gain.value
   gain.gain.cancelScheduledValues(now)
   gain.gain.setValueAtTime(level,now)
   gain.gain.linearRampToValueAtTime(0,now+.25)
   source.stop(ctx.currentTime+.26);music=null
  }
  setDrone(!!theme&&live())
  if(!ctx||!theme||muted||document.hidden)return
  const file=Object.hasOwn(themes,theme)?themes[theme]:theme+'.mp3'
  if(!file)return
  load(file).then(buffer=>{
   if(!buffer||request!==musicRequest)return
   const source=ctx.createBufferSource(),gain=ctx.createGain(),now=ctx.currentTime
   source.buffer=buffer;source.loop=true;source.playbackRate.value=.94
   gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.24,now+.65)
   source.connect(gain).connect(musicBus)
   source.onended=()=>{source.disconnect();gain.disconnect()}
   source.start();music={source,gain}
  })
 }
 // Low drone and wind under the music while a match runs.
 function setDrone(on){
  if(!ctx||!!drone===on)return
  if(!on){const d=drone;drone=null;d.gain.gain.setTargetAtTime(0,ctx.currentTime,.3);setTimeout(()=>d.nodes.forEach(n=>{try{n.stop()}catch{}}),1500);return}
  const gain=ctx.createGain(),filter=ctx.createBiquadFilter(),nodes=[]
  gain.gain.value=0;gain.gain.setTargetAtTime(1,ctx.currentTime,1.5)
  filter.type='lowpass';filter.frequency.value=180;filter.connect(gain).connect(musicBus)
  for(const hz of pitches){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sawtooth';o.frequency.value=hz;g.gain.value=.035;o.connect(g).connect(filter);o.start();nodes.push(o)}
  const lfo=ctx.createOscillator(),depth=ctx.createGain();lfo.frequency.value=.07;depth.gain.value=90;lfo.connect(depth).connect(filter.frequency);lfo.start();nodes.push(lfo)
  const noise=ctx.createBufferSource(),nb=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),d=nb.getChannelData(0)
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  noise.buffer=nb;noise.loop=true
  const band=ctx.createBiquadFilter(),wind=ctx.createGain();band.type='bandpass';band.frequency.value=420;band.Q.value=.8;wind.gain.value=.025
  const sweep=ctx.createOscillator(),sd=ctx.createGain();sweep.frequency.value=.045;sd.gain.value=260;sweep.connect(sd).connect(band.frequency);sweep.start();nodes.push(sweep)
  noise.connect(band).connect(wind).connect(gain);noise.start();nodes.push(noise)
  drone={gain,nodes}
 }
 function setTheme(next){
  if(theme===next)return
  theme=next;changeMusic()
 }
 function stopVoice(){
  pending=null;clearTimeout(captionTimer)
  if(voice){const v=voice;voice=null;v.source?.stop()}
  onVoice(null)
  if(ctx)musicBus.gain.setTargetAtTime(1,ctx.currentTime,.18)
 }
 function icon(){
  button.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9h4l5-5v16l-5-5H3z '+(muted||!ctx?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8 M19 5q7 7 0 14')+'"/></svg>'
  button.setAttribute('aria-label',muted||!ctx?'Attiva audio':'Disattiva audio')
 }
 function unlock(){
  if(!ctx){
   ctx=new AudioContext();bus=ctx.createGain();bus.gain.value=.7;bus.connect(ctx.destination)
   musicBus=ctx.createGain();musicBus.connect(bus)
   reverb=ctx.createConvolver();reverb.buffer=impulse()
   const wet=ctx.createGain();wet.gain.value=.32;reverb.connect(wet).connect(bus)
   voiceBus=ctx.createGain();voiceBus.connect(bus)
   load('apparizione.wav');changeMusic()
  }
  ctx.resume().catch(()=>{});icon()
 }
 button.onclick=()=>{
  if(ctx&&ctx.state==='running')muted=!muted
  else muted=false
  const initialized=!!ctx
  unlock();bus.gain.value=muted?0:.7
  if(muted)stopVoice()
  if(initialized)changeMusic()
 }
 const enable=e=>{if(!button.contains(e.target)&&!muted&&ctx?.state!=='running')unlock()}
 document.addEventListener('pointerup',enable)
 document.addEventListener('keydown',enable)
 document.addEventListener('visibilitychange',()=>{
  if(ctx)bus.gain.value=muted||document.hidden?0:.7
  if(document.hidden){stopVoice();setTheme(null)}
 })
 icon()
 // The two phones keep independent dialogue histories, including across a reload.
 function beginRound(code,round,index){
  roundKey=[code,round,index].join('/')
  let saved
  try{saved=JSON.parse(sessionStorage.getItem('dialogo'))}catch{}
  spoken=new Set(saved?.key===roundKey&&Array.isArray(saved.ids)?saved.ids:[])
 }
 function say(id,priority=1){
  if(document.hidden||!captions[id])return false
  if(spoken.has(id)||voice?.id===id||pending?.id===id)return true
  const item={id,priority,expires:performance.now()+5000}
  if(voice&&priority<=voice.priority){
   if(priority>=3&&(!pending||priority>=pending.priority))pending=item
   return true
  }
  stopVoice()
  start(item)
  return true
 }
 function start(item){
  voice=item
  const finish=()=>{
   if(voice!==item)return
   voice=null;onVoice(null)
   const next=pending;pending=null
   if(next&&performance.now()<next.expires){start(next);return}
   if(ctx)musicBus.gain.setTargetAtTime(1,ctx.currentTime,.25)
  }
  function display(seconds){
   spoken.add(item.id)
   try{sessionStorage.setItem('dialogo',JSON.stringify({key:roundKey,ids:[...spoken]}))}catch{}
   onVoice(item.id,seconds)
  }
  function subtitleOnly(){
   const seconds=Math.max(2,captions[item.id].length/16)
   display(seconds);captionTimer=setTimeout(finish,seconds*1000)
  }
  if(!live()){subtitleOnly();return}
  load(dir+item.id+'.mp3').then(buffer=>{
   if(voice!==item)return
   if(!buffer||!live()){subtitleOnly();return}
   const source=ctx.createBufferSource()
   source.buffer=buffer;item.source=source
   source.connect(voiceBus)
   musicBus.gain.setTargetAtTime(.22,ctx.currentTime,.05)
   display(buffer.duration)
   source.onended=()=>{source.disconnect();finish()}
   source.start()
  })
 }
 function play(kind,angle=0,volume=1){
  if(!live())return
  if(kind==='scare'){
   const at=ctx.currentTime
   load('apparizione.wav').then(buffer=>{
    if(!buffer||!live()||!theme||ctx.currentTime-at>.15)return
    const source=ctx.createBufferSource(),gain=ctx.createGain()
    source.buffer=buffer;gain.gain.value=.62
    source.connect(gain).connect(bus);source.onended=()=>{source.disconnect();gain.disconnect()}
    source.start()
   })
   return
  }
  const pan=ctx.createPanner()
  pan.panningModel='HRTF';pan.setPosition(Math.sin(angle),0,-Math.cos(angle))
  pan.connect(bus);pan.connect(reverb)
  const tone=(hz,end,gain,len,delay=0,type='sine')=>{
   const t=ctx.currentTime+delay,g=ctx.createGain(),o=ctx.createOscillator()
   o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+len)
   g.gain.setValueAtTime(gain*volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+len)
   o.connect(g).connect(pan);o.start(t);o.stop(t+len)
  }
  if(kind==='cup')for(const t of [0,.43,.86]){tone(1890,1880,.12,.67,t);tone(3144,3144,.05,.35,t)}
  if(kind==='step'){tone(180,48,.38,.24);tone(300,80,.06,.1,.03,'triangle')}
  if(kind==='slam'){tone(390,75,.28,.44,0,'triangle');tone(146,46,.52,.7,.04);tone(770,200,.08,.13,.08,'sawtooth')}
  if(kind==='bell'){tone(455,453,.2,2);tone(672,664,.13,2,.25);tone(229,227,.12,2.5,.1)}
  if(kind==='hit'){tone(345,61,.22,1,0,'triangle');tone(88,34,.55,2);tone(1200,90,.08,.6,0,'sawtooth')}
  if(kind==='creak'){tone(95+Math.random()*40,70,.09,.9,0,'sawtooth');tone(140,105,.05,.7,.15,'square')}
  // An old wall phone: two bursts of a 25 Hz-modulated bell, twice.
  if(kind==='phone')for(const t of [0,.42,2.4,2.82])for(let i=0;i<9;i++){tone(1180,1170,.07,.04,t+i*.04,'square');tone(1520,1510,.04,.04,t+i*.04+.02,'square')}
  // Three knocks on wood, the last one slower.
  if(kind==='knock')for(const t of [0,.32,.86]){tone(150,60,.5,.16,t,'triangle');tone(420,120,.12,.05,t)}
  // A burst of television static from behind a door.
  if(kind==='static'){
   const len=1.4,b=ctx.createBuffer(1,ctx.sampleRate*len,ctx.sampleRate),d=b.getChannelData(0)
   for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.min(1,i/2000,(d.length-i)/6000)
   const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
   f.type='bandpass';f.frequency.value=2600;f.Q.value=.6;g.gain.value=.12*volume
   src.buffer=b;src.connect(f).connect(g).connect(pan);src.start()
  }
  sounds[kind]?.({ctx,tone,pan,volume,bus})
  setTimeout(()=>pan.disconnect(),8000)
 }
 // Called every frame: heartbeat and breath follow the danger, creaks fill silence.
 function tick(danger=0,running=false){
  if(!live()||!theme)return
  const now=ctx.currentTime
  if(danger>.05&&now>=nextBeat){
   const bpm=62+danger*95,v=.25+.75*danger
   const thump=(t,g)=>{const o=ctx.createOscillator(),a=ctx.createGain();o.frequency.setValueAtTime(62,t);o.frequency.exponentialRampToValueAtTime(34,t+.16)
    a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(g,t+.012);a.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(a).connect(bus);o.start(t);o.stop(t+.22)}
   thump(now+.02,.9*v);thump(now+.3,.55*v)
   nextBeat=now+60/bpm
  }
  if(running&&danger>.25&&now>=nextBreath){
   const src=ctx.createBufferSource(),len=.5,b=ctx.createBuffer(1,ctx.sampleRate*len,ctx.sampleRate),d=b.getChannelData(0)
   for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/d.length)
   const f=ctx.createBiquadFilter(),g=ctx.createGain();f.type='bandpass';f.frequency.value=900+Math.random()*500;f.Q.value=1.4;g.gain.value=.16*danger
   src.buffer=b;src.connect(f).connect(g).connect(bus);src.start();nextBreath=now+.7+Math.random()*.25
  }
  if(now>=nextCreak){
   if(nextCreak&&!voice)play('creak',Math.random()*6.28,.35)
   nextCreak=now+9+Math.random()*16
  }
 }
 return {play,setTheme,stopVoice,say,beginRound,tick,onVoice:fn=>onVoice=fn}
}
