import {space,spawn,room,rooms,gestures,nastri} from './mappa.js'
import {pausa,clampInput} from '../kit/arbitro.js'
// «Fuori onda»: the night host (conduttore) against the presence (presenza) in the host's flat.
// The presence walks the flat and repeats the gestures the caller describes on air: four of six win.
// The host, from the studio, turns the dial across the rooms: the signal grows where the presence is
// and moves. Sending silence on air into a room pushes the presence back (three times win), and so
// does holding the line until dawn. Answering the calls on the three lines earns silences;
// a call left ringing cuts the signal for a while.
export const LEN=r=>r.fast?90:600
export const NEED=4,HITS=3,GRACE=6,HOLD=2.5,REACH=1.2,DELAY=1.2,RING=8,OUTAGE=10,CHARGES=2,MAX_CHARGES=3
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const firstCall=r=>r.fast?10:20
const nextCall=r=>r.t+(r.fast?20+Math.random()*5:35+Math.random()*15)
// Where the dial points: one band per room, in the order of rooms[].
export const band=i=>i/(rooms.length-1)
// The stations drift slowly: the host has to keep fine-tuning.
export const drift=r=>.035*Math.sin(Math.max(0,r.t)/23)
export const quality=(tune,i,d=0)=>Math.max(0,1-Math.abs(tune-band(i)-d)*14)
export function start(r){
 r.first=r.first==null?Math.random()<.5:!r.first
 const host={role:'conduttore',f:0,x:0,z:0,yaw:0,ramp:null,dx:0,dz:0,tune:band(3),silences:0,answers:0,ask:null,pick:null}
 const ghost={role:'presenza',...spawn.presenza,ramp:null,dx:0,dz:0,act:.25}
 Object.assign(r,{ps:r.first?[host,ghost]:[ghost,host],stage:'play',t:-4,
  nastro:nastri[Math.floor(Math.random()*nastri.length)],done:[],doing:null,hits:0,safe:0,charges:CHARGES,pend:null,call:null,next:firstCall(r),out:0,
  events:[],serial:0,round:(r.round||0)+1,pause:null,result:null,last:false})
}
export const roles=r=>[r.ps.find(p=>p.role==='conduttore'),r.ps.find(p=>p.role==='presenza')]
export function input(r,p,m){
 if(!clampInput(p,m))return
 if(p.role!=='conduttore')return
 if(Number.isFinite(m.tune))p.tune=Math.max(0,Math.min(1,m.tune))
 if(Number.isInteger(m.silences)&&m.silences===p.silences+1&&Number.isInteger(m.room)&&m.room>=0&&m.room<rooms.length){p.silences=m.silences;p.ask=m.room}
 if(Number.isInteger(m.answers)&&m.answers===p.answers+1&&Number.isInteger(m.line)&&m.line>=1&&m.line<=3){p.answers=m.answers;p.pick=m.line}
}
export function tick(r,dt,online,now){
 if(r.stage!=='play')return
 const end=result=>{r.result=result;r.stage='end';r.pause=null}
 if(pausa(r,online,now,end))return
 r.t+=dt
 const [C,P]=roles(r)
 if(r.t<0){C.ask=C.pick=null;return}
 if(r.t>=LEN(r))return end('alba')
 const event=(kind,more={})=>r.events.push({kind,n:++r.serial,t:r.t,...more})
 r.events=r.events.filter(e=>r.t-e.t<4)
 if(!r.last&&r.t>=LEN(r)-60){r.last=true;event('ultimo')}
 // The presence moves; how much it stirs the needle.
 const {x,z}=P
 space.move(P,dt,{walk:1.6,run:3.6,slow:1})
 const moved=Math.hypot(x-P.x,z-P.z)>.01
 P.act=r.doing?1:moved?(Math.hypot(P.dx,P.dz)>.59?.9:.6):.25
 // Gestures: stand at the spot long enough.
 const g=gestures[r.nastro[r.done.length]]
 if(!g||dist(g,P)>=REACH)r.doing=null
 else if(r.doing?.id!==g.id)r.doing={id:g.id,since:r.t}
 else if(r.t-r.doing.since>=HOLD){
  r.done.push(g.id);r.doing=null;event('gesto',{id:g.id,room:rooms.indexOf(g.room)})
  if(r.done.length>=NEED)return end('gesti')
 }
 // Calls on the three lines.
 if(C.pick!=null){
  if(r.call&&C.pick===r.call.line){event('risposta',{line:r.call.line});r.charges=Math.min(MAX_CHARGES,r.charges+1);r.call=null;r.next=nextCall(r)}
  C.pick=null
 }
 if(r.call&&r.t>=r.call.until){event('persa',{line:r.call.line});r.out=r.t+OUTAGE;r.call=null;r.next=nextCall(r)}
 if(!r.call&&r.t>=r.next){r.call={line:1+Math.floor(Math.random()*3),until:r.t+RING};event('chiamata',{line:r.call.line})}
 // Silence on air: announced at once, lands a moment later.
 if(C.ask!=null){
  if(!r.pend&&r.charges>0&&r.t>=r.out){r.charges--;r.pend={room:C.ask,at:r.t+DELAY};event('silenzio',{room:C.ask})}
  C.ask=null
 }
 if(r.pend&&r.t>=r.pend.at){
  const hit=room(P)===r.pend.room&&r.t>=r.safe
  if(hit){
   r.hits++;r.safe=r.t+GRACE;r.doing=null
   Object.assign(P,{x:spawn.presenza.x,z:spawn.presenza.z,yaw:spawn.presenza.yaw,dx:0,dz:0})
   event('colpo',{room:r.pend.room,hits:r.hits})
   r.pend=null
   if(r.hits>=HITS)return end('silenzi')
  }else{event('mancato',{room:r.pend.room});r.pend=null}
 }
}
export const seconds=r=>Math.max(0,Math.ceil(LEN(r)-Math.max(0,r.t)))
export const secret=['events','doing','next','last','nastro']
// What the needle shows on the host's band: the presence's room, how well tuned, how much it stirs.
export function signal(r){
 if(r.t<r.out)return null
 const [C,P]=roles(r)
 if(r.t<r.safe)return Math.round(Math.random()*.08*100)/100
 const s=quality(C.tune,room(P),drift(r))*P.act+(Math.random()*2-1)*.08
 return Math.round(Math.max(0,Math.min(1,s))*100)/100
}
export function view(r,u,i,now){
 if(r.stage!=='play'||!r.ps)return {ps:r.ps,near:null,events:[]}
 const p=r.ps[i],j=1-i
 const events=r.events.map(e=>({...e}))
 const ps=r.ps.map((q,k)=>k===j?null:q)
 if(p.role==='conduttore')return {ps,near:null,events,signal:signal(r),doing:null}
 // The presence hears how close the host's dial is to its own room.
 const ascolto=r.t<r.out?0:Math.round(quality(r.ps[j].tune,room(p),drift(r))*10)/10
 return {ps,near:null,events,ascolto,prossimo:r.nastro[r.done.length],doing:r.doing?{id:r.doing.id,left:Math.max(0,Math.round((HOLD-(r.t-r.doing.since))*10)/10)}:null}
}
