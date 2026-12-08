import {move,zone,doors,sites,contact,sight} from './web/map.js'
export function start(r){
 r.first=r.first==null?Math.random()<.5:!r.first
 const player=runner=>({runner,x:runner?-8:8,z:-2,f:runner?1:0,yaw:runner?1.57:-1.57,ramp:false,dx:0,dz:0})
 Object.assign(r,{ps:[player(r.first),player(!r.first)],stage:'play',t:-4,hits:0,safe:0,exits:[],events:[],serial:0,area:null,round:(r.round||0)+1,pause:null,result:null})
}
export function tick(r,dt,online,now){
 if(r.stage!=='play')return
 const end=result=>{r.result=result;r.stage='end';r.pause=null}
 if(r.pause!=null&&now-r.pause>=60000)return end('cancel')
 if(!online){r.pause??=now;for(const p of r.ps)p.dx=p.dz=0;return}
 if(r.pause!=null){r.pause=null;return}
 r.t+=dt
 if(r.t<0)return
 const [a,b]=r.first?r.ps:[r.ps[1],r.ps[0]]
 if(r.t>= (r.fast?90:660))return end('time')
 if(!r.exits.length&&r.t>=(r.fast?45:480)){
  const pick=s=>s[Math.floor(Math.random()*s.length)]
  const e=pick(sites)
  r.exits=[e,pick(sites.filter(s=>s.f!==e.f))]
 }
 const event=(kind,p,more={})=>r.events.push({kind,x:p.x,z:p.z,f:p.f,runner:p.runner,concealed:p.runner&&r.t<r.safe,n:++r.serial,t:r.t,...more})
 r.events=r.events.filter(e=>r.t-e.t<4)
 let escape=false
 for(const p of r.ps){
  const {x,z}=p
  if(move(p,dt,p.runner&&r.t>=r.safe?r.exits:[]))escape=true
  const run=Math.hypot(p.dx,p.dz)>.59
  if(run&&Math.hypot(x-p.x,z-p.z)>.01&&r.t>=(p.step||0)){event('step',p);p.step=r.t+.34}
  doors.forEach((d,i)=>{
   if(d.f!==p.f||Math.hypot(d.x-p.x,d.z-p.z)>1.12)return
   if(d.side?(x<d.x)!==(p.x<d.x):(z<d.z)!==(p.z<d.z))event(run?'slam':'door',p,{i})
  })
 }
 if(r.t>=r.safe&&contact(a,b)){
  if(++r.hits===3)return end('caught')
  r.safe=r.t+6;a.z=Math.min(11.55,Math.max(-3.55,a.z))
 }else if(escape)return end('out')
 const area=zone(a)+' '+a.f
 if(area!==r.area){r.area=area;r.since=r.t}
 if(r.t-r.since>=20){event('hint',a,{x:null,z:null,place:zone(a)});r.since=r.t}
}

const sounds=new WeakMap()
function eventsFor(r,p,hidden){
 return r.events.flatMap(e=>{
  if(e.runner===p.runner||e.kind==='hint')return [e]
  if(e.kind==='door')return []
  // Freeze the cue at first delivery so moving cannot triangulate old sounds.
  if(!sounds.has(e)){
   const radius=e.kind==='slam'?16:9
   const d=Math.hypot(e.x-p.x,e.z-p.z,(e.f-p.f)*7)
   const angle=Math.round(Math.atan2(e.x-p.x,e.z-p.z)*4/Math.PI)*Math.PI/4
   sounds.set(e,d>radius?null:{kind:e.kind,n:e.n,t:e.t,runner:e.runner,angle,volume:d<radius/3?.9:d<2*radius/3?.55:.2})
  }
  const cue=sounds.get(e)
  if(!cue)return []
  // The door index pins the slam to a spot: only for a door the listener can see.
  const door=doors[e.i]
  return [e.kind==='slam'&&!hidden&&!e.concealed&&door&&sight(p,{...door,ramp:false})?{...cue,i:e.i}:cue]
 })
}
// The opponent's position leaves the server only while it could be on screen (plus a short grace
// against flicker at corners); otherwise just a coarse distance for the heartbeat, within 9 m.
function visible(r,u,i,now){
 const me=r.ps[i],j=1-i,them=r.ps[j]
 const hidden=them.runner&&r.t>=0&&r.t<r.safe
 if(hidden)return {ps:r.ps.map((p,k)=>k===j?null:p),hidden,near:null}
 if(sight(me,them))u.sight=now+400
 if(now<(u.sight??0))return {ps:r.ps,hidden,near:null}
 const d=Math.hypot(them.x-me.x,them.z-me.z,(them.f-me.f)*6)
 return {ps:r.ps.map((p,k)=>k===j?null:p),hidden,near:d<9?Math.round(d):null}
}
// What each player receives: the opponent only while it could be on screen, sounds without coordinates.
export function view(r,u,i,now){
 if(r.stage!=='play'||!r.ps)return {ps:r.ps,near:null,events:[]}
 const v=visible(r,u,i,now)
 return {ps:v.ps,near:v.near,events:v.ps?eventsFor(r,v.ps[i],v.hidden):[]}
}
// Fields that never leave the server.
export const secret=['area','since','events']
export const seconds=r=>Math.max(0,Math.ceil((r.fast?90:660)-Math.max(0,r.t)))
export function input(r,p,m){
 if(![m.dx,m.dz,m.yaw].every(Number.isFinite))return
 p.dx=Math.max(-1,Math.min(1,m.dx));p.dz=Math.max(-1,Math.min(1,m.dz));p.yaw=m.yaw%(2*Math.PI)
}
