import {spazio} from '../kit/spazio.js'
// Villa Ardena on the wedding night. Storey 1: hall, kitchens, garden, the couple's room, the grand stair.
// Storey 0: the wine cellar and the darkroom. Metres; x to the east, z to the north (garden).
export const H=3.2
export const floors=['Seminterrato','Piano terra']
const W=.22
// Axis-aligned wall from (x0,z0) to (x1,z1) with door gaps [centre, width].
function wall(out,x0,z0,x1,z1,gaps=[],h=3.2){
 const along=x0===x1?'z':'x',a=along==='x'?Math.min(x0,x1):Math.min(z0,z1),b=along==='x'?Math.max(x0,x1):Math.max(z0,z1)
 let at=a
 const put=(p,q)=>{if(q-p<.05)return;along==='x'?out.push({x:(p+q)/2,z:z0,a:q-p,b:W,h}):out.push({x:x0,z:(p+q)/2,a:W,b:q-p,h})}
 for(const [c,w] of [...gaps].sort((p,q)=>p[0]-q[0])){put(at,c-w/2);at=c+w/2}
 put(at,b)
}
const ground=[],cellar=[]
// Ground floor partitions.
wall(ground,-16,2,16,2,[[-11,1.4],[-3,2],[3,2],[9.5,1.4]])     // hall and wings | garden
wall(ground,-6,-10,-6,2,[[-6,1.6],[-1,1.4]])                   // kitchens | hall
wall(ground,6,-10,6,2,[[-7.5,1.4],[-1,1.6]])                   // hall | couple's room and stair
wall(ground,6,-5,16,-5,[[9,1.4]])                              // couple's room | stair hall
// Stairwell to the cellar: a railing on two sides, open at its head (z=1).
wall(ground,13,-4.6,13,1,[],1.1)
wall(ground,13,-4.6,16,-4.6,[],1.1)
// Cellar: the stair is walled except at its foot (z=-4.6); its head is closed.
wall(cellar,13,-4.6,13,2)
wall(cellar,13,1,16,1)
wall(cellar,0,-4.6,13,-4.6,[[10.5,1.4]])                        // corridor | wine cellar
wall(cellar,8,-10,8,-4.6,[[-8,1.2]])                            // darkroom | corridor
// Props: kind, storey, x, z, a, b, h (h<1.5 does not block sight).
export const props=[
 ['tavolo',1,-3,-7,1.6,1.6,.78],['tavolo',1,3,-7,1.6,1.6,.78],['tavolo',1,-3,-3.5,1.6,1.6,.78],['tavolo',1,3,-3.5,1.6,1.6,.78],
 ['tavola',1,0,-9.2,6,1,.78],['torta',1,0,-1,.8,.8,1.3],
 ['bancone',1,-11,-9.4,9,.8,.92],['isola',1,-11,-5,3,1.2,.92],['frigo',1,-15.4,-1,1,1,2.1],['forno',1,-7.2,-9.2,1.2,1,1.6],
 ['siepe',1,-12,6,4,.6,1.8],['siepe',1,12,6,4,.6,1.8],['siepe',1,-6,8.5,.6,3,1.8],['siepe',1,6,8.5,.6,3,1.8],
 ['colonna',1,-1.6,5,.3,.3,2.6],['colonna',1,1.6,5,.3,.3,2.6],['colonna',1,-1.6,8,.3,.3,2.6],['colonna',1,1.6,8,.3,.3,2.6],
 ['fontana',1,-9,3.8,1.4,1.4,.7],
 ['letto',1,12,-8.5,2,2.2,.6],['armadio',1,15.3,-6.6,.8,1.6,2.2],['specchio',1,6.6,-9.4,.4,1,1.9],
 ['scaffale',0,3,-2.5,4,.5,2.2],['scaffale',0,3,.5,4,.5,2.2],['scaffale',0,9,-2.5,3,.5,2.2],['scaffale',0,9,.5,3,.5,2.2],
 ['botte',0,11.5,-8.6,1,1,1],['botte',0,10,-9.3,1,1,1],
 ['banco',0,4,-9.4,7,.7,.92],['ingranditore',0,1.2,-6,1,1,1.7],['vasca',0,5.5,-5.4,2,.6,.9]
].map(([kind,f,x,z,a,b,h])=>({kind,f,x,z,a,b,h}))
for(const p of props)(p.f?ground:cellar).push(p)
export const space=spazio({H,floors:[
 {bound:{x0:0,x1:16,z0:-10,z1:2},solids:cellar},
 {bound:{x0:-16,x1:16,z0:-10,z1:10},solids:ground}
],stairs:[{f:0,x0:13.2,x1:16,z0:-4.6,z1:1,up:1}]})
// Where people are, as said by the voices.
export const zones=['Salone','Cucine','Giardino','Camera degli sposi','Scalone','Cantina','Camera oscura']
export function zona(p){
 if(p.ramp!=null)return 'Scalone'
 if(p.f===0)return p.x<8&&p.z<-4.6?'Camera oscura':p.x>=13||p.z<-4.6?'Scalone':'Cantina'
 if(p.z>2)return 'Giardino'
 if(p.x<-6)return 'Cucine'
 if(p.x>6)return p.z<-5?'Camera degli sposi':'Scalone'
 return 'Salone'
}
// Guests stand still all night. look: index in looks (the bride is 6).
export const looks=[
 {cloth:'1f1d22',skin:'b9ae9e',hair:'1a1410'},
 {cloth:'5a1a22',skin:'c4b3a2',hair:'2b1a12',dress:true},
 {cloth:'5f6b58',skin:'bfae9c',hair:'5a4030',dress:true},
 {cloth:'55565a',skin:'a99e90',hair:'201c19'},
 {cloth:'7a6a86',skin:'c8bcb0',hair:'c8c4bc',dress:true},
 {cloth:'2e3a4a',skin:'c0b4a6',hair:'120e0c',child:true},
 {cloth:'e8e2d6',skin:'cfc4b6',hair:'3a2a1c',dress:true,veil:true}
]
const g=(f,x,z,look,yaw)=>({f,x,z,look,yaw})
export const guests=[
 g(1,-4.4,-7,0,1.57),g(1,-1.6,-7.2,1,-1.57),g(1,1.6,-6.8,3,1.57),g(1,4.4,-7.1,2,-1.57),
 g(1,-4.3,-3.3,4,1.57),g(1,-1.7,-3.6,0,-1.57),g(1,1.7,-3.4,1,1.57),g(1,4.3,-3.6,3,-1.57),
 g(1,0,-.1,6,3.14),g(1,2.4,.3,0,-2.2),g(1,-2.4,.5,2,2.2),
 g(1,-1,6.3,3,.6),g(1,1,6.9,1,-2.4),g(1,0,7.6,4,3.14),
 g(1,-10,4.6,0,-.8),g(1,-8.6,5,2,-2.3),g(1,10,4.2,3,.4),g(1,11.2,4.8,1,-1.2),
 g(1,-3,9.1,5,3.14),g(1,3,9.2,0,3.14),g(1,-14,8.6,2,2.4),g(1,14,8.8,4,-2.4),
 g(1,-9,-6.4,3,3.14),g(1,-13,-3,1,1.57),
 g(1,9.5,-7.6,4,-1.2),g(1,8,-2,0,1.57),
 g(0,1.6,-1,2,1.57),g(0,10.4,-1,0,-1.57)
]
export const spawn={foto:{f:1,x:0,z:-5.3,yaw:3.14},ospite:{f:1,x:-5,z:4.2,yaw:.6}}
// Light sources, picked near the eye every frame: chandeliers, candles, the red safelight.
export const lights=[
 {f:1,x:-3,y:2.9,z:-5,hex:'ffc27a',range:9},{f:1,x:3,y:2.9,z:-5,hex:'ffc27a',range:9},
 {f:1,x:0,y:2.6,z:6.5,hex:'ffd9a0',range:8},{f:1,x:-11,y:2.8,z:-5,hex:'d8e6ff',range:8},
 {f:1,x:11,y:2.6,z:-7.5,hex:'ff9a6a',range:7},{f:1,x:9.5,y:2.8,z:-1.5,hex:'ffc27a',range:7},
 {f:1,x:-11,y:2.2,z:6,hex:'ffd9a0',range:7},{f:1,x:11,y:2.2,z:6,hex:'ffd9a0',range:7},
 {f:0,x:4,y:2.6,z:-7.5,hex:'ff2010',range:9,i:2.4},{f:0,x:6,y:2.6,z:-1,hex:'ffb070',range:8},{f:0,x:12,y:2.6,z:-7,hex:'ffb070',range:7}
]
