// Shared physics for every story: boxes on storeys, stair ramps, contact and line of sight.
// Runs on the server (rules) and in the browser (prediction). Coordinates in metres.
// floors[f] = {bound:{x0,x1,z0,z1}, solids:[{x,z,a,b,h?}]}  (a along x, b along z, h in metres, default 3)
// stairs = [{f,x0,x1,z0,z1,up}]  a ramp on storey f rising to f+1; up=+1 climbs toward z1, -1 toward z0.
// The designer closes each ramp with solids on both storeys except at its foot (f) and its head (f+1).
// Two ramps may share a footprint (one storey's head over the next one's foot): the side a body
// comes from picks the ramp. Solid flags: clear = does not block sight; landing = ignored by
// contact and sight while a body is on a ramp. sightRise: the largest height gap still in sight, in storeys.
export function spazio({H=3.2,floors,stairs=[],sightRise=.7}){
 const solids=floors.map(fl=>fl.solids)
 const tall=floors.map(fl=>fl.solids.filter(o=>(o.h??3)>=1.5))
 const onRamp=(...bodies)=>bodies.some(b=>b.ramp!=null)
 const hits=(x,z,o,r)=>Math.abs(x-o.x)<o.a/2+r&&Math.abs(z-o.z)<o.b/2+r
 const inside=(s,x,z)=>x>s.x0&&x<s.x1&&z>s.z0&&z<s.z1
 const rise=(s,z)=>Math.max(0,Math.min(1,s.up>0?(z-s.z0)/(s.z1-s.z0):(s.z1-z)/(s.z1-s.z0)))
 function height(p){
  const s=p.ramp!=null?stairs[p.ramp]:null
  return H*(s?s.f+rise(s,p.z):p.f)
 }
 function blocked(p,x,z,radius=.29,pass){
  const s=p.ramp!=null?stairs[p.ramp]:null
  if(s)return x<s.x0+radius||x>s.x1-radius
  const b=floors[p.f].bound
  if((x<b.x0+radius||x>b.x1-radius||z<b.z0+radius||z>b.z1-radius)&&!pass?.(p,x,z))return true
  return solids[p.f].some(o=>hits(x,z,o,radius))
 }
 // Moves p by its input (dx,dz ∈ [-1,1]); a light push walks, beyond .59 runs.
 // Returns true when the step was taken in full. pass(p,x,z) lets a step leave the bound (a doorway).
 function move(p,dt,{walk=1.65,run=4,slow=1,pass}={}){
  const m=Math.hypot(p.dx,p.dz)
  if(!m)return false
  const speed=(m<=.59?walk*m/.59:run)*slow
  let full=true
  for(const axis of ['x','z']){
   let x=p.x,z=p.z
   if(axis==='x')x+=p.dx/m*speed*dt
   else z+=p.dz/m*speed*dt
   if(x===p.x&&z===p.z)continue
   if(blocked(p,x,z,.29,pass)){full=false;continue}
   const from=p.z
   p.x=x;p.z=z
   if(p.ramp!=null){
    const s=stairs[p.ramp],t=s.up>0?(z-s.z0)/(s.z1-s.z0):(s.z1-z)/(s.z1-s.z0)
    if(t>=1){p.ramp=null;p.f=s.f+1}
    else if(t<=0){p.ramp=null;p.f=s.f}
   }else{
    const foot=s=>s.up>0?from<=s.z0:from>=s.z1
    const near=stairs.map((s,i)=>i).filter(i=>(stairs[i].f===p.f||stairs[i].f+1===p.f)&&inside(stairs[i],x,z))
    const i=near.find(i=>stairs[i].f===p.f?foot(stairs[i]):!foot(stairs[i]))??near[0]
    if(i!=null){p.f=stairs[i].f;p.ramp=i}
   }
  }
  return full
 }
 const level=p=>height(p)/H
 // Two bodies touch within reach, with nothing solid in between.
 function contact(p,q,reach=.86){
  if(Math.hypot(p.x-q.x,p.z-q.z,height(p)-height(q))>reach)return false
  const f=p.ramp!=null?stairs[p.ramp].f:p.f,ramp=onRamp(p,q)
  for(let i=1;i<8;i++){
   const t=i/8
   if(tall[f].some(o=>!(ramp&&o.landing)&&hits(p.x+(q.x-p.x)*t,p.z+(q.z-p.z)*t,o,.01)))return false
  }
  return true
 }
 // Line of sight through tall solids only (three parallel rays, generous on purpose).
 function sight(p,q,max=Infinity){
  if(Math.abs(height(p)-height(q))>H*sightRise)return false
  const dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)
  if(l>max)return false
  if(l<.5)return true
  const fs=new Set([p,q].map(o=>o.ramp!=null?stairs[o.ramp].f:o.f))
  const ramp=onRamp(p,q),solid=[...fs].flatMap(f=>tall[f]??[]).filter(o=>!o.clear&&!(ramp&&o.landing))
  const nx=-dz/l*.25,nz=dx/l*.25,steps=Math.ceil(l/.1)
  return [-1,0,1].some(k=>{
   for(let i=1;i<steps;i++){
    const t=i/steps,x=p.x+dx*t+nx*k,z=p.z+dz*t+nz*k
    if(solid.some(o=>hits(x,z,o,0)))return false
   }
   return true
  })
 }
 // Whether q stands inside p's view cone (half-angle in radians) and in sight.
 function seen(p,q,half=.62,max=Infinity){
  const a=Math.atan2(q.x-p.x,q.z-p.z)-p.yaw
  if(Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))>half)return false
  return sight(p,q,max)
 }
 const free=(f,x,z,r=.35)=>!blocked({f,ramp:null},x,z,r)
 return {H,floors,stairs,height,level,move,contact,sight,seen,free,blocked}
}
// Breadth-first routes on a 1 m grid of one storey set: distance field toward targets.
export function campo(sp,targets,{step=1}={}){
 const key=(f,x,z)=>f+':'+Math.round(x/step)+':'+Math.round(z/step)
 const dist=new Map(),queue=[]
 for(const t of targets){
  const k=key(t.f,t.x,t.z);if(dist.has(k))continue
  dist.set(k,{d:0,x:Math.round(t.x/step)*step,z:Math.round(t.z/step)*step,f:t.f,next:null,target:t});queue.push(k)
 }
 for(let i=0;i<queue.length;i++){
  const n=dist.get(queue[i])
  const near=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>({f:n.f,x:n.x+a*step,z:n.z+b*step}))
  // Stairs link the foot on one storey with the head on the next.
  for(const s of sp.stairs){
   const cx=(s.x0+s.x1)/2,foot={x:cx,z:s.up>0?s.z0-.6:s.z1+.6},head={x:cx,z:s.up>0?s.z1+.6:s.z0-.6}
   if(n.f===s.f&&Math.hypot(n.x-foot.x,n.z-foot.z)<step*.8)near.push({f:s.f+1,...head,stair:true})
   if(n.f===s.f+1&&Math.hypot(n.x-head.x,n.z-head.z)<step*.8)near.push({f:s.f,...foot,stair:true})
  }
  for(const m of near){
   const k=key(m.f,m.x,m.z)
   if(dist.has(k))continue
   const x=Math.round(m.x/step)*step,z=Math.round(m.z/step)*step
   if(!sp.free(m.f,x,z,.3))continue
   if(!m.stair){
    // Both ends free and the midpoint too: no squeezing through a wall corner.
    if(!sp.free(n.f,(x+n.x)/2,(z+n.z)/2,.3))continue
   }
   dist.set(k,{d:n.d+(m.stair?6:step),x,z,f:m.f,next:queue[i],target:n.target});queue.push(k)
  }
 }
 // For a position: metres to the nearest target, the next waypoint a few steps ahead and the target.
 return p=>{
  if(p.ramp!=null){
   const s=sp.stairs[p.ramp],x=(s.x0+s.x1)/2
   const landings=[{f:s.f,x,z:s.up>0?s.z0-.6:s.z1+.6},{f:s.f+1,x,z:s.up>0?s.z1+.6:s.z0-.6}]
   let best=null
   for(const landing of landings){
    const node=dist.get(key(landing.f,x,landing.z))
    if(!node)continue
    const meters=node.d+Math.hypot(x-p.x,landing.z-p.z)
    if(!best||meters<best.meters)best={meters,target:landing,goal:node.target,path:[landing],floorChange:landing.f>s.f}
   }
   if(best)best.meters=Math.ceil(best.meters)
   return best
  }
  const f=p.f
  let best=null
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   const n=dist.get(key(f,p.x+dx*step,p.z+dz*step))
   if(n&&(!best||n.d+Math.hypot(n.x-p.x,n.z-p.z)<best.d+Math.hypot(best.x-p.x,best.z-p.z)))best=n
  }
  if(!best)return null
  const path=[]
  let stairUp=null
  for(let n=best,i=0;n&&i<200;i++){
   if(path.length<14)path.push({x:n.x,z:n.z,f:n.f})
   const m=n.next?dist.get(n.next):null
   if(m&&m.f!==n.f&&stairUp==null)stairUp=m.f>n.f
   n=m
  }
  const same=path.filter(q=>q.f===f)
  const crossing=path[1]&&path[1].f!==f&&Math.hypot(p.x-best.x,p.z-best.z)<.7
  const way=crossing?path[1]:same[Math.min(2,same.length-1)]
  return {meters:Math.ceil(best.d+Math.hypot(best.x-p.x,best.z-p.z)),target:way,goal:best.target,path,floorChange:stairUp}
 }
}
