import {scena} from '../kit/scena.js'
import {H,space,props,gestures,lamps,zona} from './mappa.js'
// The host's flat at 3:17: tiles in the kitchen and bathroom, parquet elsewhere, the furniture of
// someone who lives alone, a radio on the kitchen counter. The presence walks it in first person.
const tints={Cucina:'d8d0b8',Soggiorno:'c8b8a0',Camera:'b8b0c8',Corridoio:'c0c0b4',Bagno:'b8d0d0',Ingresso:'c8c0a8',Balcone:'8a9098'}
export function casa(canvas){
 const k=scena(canvas,{fog:'0a0b10',density:.05,curves:{globalSaturation:-20,shadowsHue:230,shadowsDensity:45,highlightsHue:40,highlightsDensity:12}})
 const {B,V,C,scene,box,floor,ceiling,lit,plain,materials:M,sign,color,rand}=k
 Object.assign(M,{
  muro:lit('muro',{glow:.36}),pavimento:lit('pavimento',{glow:.34,spec:.12}),legno:lit('legno',{glow:.38,spec:.1}),
  soffitto:lit('soffitto',{glow:.3,bump:false}),metallo:lit('metallo',{glow:.36,spec:.3}),tinta:plain(.42),luce:plain(1.6)
 })
 // Floors per room, ceilings everywhere but the balcony.
 const tiles=(x0,x1,z0,z1,hex)=>floor(x0,x1,z0,z1,0,'pavimento',hex,1)
 tiles(0,5,6,10,'d8d4c8');tiles(0,4,0,4,'c8dcdc');tiles(9,14,0,4,'8a8a84')
 for(const [x0,x1,z0,z1] of [[5,10,6,10],[10,14,6,10],[0,14,4,6],[4,9,0,4]])floor(x0,x1,z0,z1,0,'legno','b89878',2)
 ceiling(0,9,0,10,H,'soffitto','d0ccc0');ceiling(9,14,4,10,H,'soffitto','d0ccc0')
 // Outer walls and the balcony railing.
 box(7,0,-.09,14.36,H,.18,'muro','a8a49a');box(7,0,10.09,14.36,H,.18,'muro','a8a49a')
 box(-.09,0,5,.18,H,10,'muro','a8a49a');box(14.09,0,7,.18,H,6,'muro','a8a49a')
 box(14.05,0,2,.08,1,4,'metallo','505860');box(11.5,0,-.05,5,1,.08,'metallo','505860')
 for(const o of space.floors[0].solids){
  const {x,z,a,b,h,kind}=o
  const room=zona({x,z})
  switch(kind){
   case undefined:box(x,0,z,a,h,b,'muro',tints[room]);break
   case 'fornello':box(x,0,z,a,h,b,'metallo','d8d8d0');for(const u of [-.18,.18])for(const w of [-.15,.15])box(x+u,h,z+w,.16,.02,.16,'metallo','202020');break
   case 'bancone':box(x,0,z,a,h,b,'legno','6a5038');box(x,h,z,a+.04,.04,b+.04,'tinta','e0dcd0');break
   case 'frigo':box(x,0,z,a,h,b,'metallo','e8e8e0');box(x-a/2-.01,1.1,z-.25,.02,.4,.04,'metallo','909090');break
   case 'tavolino':case 'tavola':
    box(x,h-.05,z,a,.05,b,'legno','7a5a3a')
    for(const u of [-1,1])for(const w of [-1,1])box(x+u*(a/2-.06),0,z+w*(b/2-.06),.05,h-.05,.05,'legno','5a4028')
    break
   case 'divano':box(x,0,z,a,.45,b,'tinta','4a3a4a');box(x,.45,z-b/2+.12,a,.4,.24,'tinta','4a3a4a');break
   case 'libreria':box(x,0,z,a,h,b,'legno','5a4028');for(let i=1;i<5;i++)for(let j=0;j<8;j++)box(x-.05,i*.4,z-b/2+.18+j*.31,.3,.26+rand()*.08,.07+rand()*.1,'tinta',['7a2a2a','2a4a6a','c8b890','3a5a3a'][(i+j)%4]);break
   case 'letto':box(x,0,z,a,.4,b,'legno','4a3424');box(x,.4,z,a-.1,.15,b-.1,'tinta','d8d4e0');box(x,.55,z+b/2-.3,a-.3,.12,.4,'tinta','e8e8f0');box(x,0,z+b/2,a,1,.08,'legno','4a3424');break
   case 'armadio':box(x,0,z,a,h,b,'legno','6a5038');break
   case 'vasca':box(x,0,z,a,h,b,'tinta','f0f0ec');box(x,h-.02,z,a-.16,.03,b-.16,'tinta','a8b8bc');break
   case 'lavandino':box(x,0,z,a,h,b,'tinta','f0f0ec');box(x-.24,1.3,z,.02,.7,.5,'luce','9ab0b8');break
   case 'mobile':box(x,0,z,a,h,b,'legno','6a5038');break
   case 'attaccapanni':box(x,0,z,.06,h,.06,'legno','4a3424');box(x,h-.6,z,.3,.5,.18,'tinta','3a3a44');break
   case 'fioriera':box(x,0,z,a,h,b,'tinta','7a4a30');for(let i=0;i<4;i++)box(x,h,z-.5+i*.33,.2,.2+rand()*.3,.2,'tinta','2a4a2a');break
   default:box(x,0,z,a,h,b,'legno','6a5038')
  }
 }
 // The radio on the kitchen counter and the hall door.
 box(3.6,.94,9.6,.42,.22,.2,'tinta','3a2a1a');box(6.5,0,.02,1.1,2.2,.06,'legno','5a3a24')
 for(const l of lamps)box(l.x,H-.12,l.z,.36,.1,.36,'luce','fff0d0')
 k.bake()
 // A calendar, a photo, the clock stopped at 3:17.
 sign((g,w,h)=>{g.fillStyle='#e8e0d0';g.fillRect(0,0,w,h);g.fillStyle='#8a1a1a';g.font='bold 34px Georgia';g.textAlign='center';g.fillText('MARZO',w/2,48);g.fillStyle='#333';g.font='20px Georgia';for(let i=0;i<31;i++)g.fillText(String(i+1),30+(i%7)*33,90+Math.floor(i/7)*30)},.12,1.6,7.4,.5,.6,{angle:-Math.PI/2,glow:.7})
 sign((g,w,h)=>{g.fillStyle='#101010';g.fillRect(0,0,w,h);g.fillStyle='#d03030';g.font='bold 120px monospace';g.textAlign='center';g.fillText('3:17',w/2,h/2+40)},12,1.1,9.98,.5,.25,{angle:Math.PI,res:384,glow:1.2})
 sign((g,w,h)=>{g.fillStyle='#d8d0c0';g.fillRect(0,0,w,h);g.fillStyle='#4a4038';g.fillRect(16,16,w-32,h-32);g.fillStyle='#9a8a78';g.beginPath();g.arc(w*.38,h*.45,26,0,7);g.arc(w*.64,h*.42,24,0,7);g.fill();g.fillRect(w*.26,h*.6,w*.5,h*.3)},7.5,1.7,9.98,.6,.45,{angle:Math.PI,glow:.6})
 const hall=new B.HemisphericLight('notte',new V(.3,1,.2),scene);hall.intensity=.43;hall.diffuse=color('8090b0');hall.groundColor=color('101018')
 const lights=lamps.map(l=>k.lamp(l.x,H-.3,l.z,l.hex,5.5,.7))
 // Gesture spots: a pale shimmer where something waits to be done; what was done stays.
 const glowMat=new B.StandardMaterial('gesto',scene);glowMat.emissiveColor=new C(.75,.85,1);glowMat.alpha=.35;glowMat.disableLighting=true;glowMat.backFaceCulling=false
 const spots=gestures.map(g=>{const m=B.MeshBuilder.CreateCylinder('gesto',{height:.035,diameter:.7,tessellation:18,cap:B.Mesh.NO_CAP},scene);m.material=glowMat;m.position.set(g.x,.025,g.z);m.isPickable=false;return m})
 const flame=new B.StandardMaterial('fiamma',scene);flame.emissiveColor=new C(.3,.5,1);flame.disableLighting=true
 const white=new B.StandardMaterial('fatto',scene);white.emissiveColor=new C(.85,.85,.8);white.disableLighting=true
 const done=gestures.map(g=>{
  const n=new B.TransformNode('fatto',scene),add=(m,mat,x,y,z)=>{m.material=mat;m.parent=n;m.position.set(x,y,z);m.isPickable=false}
  const M=B.MeshBuilder
  switch(g.id){
   case 0:for(const u of [-.18,.18])add(M.CreateCylinder('f',{height:.06,diameter:.12},scene),flame,1+u,.93,9.25);break
   case 1:for(const u of [-.6,.6])add(M.CreateCylinder('p',{height:.02,diameter:.26},scene),white,7.6+u*.8,.78,8);break
   case 2:add(M.CreateBox('c',{width:.8,height:.1,depth:1.6},scene),white,12.6,.62,8.7);break
   case 3:add(M.CreateBox('a',{width:1.5,height:.02,depth:.5},scene),flame,1,.55,1.1);break
   case 4:add(M.CreateBox('k',{width:.08,height:.04,depth:.04},scene),flame,6.5,1.05,.1);break
   case 5:add(M.CreateBox('s',{width:.6,height:.8,depth:.02},scene),white,11.6,1.3,.4);break
  }
  n.setEnabled(false);return n
 })
 return {
  render(now,me,yaw,pitch,{playing,done:did=[],prossimo,silence=null,out=false,shake=0,listen=0}={}){
   const dt=k.pace(now)
   if(!playing){me={x:7+Math.sin(now/7000)*.8,z:5,y:0};yaw=Math.sin(now/9000)*1.2;pitch=.05}
   k.eye(me.x,1.6,me.z,yaw,pitch,{torchOn:false,shake})
   // The rooms dim when the signal is out; the room under silence goes almost black and flickers.
   lights.forEach((l,i)=>{
    const room=zona(lamps[i]),hush=silence&&silence===room
    l.intensity=(out?.25:.7)*(hush?.15+.3*Math.random():1)*(1+.05*Math.sin(now/170+i))
   })
   spots.forEach((m,i)=>{m.setEnabled(playing&&prossimo===i);m.visibility=.4+.2*Math.sin(now/400+i)})
   done.forEach((n,i)=>n.setEnabled(did.includes(i)))
   if(k.pipe?.grain)k.pipe.grain.intensity=4+listen*7
   k.render();return dt
  }
 }
}
