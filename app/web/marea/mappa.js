import {spazio} from '../kit/spazio.js'
// The dry seabed in front of the village. One level: z<0 is the shore with the feast, behind a sea wall
// with four little stairs; the seabed runs north to the lighthouse. Metres; x east, z out to sea.
export const H=3
export const floors=['Fondale']
export const BOUND={x0:-24,x1:24,z0:-6,z1:56}
// Six sunken houses of the children given to the sea; each keeps one thing on its laid table.
export const houses=[
 {x:-14,z:14,door:'s',child:'Anna',thing:'la scarpetta rossa'},
 {x:12,z:16,door:'w',child:'Tobia',thing:'il quaderno'},
 {x:-3,z:27,door:'e',child:'Lia',thing:'il nastro'},
 {x:16,z:33,door:'s',child:'Nino',thing:'il fischietto'},
 {x:-16,z:41,door:'e',child:'Ester',thing:'la conchiglia'},
 {x:5,z:48,door:'s',child:'Pio',thing:'il biglietto della lotteria'}
].map((h,id)=>({...h,id}))
// Channels across the seabed: the feast bell floods one of them for a while.
export const channels=[{z0:7.5,z1:10},{z0:21,z1:23.5},{z0:36,z1:38.5}]
// Little stairs through the sea wall; the daughter waits beside the one at x=6 (ritrovo).
export const stairs=[-18,-6,6,18].map((x,id)=>({id,x,z:0}))
export const ritrovo={x:6,z:-1.3,f:0}
const solids=[]
const W=.24
const box=(x,z,a,b,h=3,kind)=>solids.push({x,z,a,b,h,kind})
// Sea wall along z=0 with the four stairs (1.6 m wide).
{let at=BOUND.x0;for(const s of stairs){box((at+s.x-.8)/2,0,s.x-.8-at,.5,2.2,'muro');at=s.x+.8}box((at+BOUND.x1)/2,0,BOUND.x1-at,.5,2.2,'muro')}
// Houses: 5×5 m, roofless, one door 1.4 m wide on the given side.
for(const h of houses){
 const s=2.5
 const side=(d,x0,z0,x1,z1)=>{
  if(d===h.door){
   if(x0===x1){box(x0,(z0+h.z-.7)/2,W,h.z-.7-z0,2.6);box(x0,(h.z+.7+z1)/2,W,z1-h.z-.7,2.6)}
   else{box((x0+h.x-.7)/2,z0,h.x-.7-x0,W,2.6);box((h.x+.7+x1)/2,z0,x1-h.x-.7,W,2.6)}
  }else x0===x1?box(x0,(z0+z1)/2,W,z1-z0,2.6):box((x0+x1)/2,z0,x1-x0,W,2.6)
 }
 side('s',h.x-s,h.z-s,h.x+s,h.z-s);side('n',h.x-s,h.z+s,h.x+s,h.z+s)
 side('w',h.x-s,h.z-s,h.x-s,h.z+s);side('e',h.x+s,h.z-s,h.x+s,h.z+s)
 box(h.x,h.z+.6,1.8,1,.8,'tavola')
}
// Rocks hide; wrecked boats only stop you.
export const rocks=[[-8,5,2.4,1.8],[9,6,2,2.6],[-20,19,3,2],[2,15,1.6,1.6],[-9,31,2.6,2],[9,26,1.8,2.4],[21,22,2,3],[-21,30,2.2,2.2],[1,37,3,1.6],[11,42,2.4,2],[-6,46,2,2.6],[19,47,2.6,2],[-13,52,3,1.6]]
for(const [x,z,a,b] of rocks)box(x,z,a,b,2.4,'scoglio')
export const boats=[[-2,10,4,1.6,.3],[17,11,1.6,4.4,0],[-19,26,4.2,1.6,0],[7,31,1.6,4,0],[-9,38,4,1.6,0],[14,52,4.4,1.6,0]]
for(const [x,z,a,b] of boats)box(x,z,a,b,1.1,'barca')
// The lighthouse at the far end.
box(0,54,3,3,12,'faro')
// The feast on the shore: stalls and the lottery wheel.
for(const x of [-14,-4,10])box(x,-4,3,1.4,2.4,'bancarella')
box(3,-4.4,1.6,.6,2.8,'ruota')
export const space=spazio({H,floors:[{bound:BOUND,solids}]})
export const zones=['Riva','Canale','Faro','Ponente','Levante','Secca',...houses.map(h=>'Casa di '+h.child)]
function inHouse(p){return houses.find(h=>Math.abs(p.x-h.x)<2.5&&Math.abs(p.z-h.z)<2.5)}
export function zona(p){
 if(p.z<0)return 'Riva'
 const h=inHouse(p)
 if(h)return 'Casa di '+h.child
 if(channels.some(c=>p.z>c.z0&&p.z<c.z1))return 'Canale'
 if(p.z>48)return 'Faro'
 return p.x<-7?'Ponente':p.x>7?'Levante':'Secca'
}
export const spawn={genitore:{f:0,x:0,z:44,yaw:3.14},paese:{f:0,x:0,z:-3,yaw:0}}
// Each thing sits on its table, inside the house.
export const things=houses.map(h=>({id:h.id,f:0,x:h.x,z:h.z-.4}))
// Festival lamps on the shore and the lighthouse.
export const lights=[{x:-14,z:-3,hex:'ffb060',range:10},{x:-4,z:-3,hex:'ffb060',range:10},{x:10,z:-3,hex:'ffb060',range:10},{x:3,z:-3,hex:'ff7040',range:8},{x:0,z:52,hex:'fff0c0',range:12}]
