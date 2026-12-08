import {space,spawn,zona,things,channels,BOUND} from './mappa.js'
import {pausa,eco,avversario,clampInput} from '../kit/arbitro.js'
// «La bassa marea»: the parent (genitore) against the village (paese).
// The parent takes three things from the sunken houses and climbs back to the shore; the tide returns
// from the lighthouse and slows everyone in the water. The village follows the footprints in the wet
// sand, catches three times, and can ring the feast bell twice to flood the nearest channel.
export const LEN=r=>r.fast?90:600
export const TURN=r=>r.fast?45:330        // the tide turns
export const NEED=3,GRACE=6,PRINT_LIFE=20,FLOOD=30,BELLS=2
// Where the water stands: beyond this z the seabed is under water (from past the lighthouse to the wall).
export function tide(r){
 const t=Math.max(0,r.t),turn=TURN(r),len=LEN(r)
 return t<turn?BOUND.z1+14:BOUND.z1+14-(BOUND.z1+14)*(t-turn)/(len-turn)
}
export const flooded=(r,p)=>p.z>tide(r)||channels.some((c,i)=>(r.flood?.[i]??-1)>r.t&&p.z>c.z0&&p.z<c.z1)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function start(r){
 r.first=r.first==null?Math.random()<.5:!r.first
 const player=role=>({role,...spawn[role],ramp:null,dx:0,dz:0,bells:0,pending:0,wet:false})
 Object.assign(r,{ps:[player(r.first?'genitore':'paese'),player(r.first?'paese':'genitore')],stage:'play',t:-4,
  hits:0,safe:0,taken:[],flood:channels.map(()=>-1),bells:BELLS,prints:[],printAt:null,
  events:[],serial:0,round:(r.round||0)+1,pause:null,result:null,area:null,since:0})
}
export const roles=r=>[r.ps.find(p=>p.role==='genitore'),r.ps.find(p=>p.role==='paese')]
export function input(r,p,m){
 if(!clampInput(p,m))return
 if(p.role==='paese'&&Number.isInteger(m.bells)&&m.bells>p.bells&&m.bells<=p.bells+2){p.pending+=m.bells-p.bells;p.bells=m.bells}
}
export function tick(r,dt,online,now){
 if(r.stage!=='play')return
 const end=result=>{r.result=result;r.stage='end';r.pause=null}
 if(pausa(r,online,now,end))return
 r.t+=dt
 const [G,P]=roles(r)
 if(r.t<0){P.pending=0;return}
 if(r.t>=LEN(r))return end('marea')
 const event=(kind,p,more={})=>r.events.push({kind,x:p.x,z:p.z,f:0,role:p.role,n:++r.serial,t:r.t,...more})
 r.events=r.events.filter(e=>r.t-e.t<4)
 r.prints=r.prints.filter(s=>r.t-s.t<PRINT_LIFE)
 const turning=r.t>=TURN(r)&&r.t-dt<TURN(r)
 if(turning)event('marea',G)
 // The feast bell floods the channel nearest to the village player.
 while(P.pending>0&&r.bells>0){
  P.pending--;r.bells--
  let best=0
  channels.forEach((c,i)=>{if(Math.abs(P.z-(c.z0+c.z1)/2)<Math.abs(P.z-(channels[best].z0+channels[best].z1)/2))best=i})
  r.flood[best]=r.t+FLOOD
  event('campana',P,{channel:best})
 }
 P.pending=0
 let ashore=false
 for(const p of r.ps){
  const {x,z}=p
  p.wet=flooded(r,p)
  space.move(p,dt,p.role==='genitore'?{walk:1.6,run:4,slow:p.wet?.45:1}:{walk:1.6,run:4.2,slow:p.wet?.45:1})
  const run=Math.hypot(p.dx,p.dz)>.59,moved=Math.hypot(x-p.x,z-p.z)>.01
  if(run&&moved&&r.t>=(p.step||0)){event(p.wet?'splash':'step',p);p.step=r.t+.34}
  if(p.role==='genitore'&&p.z<0&&z>=0&&r.taken.length>=NEED)ashore=true
 }
 // Footprints in the wet sand, one every 0.6 m; none in water or while the fog hides the parent.
 if(!G.wet&&G.z>0&&r.t>=r.safe){
  const last=r.printAt
  if(!last||dist(last,G)>=.6){
   const yaw=last?Math.atan2(G.x-last.x,G.z-last.z):G.yaw
   r.printAt={x:G.x,z:G.z};r.prints.push({x:G.x,z:G.z,yaw,t:r.t,side:r.prints.length%2})
  }
 }else r.printAt=null
 // Things on the laid tables.
 for(const s of things)if(!r.taken.includes(s.id)&&dist(G,s)<1.2){
  r.taken.push(s.id);event('preso',G,{thing:s.id})
 }
 if(r.t>=r.safe&&space.contact(G,P,.9)){
  if(++r.hits===3)return end('presa')
  r.safe=r.t+GRACE
 }else if(ashore)return end('riva')
 // Lingering 20 s in one place: the crier calls it out.
 const area=zona(G)
 if(area!==r.area){r.area=area;r.since=r.t}
 if(r.t-r.since>=20){event('hint',G,{place:area});r.since=r.t}
}
export const seconds=r=>Math.max(0,Math.ceil(LEN(r)-Math.max(0,r.t)))
export const secret=['events','prints','printAt','area','since']
// The parent sees the lantern from afar; the village sees the parent only close by, in its light.
const sees=(me,them)=>space.sight(me,them,me.role==='paese'?14:30)
export function view(r,u,i,now){
 if(r.stage!=='play'||!r.ps)return {ps:r.ps,near:null,events:[],prints:[]}
 const p=r.ps[i]
 const hidden=p.role==='paese'&&r.t>=0&&r.t<r.safe
 const v=avversario(r,u,i,now,sees,dist,hidden)
 const events=r.events.flatMap(e=>{
  const mine=e.role===p.role
  if(e.kind==='hint')return mine?[]:[{kind:'hint',n:e.n,t:e.t,place:e.place}]
  if(e.kind==='preso')return [mine?{kind:e.kind,n:e.n,t:e.t,thing:e.thing}:{kind:e.kind,n:e.n,t:e.t}]
  if(e.kind==='campana')return [{kind:e.kind,n:e.n,t:e.t,channel:e.channel}]
  if(e.kind==='marea')return [{kind:e.kind,n:e.n,t:e.t}]
  if(mine)return []
  const c=eco(e,p,e.kind==='splash'?14:10,dist)
  return c?[c]:[]
 })
 // Only the village reads the sand, and only near its lantern.
 const prints=p.role==='paese'?r.prints.filter(s=>dist(s,p)<22).map(s=>[Math.round(s.x*10)/10,Math.round(s.z*10)/10,Math.round(s.yaw*100)/100,Math.round(r.t-s.t),s.side]):[]
 return {ps:v.ps,near:v.near,events,prints,tide:Math.round(tide(r)*10)/10}
}
