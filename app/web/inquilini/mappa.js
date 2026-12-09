import {spazio} from '../kit/spazio.js'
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
// Physics from the shared kit. Each stairwell (|x| 12–16, z 0–8) climbs from storey f to f+1;
// the first-floor stairwell is both the head of the lower ramp and the foot of the upper one.
// The short walls across the landings (x=±14) close a stairwell on one storey but never hide a body on a ramp;
// props stop bodies and contact but not sight (the network stays generous: the screen may still hide them).
const landing=o=>Math.abs(o.x)===14
const ramps=[0,1].flatMap(f=>[-1,1].map(k=>({f,x0:k<0?-15.85:12.12,x1:k<0?-12.12:15.85,z0:0,z1:8,up:1})))
const space=spazio({H,sightRise:2.4/H,stairs:ramps,floors:[0,1,2].map(f=>({
 bound:{x0:-15.85,x1:15.85,z0:-3.85,z1:11.85},
 solids:[...walls.filter(o=>o.f===f).map(o=>({...o,landing:landing(o)})),...props.filter(o=>o.f===f).map(o=>({...o,clear:true}))]
}))})
// Which ramp starts on storey f in the stairwell on the side of x.
export const rampAt=(f,x)=>ramps.findIndex(s=>s.f===f&&x>s.x0&&x<s.x1)
export const height=p=>space.height(p)
export const contact=(p,q)=>space.contact(p,q)
export const sight=(p,q)=>space.sight(p,q)
// The fugitive walks through an open exit: returns true once past its threshold.
export function move(p,dt,allowed=[]){
 const pass=(p,x,z)=>allowed.some(e=>e.f===p.f&&Math.abs(e.x-x)<.69&&Math.abs(e.z-z)<.65)
 space.move(p,dt,{run:p.runner?4:4.24,pass})
 return allowed.length>0&&(p.z<=-4||p.z>=12)
}
