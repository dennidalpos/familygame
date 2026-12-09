// Server-side helpers shared by the duels of the new stories (also imported by unit tests).
// Pause after a disconnection: frozen for up to 60 s, then cancelled. Returns true while the match is held.
export function pausa(r,online,now,end){
 if(r.pause!=null&&now-r.pause>=60000){end('cancel');return true}
 if(!online){r.pause??=now;for(const p of r.ps)p.dx=p.dz=0;return true}
 if(r.pause!=null){r.pause=null;return true}
 return false
}
// A sound heard by another player: frozen at first delivery (so moving cannot triangulate it),
// only a direction in eighths of a turn and a coarse volume, or nothing beyond the radius.
const cues=new WeakMap()
export function eco(e,p,radius,dist){
 if(!cues.has(e)){
  const d=dist(e,p)
  const angle=Math.round(Math.atan2(e.x-p.x,e.z-p.z)*4/Math.PI)*Math.PI/4
  cues.set(e,d>radius?null:{kind:e.kind,n:e.n,t:e.t,angle,volume:d<radius/3?.9:d<2*radius/3?.55:.2})
 }
 return cues.get(e)
}
// The opponent's position leaves the server only while it could be on screen (plus a short grace
// against flicker at corners); otherwise a rounded distance within 9 m for the heartbeat.
export function avversario(r,u,i,now,sight,dist,hidden=false){
 const me=r.ps[i],j=1-i,them=r.ps[j]
 if(hidden)return {ps:r.ps.map((p,k)=>k===j?null:p),near:null}
 if(sight(me,them))u.sight=now+400
 if(now<(u.sight??0))return {ps:r.ps,near:null}
 const d=dist(them,me)
 return {ps:r.ps.map((p,k)=>k===j?null:p),near:d<9?Math.round(d):null}
}
export const clampInput=(p,m)=>{
 if(![m.dx,m.dz,m.yaw].every(Number.isFinite))return false
 p.dx=Math.max(-1,Math.min(1,m.dx));p.dz=Math.max(-1,Math.min(1,m.dz));p.yaw=m.yaw%(2*Math.PI)
 return true
}
