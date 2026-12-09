import {spazio} from '../kit/spazio.js'
// The host's flat, where the presence walks. 14 × 10 m: corridor across the middle (4<z<6),
// kitchen, living room and bedroom to the north, bathroom, hall and balcony to the south.
export const H=2.8
export const floors=['Casa']
const W=.18,solids=[]
function wall(x0,z0,x1,z1,gaps=[],h=2.8){
 const along=x0===x1?'z':'x',a=along==='x'?x0:z0,b=along==='x'?x1:z1
 let at=a
 const put=(p,q)=>{if(q-p<.05)return;along==='x'?solids.push({x:(p+q)/2,z:z0,a:q-p,b:W,h}):solids.push({x:x0,z:(p+q)/2,a:W,b:q-p,h})}
 for(const [c,w] of gaps){put(at,c-w/2);at=c+w/2}
 put(at,b)
}
wall(0,6,14,6,[[2,1.2],[7,1.2],[12,1.2]])
wall(0,4,14,4,[[2,1.2],[6.5,2],[12,1.2]])
wall(5,6,5,10,[[7,1.2]]);wall(10,6,10,10)
wall(4,0,4,4);wall(9,0,9,4)
// Furniture (h<1.5 does not hide).
export const props=[
 ['fornello',1,9.4,1.6,.7,.9],['bancone',2.9,9.6,2.4,.6,.9],['frigo',4.4,9.5,.8,.8,1.9],['tavolino',3.2,7.8,1,1,.75],
 ['tavola',7.6,8,1.6,.9,.76],['divano',5.5,9,.8,1.8,.8],['libreria',9.6,8,.5,2.6,2],
 ['letto',12,8.8,2,2.2,.55],['armadio',10.4,9.3,.7,1.2,2.1],
 ['vasca',1,1.1,1.8,.8,.6],['lavandino',3.6,2.2,.5,.6,.85],
 ['mobile',8.6,1.4,.6,1.4,1],['attaccapanni',4.6,3.4,.5,.5,1.7],
 ['fioriera',13.6,2.2,.5,1.4,.5]
].map(([kind,x,z,a,b,h])=>({kind,f:0,x,z,a,b,h}))
for(const p of props)solids.push(p)
export const space=spazio({H,floors:[{bound:{x0:0,x1:14,z0:0,z1:10},solids}]})
// The dial: one band per room, in this order.
export const rooms=['Cucina','Soggiorno','Camera','Corridoio','Bagno','Ingresso','Balcone']
export function zona(p){
 if(p.z>=4&&p.z<=6)return 'Corridoio'
 if(p.z>6)return p.x<5?'Cucina':p.x<10?'Soggiorno':'Camera'
 return p.x<4?'Bagno':p.x<9?'Ingresso':'Balcone'
}
export const room=p=>rooms.indexOf(zona(p))
// What the voice on the phone describes, one gesture per room.
export const gestures=[
 {id:0,room:'Cucina',x:1.4,z:8.5,what:'Accendi il gas'},
 {id:1,room:'Soggiorno',x:7.6,z:7.1,what:'Apparecchia per due'},
 {id:2,room:'Camera',x:12.9,z:7.2,what:'Sdraiati dalla sua parte del letto'},
 {id:3,room:'Bagno',x:2.6,z:1.1,what:'Apri l’acqua della vasca'},
 {id:4,room:'Ingresso',x:6.5,z:.8,what:'Chiudi a chiave la porta di casa'},
 {id:5,room:'Balcone',x:11.6,z:1.4,what:'Stendi la sua camicia'}
].map(g=>({...g,f:0}))
export const spawn={presenza:{f:0,x:7,z:5,yaw:0}}
// Recordings of three evenings in the same flat. Each carries its own sequence of sounds.
export const nastri=[[0,1,4,2],[4,5,1,2],[3,5,1,4]]
export const lamps=[{x:2.5,z:8,hex:'ffd8a0'},{x:7.5,z:8,hex:'ffcf90'},{x:12,z:8,hex:'ffc0a0'},{x:7,z:5,hex:'e0e8ff'},{x:2,z:2,hex:'d0f0ff'},{x:6.5,z:2,hex:'ffd8a0'},{x:11.5,z:2,hex:'a0b8ff'}]
