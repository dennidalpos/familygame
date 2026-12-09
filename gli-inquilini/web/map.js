export const H=3.6, floors=['PT','1°','2°']
export const stairs=['Scala A','Scala B']
// Each storey has its own rooms behind the shared front corridor (z<0).
// zones: corridor, left (x<-4), centre, right (x>4). front: door x on the corridor wall.
// side: door z on the x=-4 and x=+4 partitions. exits: x of the street exit (z=-4) and the back exit (z=12).
const plans=[
 {zones:['Androne','Guardiola','Cantine','Caldaie'],front:[-10,0,10],side:[4,7],exits:[-6,6],props:[
  ['desk',-8,3.2,2.4,.9],['tv',-6.2,6.4,1,.7],['cabinet',-11.2,7.5,1.1,2],
  ['cage',-2.6,2.2,2,2.4],['cage',2.6,2.8,2,2.4],['cage',-2.6,7.4,2,2.4],['cage',2.6,10.2,2,2.4],['cage',0,6,1.2,1.2],
  ['boiler',8.5,5,2.4,1.6],['tank',11,9.5,1.2,1.2]]},
 {zones:['Pianerottolo','Interno 7','Cucina','Interno 8'],front:[-10,0],walled:[10],side:[4,7],breach:[7],back:'Ballatoio',exits:[6,-6],props:[
  ['shroud',-9,4,1,1],['shroud',-6.5,6.5,1,1],['sideboard',-7,.9,2,.6],
  ['table',0,5,2,1.2],['stove',2.7,1,1.4,.8],
  ['bed',8,3,1,2],['coats',10.9,6,.6,2.2]]},
 {zones:['Stenditoio','Assemblea','Lavatoio','Soffitte'],front:[-10,0,10],side:[7,4],exits:[8,-8],props:[
  ['cloth',-7,-1.6,2.4,.3],['cloth',-2,-2.6,2.4,.3],['cloth',4,-1.6,2.4,.3],
  ['chairs',-8,2.5,4.2,.5],['chairs',-8,4.5,4.2,.5],['chairs',-8,6.5,4.2,.5],
  ['washer',0,1,2,1.1],['cloth',-1.5,6,2,.3],['cloth',1.5,8,2,.3],
  ['cage',6,2.5,1.8,2],['cage',10,2.5,1.8,2],['cage',6,6.5,1.8,2],['cage',10,6.5,1.8,2]]}
]
export const names=plans.map(p=>p.zones)
export const walls=[],doors=[],props=[],sites=[],holes=[],walled=[]
// Tenants standing with their faces to the wall (scenery only, no collision).
export const watchers=[
 {f:0,x:-11.5,z:10.8},{f:0,x:3.6,z:6.2},
 {f:1,x:-11.5,z:8.6},{f:1,x:11.3,z:10.9},{f:1,x:-3,z:-3.6},
 {f:2,x:-11.4,z:4.5},{f:2,x:11.4,z:11.2}
]
// Places that make noise on their own: the phone in flat 7, the porter's television, the walled door.
export const noises=[{f:1,x:-11.8,z:2.5,kind:'phone'},{f:0,x:-6.2,z:6.4,kind:'static'},{f:1,x:10,z:-.12,kind:'knock'}]
// Walkable points beside the handset and in front of the porter's desk.
export const indizi=[{f:1,x:-11,z:2},{f:0,x:-8,z:2}]
const span=(from,to,gaps,put)=>{
 let at=from
 for(const [a,b] of [...gaps].sort((p,q)=>p[0]-q[0])){if(a>at)put(at,a);at=b}
 if(to>at)put(at,to)
}
plans.forEach((plan,f)=>{
 const w=(x,z,a,b)=>walls.push({f,x,z,a,b})
 const door=(x,z,side=false)=>doors.push({f,x,z,side})
 for(const k of [-1,1]){
  w(12*k,4,.24,8.5)
  w(16*k,4,.25,16)
  if(!f)w(14*k,8,4,.24)
  if(f===2)w(14*k,0,4,.24)
  // Partitions with offset doors to break sight lines; a breach is a gap without a leaf.
  const d=plan.side[k<0?0:1]
  w(4*k,(d-1)/2,.22,d-1)
  w(4*k,(d+1+9.3)/2,.22,9.3-d-1)
  if(plan.breach?.includes(d)&&k>0)holes.push({f,x:4*k,z:d,side:true});else door(4*k,d,true)
  if(f===1){w(k*6,9.3,8,.2);w(k*.5,9.3,1,.2)}
 }
 span(-12,12,plan.front.map(x=>[x-1,x+1]),(a,b)=>w((a+b)/2,0,b-a,.22))
 for(const x of plan.front)door(x,0)
 for(const x of plan.walled||[])walled.push({f,x,z:0})
 for(const [kind,x,z,a,b] of plan.props)props.push({kind,f,x,z,a,b})
 for(const z of [-4,12]){
  const x=plan.exits[z<0?0:1]
  w((x-1-16)/2,z,x-1+16,.26)
  w((x+1+16)/2,z,16-x-1,.26)
  sites.push({x,z,f,id:sites.length})
 }
})
export function zone(p){
 if(Math.abs(p.x)>12)return stairs[p.x<0?0:1]
 if(p.f===1&&p.z>9.3)return plans[1].back
 return names[p.f][p.z<0?0:p.x<-4?1:p.x>4?3:2]
}
// Every zone of a storey, as spoken by the voices.
export const zonesOf=f=>[...names[f],...stairs,...(plans[f].back?[plans[f].back]:[])]
export function height(p){return H*(p.f+(p.ramp?p.z/8:0))}
const solids=[0,1,2].map(f=>[...walls,...props].filter(o=>o.f===f))
function hits(x,z,o,r){return Math.abs(x-o.x)<o.a/2+r&&Math.abs(z-o.z)<o.b/2+r}
export function contact(p,q){
 if(Math.hypot(p.x-q.x,p.z-q.z,height(p)-height(q))>.86)return false
 for(let i=1;i<8;i++){
  const t=i/8
  if(solids[p.f].some(o=>hits(p.x+(q.x-p.x)*t,p.z+(q.z-p.z)*t,o,.01)&&!(p.ramp&&Math.abs(o.x)===14)))return false
 }
 return true
}
// Line of sight for the network: generous on purpose (walls only, three parallel rays),
// so a figure the screen could show is never withheld; door leaves and props still hide it there.
const sightWalls=[0,1,2].map(f=>walls.filter(o=>o.f===f))
export function sight(p,q){
 if(Math.abs(height(p)-height(q))>2.4)return false
 const dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)
 if(l<.5)return true
 const nx=-dz/l*.25,nz=dx/l*.25,steps=Math.ceil(l/.1)
 const ramp=p.ramp||q.ramp,solid=[...new Set([...sightWalls[p.f],...sightWalls[q.f]])]
 return [-1,0,1].some(k=>{
  for(let i=1;i<steps;i++){
   const t=i/steps,x=p.x+dx*t+nx*k,z=p.z+dz*t+nz*k
   if(solid.some(o=>!(ramp&&Math.abs(o.x)===14)&&hits(x,z,o,0)))return false
  }
  return true
 })
}
export function move(p,dt,allowed=[]){
 const m=Math.hypot(p.dx,p.dz)
 if(!m)return
 const speed=m<=.59?1.65*m/.59:(p.runner?4:4.24)
 for(const axis of ['x','z']){
  let x=p.x,z=p.z
  if(axis==='x')x+=p.dx/m*speed*dt
  else z+=p.dz/m*speed*dt
  if(Math.abs(x)>15.56)continue
  const gate=allowed.find(e=>e.f===p.f&&Math.abs(e.x-x)<.69&&Math.abs(e.z-z)<.65)
  if(!gate&&(z< -3.56||z>11.56))continue
  if(solids[p.f].some(o=>!(p.ramp&&Math.abs(o.x)===14)&&hits(x,z,o,.29)))continue
  if(gate&&(z<=-4||z>=12))return true
  if(p.ramp){
   if(z>=8){p.ramp=false;p.f++}
   if(z<=0)p.ramp=false
  }else if(Math.abs(x)>12&&z>0&&z<8){
   if(p.z>=8)p.f--
   p.ramp=true
  }
  p.x=x;p.z=z
 }
}
