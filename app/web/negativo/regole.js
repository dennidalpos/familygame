import {space,spawn,zona} from './mappa.js'
import {pausa,eco,avversario,clampInput} from '../kit/arbitro.js'
// «Il negativo»: the photographer (foto) against the extra guest (ospite).
// The guest moves only while out of the photographer's sight; three photos of the guest from
// close up (negativi) win for the photographer; three hands taken from behind (mani), the end
// of the reception or an empty camera win for the guest.
export const LEN=r=>r.fast?90:600
const FREEZE=.9
export const FRAME=.36,SHOT_RANGE=7,COOLDOWN=1.2,GRACE=6,DEVELOP=4
export const pose=r=>r.fast?8:12
export const puoSviluppare=r=>r.rullini>0&&r.pose<pose(r)/2
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,space.height(a)-space.height(b))
export function start(r){
 r.first=r.first==null?Math.random()<.5:!r.first
 const player=role=>({role,...spawn[role],ramp:null,dx:0,dz:0,shots:0,pending:false,frozen:false})
 Object.assign(r,{ps:[player(r.first?'foto':'ospite'),player(r.first?'ospite':'foto')],stage:'play',t:-4,
  pose:pose(r),rullini:2,negativi:0,mani:0,safe:0,shotAt:-Infinity,develop:0,look:Math.floor(Math.random()*5),
  events:[],serial:0,round:(r.round||0)+1,pause:null,result:null,areas:{},since:{}})
}
export const roles=r=>{const f=r.ps.find(p=>p.role==='foto'),o=r.ps.find(p=>p.role==='ospite');return [f,o]}
export function input(r,p,m){
 if(!clampInput(p,m))return
 // Shots are counted by the client: a higher count asks for one more shot.
 if(p.role==='foto'&&Number.isInteger(m.shots)&&m.shots>p.shots&&m.shots<=p.shots+3){p.shots=m.shots;p.pending=true}
}
export function tick(r,dt,online,now){
 if(r.stage!=='play')return
 const end=result=>{r.result=result;r.stage='end';r.pause=null}
 if(pausa(r,online,now,end))return
 r.t+=dt
 if(r.t<0){for(const p of r.ps)p.pending=false;return}
 if(r.t>=LEN(r))return end('time')
 const [F,O]=roles(r)
 const event=(kind,p,more={})=>r.events.push({kind,x:p.x,z:p.z,f:p.f,role:p.role,n:++r.serial,t:r.t,...more})
 r.events=r.events.filter(e=>r.t-e.t<4)
 const grace=r.t<r.safe
 // Seen by the photographer: the guest is a statue. Not during the grace after a photo or a hand.
 O.frozen=!grace&&space.seen(F,O,FREEZE,18)
 if(O.frozen)O.dx=O.dz=0
 for(const p of r.ps){
  const {x,z}=p
  space.move(p,dt,p.role==='foto'?{walk:1.65,run:3.6}:{walk:1.5,run:4.2})
  const run=Math.hypot(p.dx,p.dz)>.59
  if(run&&Math.hypot(x-p.x,z-p.z)>.01&&r.t>=(p.step||0)){event('step',p);p.step=r.t+.34}
 }
 // The shutter.
 if(F.pending){
  F.pending=false
  if(r.negativi<3&&r.pose>0&&r.t-r.shotAt>=COOLDOWN){
   r.pose--;r.shotAt=r.t
   const inframe=space.seen(F,O,FRAME,30),d=dist(F,O)
   const hit=inframe&&d<=SHOT_RANGE&&!grace
   event('scatto',F,{shot:F.shots,hit,inframe,grace:inframe&&d<=SHOT_RANGE&&grace,d:Math.round(d),yaw:F.yaw})
   if(hit){
    r.safe=r.t+GRACE
    r.negativi++
    if(r.negativi===3)r.develop=0
   }
  }
 }
 // A hand taken from behind.
 if(!grace&&!O.frozen&&space.contact(F,O,.9)){
  event('mano',O)
  r.safe=r.t+GRACE
  if(++r.mani===3)return end('mani')
 }
 // The darkroom: a few seconds there develop the film and load a new roll.
 if(zona(F)==='Camera oscura'&&(r.negativi===3||puoSviluppare(r))){
  r.develop+=dt
  if(r.develop>=DEVELOP){
   if(r.negativi===3)return end('negativi')
   r.develop=0;r.rullini--;r.pose+=r.fast?3:5
   event('sviluppo',F,{place:zona(O),of:O.f})
  }
 }else r.develop=0
 if(r.negativi<3&&r.pose===0&&r.rullini===0&&r.t-r.shotAt>.3)return end('pellicola')
 // Whoever lingers 25 s in one place is given away to the other.
 for(const p of r.ps){
  const area=zona(p)+' '+p.f
  if(area!==r.areas[p.role]){r.areas[p.role]=area;r.since[p.role]=r.t}
  if(r.t-r.since[p.role]>=25){event('hint',p,{place:zona(p),of:p.f});r.since[p.role]=r.t}
 }
}
export const seconds=r=>Math.max(0,Math.ceil(LEN(r)-Math.max(0,r.t)))
export const secret=['events','areas','since','shotAt','develop']
// Per player: the opponent only in sight; sounds as directions; hints and results to whom they concern.
export function view(r,u,i,now){
 if(r.stage!=='play'||!r.ps)return {ps:r.ps,near:null,events:[]}
 const p=r.ps[i],them=r.ps[1-i]
 const v=avversario(r,u,i,now,(a,b)=>space.sight(a,b,22),dist)
 const events=r.events.flatMap(e=>{
  const mine=e.role===p.role
  if(e.kind==='hint')return mine?[]:[{kind:'hint',n:e.n,t:e.t,place:e.place,of:e.of}]
  if(e.kind==='sviluppo')return [mine?{kind:e.kind,n:e.n,t:e.t,place:e.place,of:e.of}:{kind:e.kind,n:e.n,t:e.t}]
  if(e.kind==='mano')return [{kind:e.kind,n:e.n,t:e.t}]
  if(e.kind==='scatto'){
   if(mine)return [{kind:e.kind,n:e.n,t:e.t,shot:e.shot,hit:e.hit,inframe:e.inframe,grace:e.grace,d:e.d}]
   const c=eco(e,p,30,dist)
   return c?[{...c,hit:e.hit}]:[]
  }
  if(mine)return []
  const c=eco(e,p,e.kind==='step'?9:16,dist)
  return c?[c]:[]
 })
 return {ps:v.ps,near:v.near,events,them:them.role,sviluppo:p.role==='foto'?r.develop:undefined}
}
