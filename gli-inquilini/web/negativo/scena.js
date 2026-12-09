import {scena} from '../kit/scena.js'
import {H,space,props,guests,looks,lights} from './mappa.js'
// Villa Ardena: wedding hall, kitchens, garden under string lights, the couple's room, the cellar with the darkroom.
export function villa(canvas){
 const k=scena(canvas,{fog:'0c0a10',density:.043,curves:{globalSaturation:-20,highlightsHue:40,highlightsDensity:25}})
 const {B,V,C,scene,box,floor,ceiling,ramp,lit,plain,materials:M,texture,sign,figura,copia,walk,color}=k
 // Procedural grass and a black lacquer for the night garden.
 const grass=texture(256,256,(g,w,h)=>{
  g.fillStyle='#1d2a17';g.fillRect(0,0,w,h)
  for(let i=0;i<9000;i++){g.fillStyle=['#2a3a1f','#16200f','#34462a','#0f160b'][i%4];g.fillRect(k.rand()*w,k.rand()*h,1,2+k.rand()*5)}
 })
 Object.assign(M,{
  pav:lit('pavimento',{glow:.42,spec:.3}),muro:lit('muro',{glow:.45,tint:'efe2cc'}),legno:lit('legno',{glow:.42,spec:.12}),
  pietra:lit('pietra',{glow:.5}),soffitto:lit('soffitto',{glow:.36}),metallo:lit('metallo',{glow:.4,bump:false,spec:.3}),
  erba:lit(grass,{glow:.34,bump:false}),tinta:plain(.42),luce:plain(1.6)
 })
 // Floors and ceilings: interior of storey 1 (with the stairwell hole), garden, cellar.
 const y1=H
 floor(-16,16,-10,-4.6,y1,'pav','ffffff',2);floor(-16,13.2,-4.6,1,y1,'pav','ffffff',2);floor(-16,16,1,2,y1,'pav','ffffff',2)
 ceiling(-16,16,-10,2,y1+3.2,'soffitto','ffffff',3)
 floor(-16,16,2,10,y1,'erba','ffffff',3)
 floor(0,16,-10,2,0,'pietra','b0a898',2)
 // Outer shell.
 const shell=(f,x0,x1,z0,z1,m,hex,h=3.2,open=[])=>{
  const y=f*H
  if(!open.includes('s'))box((x0+x1)/2,y,z0,x1-x0,h,.3,m,hex,{top:false})
  if(!open.includes('n'))box((x0+x1)/2,y,z1,x1-x0,h,.3,m,hex,{top:false})
  box(x0,y,(z0+z1)/2,.3,h,z1-z0,m,hex,{top:false});box(x1,y,(z0+z1)/2,.3,h,z1-z0,m,hex,{top:false})
 }
 shell(1,-16,16,-10,2,'muro','e6dcc8',3.2,['n'])
 shell(1,-16,16,2,10,'tinta','18261a',1.8,['s'])
 shell(0,0,16,-10,2,'pietra','9a9286')
 // Walls and props from the map.
 for(const f of [0,1])for(const o of space.floors[f].solids){
  if(o.kind)continue
  const m=f?(o.h<1.5?'legno':'muro'):'pietra'
  box(o.x,f*H,o.z,o.a,o.h??3.2,o.b,m,f?'efe6d6':'a49c90')
 }
 for(const p of props){
  const y=p.f*H,{x,z,a,b,h}=p
  switch(p.kind){
   case 'tavolo':
    box(x,y+h-.04,z,a+.2,.04,b+.2,'tinta','f3eee4');box(x,y,z,a,h-.04,b,'tinta','e9e2d6',{top:false})
    for(const [u,v] of [[-.4,-.3],[.35,.25],[0,.45]])box(x+u,y+h,z+v,.05,.12,.05,'luce','fff2c8')
    break
   case 'tavola':
    box(x,y+h-.04,z,a+.2,.04,b+.2,'tinta','f3eee4');box(x,y,z,a,h-.04,b,'tinta','e4dccd',{top:false})
    for(let i=0;i<7;i++)box(x-a/2+.5+i*.85,y+h,z,.05,.14,.05,'luce','fff2c8')
    break
   case 'torta':box(x,y,z,.8,.5,.8,'tinta','f6f1e8');box(x,y+.5,z,.6,.4,.6,'tinta','f6f1e8');box(x,y+.9,z,.4,.4,.4,'tinta','f6f1e8');break
   case 'siepe':box(x,y,z,a,h,b,'tinta','1b3318');break
   case 'colonna':box(x,y,z,a,h,b,'tinta','e8e2d8');break
   case 'fontana':box(x,y,z,a,h,b,'pietra','c8c0b0');box(x,y+h,z,a*.8,.02,b*.8,'tinta','24343c');break
   case 'letto':box(x,y,z,a,h,b,'tinta','d8cfc0');box(x,y+h,z-b/2+.3,a,.25,.4,'tinta','efe8dc');for(const k of [-1,1])box(x+k*.6,y+h,z+.3,.5,.03,.5,'tinta','b8202a');break
   case 'frigo':case 'forno':box(x,y,z,a,h,b,'metallo','c9c9c4');break
   case 'specchio':box(x,y,z,a,h,b,'legno','6a4a30');break
   case 'scaffale':
    box(x,y,z,a,h,b,'legno','7a5a40',{top:true})
    for(let i=0;i<4;i++)for(let j=0;j<Math.round(a*3);j++)box(x-a/2+.17+j*.33,y+.3+i*.5,z+(j%2?.27:-.27),.1,.1,.06,'tinta',['2a0e10','16220e','201810'][(i+j)%3])
    break
   case 'vasca':
    box(x,y,z,a,h-.08,b,'metallo','47454b')
    for(const offset of [-1,1]){
     box(x,y+h-.08,z+offset*(b-.04)/2,a,.08,.04,'metallo','978d91')
     box(x+offset*(a-.04)/2,y+h-.08,z,.04,.08,b,'metallo','978d91')
    }
    box(x,y+h-.07,z,a*.58,.008,b*.72,'tinta','e6d9cd',{angle:.09})
    break
   case 'botte':box(x,y,z,a,h,b,'legno','6a4632');break
   default:box(x,y,z,a,h,b,p.f?'legno':'metallo','8a7a68')
  }
 }
 // The grand stair to the cellar: steps over the ramp.
 const s=space.stairs[0],steps=16
 for(let i=0;i<steps;i++){
  const z0=s.z0+(s.z1-s.z0)*i/steps,z1=s.z0+(s.z1-s.z0)*(i+1)/steps
  box((s.x0+s.x1)/2,0,(z0+z1)/2,s.x1-s.x0,H*(i+1)/steps,z1-z0,'legno','8a6a50')
 }
 // Garden string lights and a gazebo roof.
 for(let i=0;i<24;i++){const x=-14+i*28/23;box(x,y1+2.6+.25*Math.sin(i*.9),2.4+Math.abs(Math.sin(i*1.7))*6.5,.08,.08,.08,'luce','ffe2a0')}
 box(0,y1+2.6,6.5,3.8,.12,3.6,'tinta','e8e2d8')
 // The darkroom glows red.
 box(4,2.6,-9.9,.6,.3,.08,'luce','ff1a10')
 k.bake()
 // Photographs on the hall walls: the couple, and a figure that should not be there.
 const photo=(x,y,z,angle,seedShift)=>sign((g,w,h)=>{
  g.fillStyle='#2a221a';g.fillRect(0,0,w,h);g.fillStyle='#d8ccb8';g.fillRect(10,10,w-20,h-20)
  const grd=g.createLinearGradient(0,0,0,h);grd.addColorStop(0,'#bfae94');grd.addColorStop(1,'#6a5a48');g.fillStyle=grd;g.fillRect(16,16,w-32,h-32)
  const fig=(cx,hex,s=1)=>{g.fillStyle=hex;g.beginPath();g.arc(cx,h*.42,14*s,0,7);g.fill();g.fillRect(cx-18*s,h*.42+14*s,36*s,h*.4)}
  fig(w*.38,'#ece6da');fig(w*.6,'#2a2622')
  g.globalAlpha=.55;fig(w*(.78+seedShift*.04),'#3a3436',1.05);g.globalAlpha=1
 },x,y,z,.9,.7,{angle,glow:.55})
 photo(-5.86,y1+1.7,-8,-Math.PI/2,0);photo(-5.86,y1+1.7,-4,-Math.PI/2,1);photo(5.86,y1+1.7,-3,Math.PI/2,2);photo(5.86,y1+1.7,1,Math.PI/2,3)
 sign((g,w,h)=>{g.fillStyle='#120404';g.fillRect(0,0,w,h);g.fillStyle='#ff3a26';g.font='bold 38px Georgia';g.textAlign='center';g.fillText('CAMERA OSCURA',w/2,58);g.font='26px Georgia';g.fillText('SVILUPPO',w/2,90)},8.13,2.3,-8,1.2,.5,{angle:-Math.PI/2,glow:1})
 sign((g,w,h)=>{g.fillStyle='#e9e0cc';g.fillRect(0,0,w,h);g.fillStyle='#3a2a20';g.font='italic 30px Georgia';g.textAlign='center';g.fillText('Giulia & Marco',w/2,64);g.font='24px Georgia';g.fillText('Villa Ardena',w/2,108)},0,y1+2.2,-9.84,1.8,.7,{angle:Math.PI,glow:.7})
 // Guests: merged mannequins per look, drawn as instances.
 const templates=looks.map((l,i)=>{const f=figura(l,{name:'invitato'+i});f.root.position.y=-50;f.body.isVisible=false;for(const e of f.eyes)e.isVisible=false;return f})
 for(const g of guests){
  const c=copia(templates[g.look]);c.root.position.set(g.x,g.f*H,g.z);c.root.rotation.y=g.yaw
 }
 const actors={}
 const actor=(key,look)=>{
  if(actors[key]?.key===JSON.stringify(look))return actors[key]
  actors[key]?.root.dispose()
  const f=figura(look,{animated:true,name:key});f.key=JSON.stringify(look);return actors[key]=f
 }
 // Lights: the three sources nearest the eye, and the flash.
 const pool=[0,1,2].map(()=>k.lamp(0,0,0))
 const flash=k.lamp(0,0,0,'f4f6ff',22,0)
 let flashAt=-1e9,last=0
 const cameraBox=(f)=>{
  const m=B.MeshBuilder.CreateBox('macchina',{width:.18,height:.12,depth:.1},scene)
  const mat=new B.StandardMaterial('nero',scene);mat.diffuseColor=new C(.05,.05,.06);mat.emissiveColor=new C(.04,.04,.05)
  m.material=mat;m.parent=f.root;m.position.set(0,1.55,.22);return m
 }
 return {
  // A print of the next frame, read back right after it is drawn (the buffer is still intact).
  shot(cb){
   scene.onAfterRenderObservable.addOnce(()=>{
    const c=document.createElement('canvas');c.width=320;c.height=150
    const w=canvas.width,h=w*150/320
    c.getContext('2d').drawImage(canvas,0,(canvas.height-h)/2,w,h,0,0,320,150)
    cb(c.toDataURL('image/jpeg',.72))
   })
  },
  flash(x,y,z){flash.position.set(x,y,z);flashAt=performance.now()},
  // view: me {x,y,z,f,yaw}, them {x,y,z,f,yaw,role,moving} or null, role of the viewer, playing.
  render(now,me,them,yaw,pitch,{role,playing,look=0,shake=0,frozen=false}={}){
   const dt=k.pace(now);last=now
   if(!playing){
    me={x:-1.2+.4*Math.sin(now/5000),y:H,z:-4.4,f:1};yaw=.15*Math.sin(now/7000)+.1;pitch=.05
    them=null
   }
   const eyeY=me.y+1.55
   // The photographer's modelling lamp; the dead guest sees by a faint cold glow.
   k.eye(me.x,eyeY,me.z,yaw,pitch,{torchOn:true,shake})
   const ghost=playing&&role==='ospite'
   k.torch.intensity=ghost?.65:playing?.95:.5;k.torch.diffuse=ghost?new C(.7,.8,1):new C(1,.93,.8)
   const near=lights.filter(l=>l.f===me.f||Math.abs(l.f*H-me.y)<2.5).map(l=>({l,d:Math.hypot(l.x-me.x,l.z-me.z)})).sort((a,b)=>a.d-b.d)
   pool.forEach((p,i)=>{
    const n=near[i]
    if(!n){p.intensity=0;return}
    p.position.set(n.l.x,n.l.f*H+n.l.y,n.l.z);p.diffuse=color(n.l.hex);p.range=n.l.range
    p.intensity=(n.l.i??1)*(.9+.12*Math.sin(now/90+i*2)*(Math.random()<.02?4:1))
   })
   const fa=(now-flashAt)/1000
   flash.intensity=fa<.25?14*(1-fa/.25):0
   // The other player as a figure; the guest looks like one of the guests.
   for(const key of ['foto','ospite']){
    const a=actors[key]
    if(a&&!(them&&them.role===key))a.root.setEnabled(false)
   }
   if(them){
    const a=actor(them.role,them.role==='ospite'?looks[look]:{cloth:'141418',skin:'b9ae9e',hair:'2a1c14',trousers:'101012'})
    if(them.role==='foto'&&!a.cam)a.cam=cameraBox(a)
    a.root.setEnabled(true)
    a.root.position.set(them.x,them.y,them.z);a.root.rotation.y=them.yaw??0
    walk(a,dt,them.moving?1:0)
    if(!them.moving)for(const l of a.limbs)l.m.rotation.x*=.8
   }
   if(k.pipe){
    // The dead see in sepia and a little more light; a stare freezes the picture.
    const ip=k.pipe.imageProcessing
    ip.exposure=role==='ospite'&&playing?1.55:1.2
    ip.colorCurves.globalSaturation=role==='ospite'&&playing?-70:-20
    k.pipe.chromaticAberrationEnabled=frozen
    if(frozen)k.pipe.chromaticAberration.aberrationAmount=6
   }
   k.render()
  }
 }
}
