import {move,walls,props,height,rampAt} from './mappa.js'
// Stair seams: a ramp top and the landing above share the same height.
const same=(a,b)=>a.f===b.f||Math.abs(height(a)-height(b))<.05

// Each edge is a one-metre walk tested with the same collisions and stair
// transitions as the server. Flood backwards from both open thresholds.
const key=(x,z,f)=>(f*16+z+4)*32+x+16
let graph
function walk(from,x,z){
 const distance=Math.hypot(x-from.x,z-from.z)
 const p={...from,runner:true,dx:(x-from.x)/distance,dz:(z-from.z)/distance}
 const steps=Math.ceil(distance/.2)
 for(let i=0;i<steps;i++)move(p,distance/(4*steps))
 return Math.hypot(p.x-x,p.z-z)<.01?p:null
}
function buildGraph(){
 const nodes=new Map()
 for(let f=0;f<3;f++){
  const obstacles=[...walls,...props].filter(o=>o.f===f)
  for(let z=-3;z<=11;z++)for(let x=-15;x<=15;x++){
   const inWell=Math.abs(x)>12&&z>0&&z<8
   if(inWell&&f===2)continue
   const ramp=inWell?rampAt(f,x):null
   if(obstacles.some(o=>!(inWell&&Math.abs(o.x)===14)&&Math.abs(o.x-x)<o.a/2+.29&&Math.abs(o.z-z)<o.b/2+.29))continue
   nodes.set(key(x,z,f),{x,z,f,ramp,previous:[]})
  }
 }
 for(const p of nodes.values())for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const x=p.x+dx,z=p.z+dz
  // Slightly cross stair seams to avoid a floating point landing just short;
  // walking down onto a landing must stop exactly on it instead.
  for(const k of [.001,0]){
   const step=walk(p,x+k*dx,z+k*dz)
   const end=step&&nodes.get(key(x,z,step.f))
   if(end&&end.x===x&&end.z===z&&step.ramp===end.ramp){end.previous.push(p);break}
  }
 }
 return nodes
}
export function routesTo(exits){
 graph??=buildGraph()
 const field=new Map(),queue=[]
 for(const exit of exits){
  const door=graph.get(key(exit.x,exit.id==null?exit.z:exit.z<0?-3:11,exit.f))
  field.set(door,{exit,next:null,meters:1});queue.push(door)
 }
 for(let i=0;i<queue.length;i++){
  const node=queue[i],route=field.get(node)
  for(const prev of node.previous)if(!field.has(prev)){
   field.set(prev,{exit:route.exit,meters:route.meters+1,next:node});queue.push(prev)
  }
 }
 return p=>{
  let node,best=Infinity
  for(let x=Math.round(p.x)-1;x<=Math.round(p.x)+1;x++)for(let z=Math.round(p.z)-1;z<=Math.round(p.z)+1;z++){
   const n=graph.get(key(x,z,p.f)),route=field.get(n)
   if(!route||n.x!==x||n.z!==z)continue
   const d=Math.hypot(x-p.x,z-p.z),cost=route.meters+d
   if(cost>=best||d>1.65)continue
   const end=walk(p,x,z)
   if(end&&same(end,n)){best=cost;node=n}
  }
  if(!node){
   // Already inside a threshold, past the last graph node.
   const e=exits.find(e=>e.f===p.f&&Math.hypot(e.x-p.x,e.z-p.z)<2.2)
   return e?{exit:e,target:e,meters:Math.ceil(Math.hypot(e.x-p.x,e.z-p.z)),path:[],stair:null}:null
  }
  const {exit}=field.get(node)
  // Breadcrumbs for the floor trail and the stair the route takes first.
  const path=[]
  let stair=null
  for(let n=node;n;n=field.get(n).next){
   if(path.length<14)path.push({x:n.x,z:n.z,f:n.f,ramp:n.ramp})
   if(n.ramp!=null&&!stair)stair=n.x<0?'Scala A':'Scala B'
  }
  let target=node
  for(let i=0;i<6;i++){
   const next=field.get(target).next
   if(!next){target=exit;break}
   const end=walk(p,next.x,next.z)
   if(!end||!same(end,next))break
   target=next
  }
  return {exit,target,meters:Math.ceil(best),path,stair}
 }
}
