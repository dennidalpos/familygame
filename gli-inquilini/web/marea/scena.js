import {scena} from '../kit/scena.js'
import {space,houses,things,channels,rocks,boats,lights,BOUND,stairs,ritrovo} from './mappa.js'
// The seabed at night: wet sand, sunken roofless houses with laid tables, wrecks, a lighthouse,
// the feast lights behind the sea wall, and the tide coming back.
export function fondale(canvas){
 const k=scena(canvas,{fog:'0b1519',density:.036,curves:{globalSaturation:-25,shadowsHue:190,shadowsDensity:55,highlightsHue:200,highlightsDensity:10}})
 const {B,V,C,scene,box,floor,lit,plain,materials:M,texture,sign,figura,walk,color,rand}=k
 const sand=texture(512,512,(g,w,h)=>{
  g.fillStyle='#4a4338';g.fillRect(0,0,w,h)
  // Ripples left by the water, and shells.
  for(let y=0;y<h;y+=6){g.strokeStyle=y%12?'#3e382f':'#5a5244';g.lineWidth=2;g.beginPath();for(let x=0;x<=w;x+=8)g.lineTo(x,y+3*Math.sin(x/23+y/40));g.stroke()}
  for(let i=0;i<4000;i++){g.fillStyle=['#2f2a23','#605848','#3a3a33','#6e6656'][i%4];g.fillRect(rand()*w,rand()*h,2,2)}
  for(let i=0;i<60;i++){g.fillStyle='#b8ad98';g.beginPath();g.ellipse(rand()*w,rand()*h,3,2,rand()*3,0,7);g.fill()}
  for(let i=0;i<30;i++){g.strokeStyle='#1d2a1c';g.lineWidth=3;g.beginPath();const x=rand()*w,y=rand()*h;g.moveTo(x,y);g.bezierCurveTo(x+10,y+20,x-10,y+30,x+5,y+50);g.stroke()}
 })
 Object.assign(M,{
  sabbia:lit(sand,{glow:.34,bump:false,spec:.25}),pietra:lit('pietra',{glow:.4}),vecchio:lit('muro-vecchio',{glow:.4,tint:'9fb0a0'}),
  legno:lit('legno',{glow:.36,spec:.1}),tinta:plain(.4),luce:plain(1.7)
 })
 floor(BOUND.x0,BOUND.x1,0,BOUND.z1,0,'sabbia','ffffff',4)
 floor(BOUND.x0,BOUND.x1,BOUND.z0,0,.02,'pietra','8a8478',2)
 for(const o of space.floors[0].solids){
  const {x,z,a,b,h,kind}=o
  switch(kind){
   case 'muro':box(x,0,z,a,h,b,'pietra','8a8478');break
   case 'tavola':
    box(x,0,z,a,h,b,'legno','6a5038');box(x,h,z,a+.15,.02,b+.15,'tinta','d8d2c4')
    for(const u of [-.6,0,.6]){box(x+u,h+.02,z-.2,.26,.02,.26,'tinta','f0ece2');box(x+u,h+.02,z+.25,.06,.14,.06,'tinta','c8d8e0')}
    break
   case 'scoglio':box(x,0,z,a,h*(.7+rand()*.5),b,'pietra','4a5048',{angle:rand()*.4});break
   case 'barca':box(x,0,z,a,h*.6,b,'legno','4a3a2c',{angle:.05});box(x,h*.6,z,a*.9,.1,b*.4,'legno','3a2c20');break
   case 'faro':
    box(x,0,z,a,h,b,'tinta','d8d0c0');for(let i=0;i<4;i++)box(x,2+i*2.6,z,a+.05,.8,b+.05,'tinta','8a2020',{top:false})
    box(x,h,z,a*.8,1.4,b*.8,'luce','fff2c0');box(x,h+1.4,z,a,.3,b,'tinta','2a2a2a')
    break
   case 'bancarella':box(x,0,z,a,1,b,'legno','7a5a3a');box(x,2.2,z,a+.3,.15,b+.3,'tinta',['b03030','2a6a9a','c0a030'][Math.round(x)&1?0:1]);for(const u of [-1,1])box(x+u*a/2.2,0,z,.1,2.2,.1,'legno','5a4028');break
   case 'ruota':box(x,0,z,.2,1.6,.2,'legno','5a4028');break
   default:box(x,0,z,a,h,b,'vecchio','ffffff')
  }
 }
 // Feast lights strung along the shore.
 for(let i=0;i<30;i++)box(-22+i*44/29,2.6+.3*Math.sin(i*1.3),-1.6-Math.abs(Math.sin(i))*2,.09,.09,.09,'luce',['ffd080','ff6040','80c0ff'][i%3])
 k.bake()
 sign((g,w,h)=>{
  g.fillStyle='#1a0e08';g.fillRect(0,0,w,h);g.translate(w/2,h/2)
  for(let i=0;i<12;i++){g.rotate(Math.PI/6);g.fillStyle=i%2?'#c8322a':'#e8d8b0';g.beginPath();g.moveTo(0,0);g.arc(0,0,w*.45,0,Math.PI/6);g.fill()}
  g.fillStyle='#1a0e08';g.beginPath();g.arc(0,0,14,0,7);g.fill()
 },3,2.1,-4.12,1.5,1.5,{angle:Math.PI,glow:.8})
 sign((g,w,h)=>{g.fillStyle='#e8dcc0';g.fillRect(0,0,w,h);g.fillStyle='#7a1a12';g.font='bold 30px Georgia';g.textAlign='center';g.fillText('GRANDE LOTTERIA',w/2,46);g.font='22px Georgia';g.fillText('della buona stagione',w/2,82)},-4,2.8,-4.75,2.4,.8,{angle:Math.PI,glow:.7})
 // Moonlight over everything.
 const moon=new B.HemisphericLight('luna',new V(.2,1,.4),scene);moon.intensity=.57;moon.diffuse=color('9ab4c8');moon.groundColor=color('1a2024')
 // Things on the tables, glowing faintly until taken.
 const thingMat=new B.StandardMaterial('cosa',scene);thingMat.emissiveColor=new C(1,.85,.6);thingMat.disableLighting=true
 const objects=things.map(s=>{
  const root=new B.TransformNode(houses[s.id].thing,scene)
  root.position.set(s.x,.83,s.z+.95)
  root.rotation.y=.18*(s.id-2)
  const material=new B.StandardMaterial('ricordo',scene)
  material.diffuseColor=color(['bb4436','456b77','a15371','c9a155','ddc9aa','e7c58d'][s.id])
  material.emissiveColor=material.diffuseColor.scale(.28)
  function part(mesh,x,y,z,mat=material){
   mesh.material=mat;mesh.parent=root;mesh.position.set(x,y,z);mesh.isPickable=false;return mesh
  }
  const block=(x,y,z,width,height,depth,mat)=>part(B.MeshBuilder.CreateBox('dettaglio',{width,height,depth},scene),x,y,z,mat)
  const oval=(x,y,z,diameterX,diameterY,diameterZ)=>part(B.MeshBuilder.CreateSphere('dettaglio',{diameterX,diameterY,diameterZ,segments:10},scene),x,y,z)
  switch(s.id){
   case 0: oval(0,.065,0,.18,.13,.36);oval(0,.12,-.1,.16,.15,.13);block(0,.145,.01,.17,.025,.04,thingMat);break
   case 1: block(0,.025,0,.32,.05,.42,thingMat);block(0,.058,0,.34,.018,.43);block(-.14,.067,0,.035,.01,.42);break
   case 2: for(const k of [-1,1]){oval(k*.06,.035,0,.16,.06,.09);block(k*.05,.015,.1,.065,.018,.2).rotation.y=k*.25}break
   case 3: oval(0,.07,0,.17,.14,.18);block(0,.07,.12,.1,.065,.16);break
   case 4: for(let i=-3;i<=3;i++)oval(i*.032,.045,0,.055,.09,.28-Math.abs(i)*.035).rotation.y=i*.16;break
   case 5: block(0,.01,0,.36,.012,.2);for(let i=0;i<6;i++)block(-.1+i*.04,.018,.04,.012,.005,.044,thingMat);break
  }
  return root
 })
 // Water: the returning tide and the channels flooded by the bell.
 const waterMat=new B.StandardMaterial('acqua',scene)
 waterMat.diffuseColor=color('0d2a30');waterMat.emissiveColor=color('0a1e24');waterMat.specularColor=new C(.6,.7,.75);waterMat.specularPower=64;waterMat.alpha=.88
 const sea=B.MeshBuilder.CreateGround('mare',{width:120,height:1},scene);sea.material=waterMat;sea.position.y=.18
 const canals=channels.map(c=>{const m=B.MeshBuilder.CreateGround('canale',{width:BOUND.x1-BOUND.x0,height:c.z1-c.z0},scene);m.material=waterMat;m.position.set(0,.12,(c.z0+c.z1)/2);m.setEnabled(false);return m})
 // The lighthouse beam turns slowly.
 const beamMat=new B.StandardMaterial('fascio',scene);beamMat.emissiveColor=new C(1,.95,.75);beamMat.alpha=.12;beamMat.disableLighting=true;beamMat.backFaceCulling=false
 const beam=B.MeshBuilder.CreateCylinder('fascio',{height:40,diameterTop:.6,diameterBottom:9,tessellation:16},scene)
 beam.material=beamMat;beam.rotation.z=Math.PI/2;beam.setPivotPoint(new V(0,-20,0))
 const beamRoot=new B.TransformNode('faro',scene);beamRoot.position.set(0,12.7,54);beam.parent=beamRoot;beam.position.set(20,0,0)
 // Footprints in the sand (only the village sees them).
 const stepMat=new B.StandardMaterial('orma',scene)
 stepMat.diffuseTexture=texture(64,128,(g,w,h)=>{g.fillStyle='#000';g.beginPath();g.ellipse(w/2,h*.62,w*.3,h*.3,0,0,7);g.fill();for(let i=0;i<5;i++){g.beginPath();g.arc(w/2-w*.24+i*w*.12,h*.24-Math.abs(i-1.5)*4,w*.07,0,7);g.fill()}},true)
 stepMat.diffuseTexture.hasAlpha=true;stepMat.useAlphaFromDiffuseTexture=true;stepMat.emissiveColor=color('5a8a90');stepMat.disableLighting=true
 const steps=Array.from({length:160},()=>{const s=B.MeshBuilder.CreatePlane('orma',{width:.2,height:.34},scene);s.material=stepMat;s.rotation.x=Math.PI/2;s.isVisible=false;s.isPickable=false;return s})
 const people={
  genitore:figura({cloth:'34383c',skin:'b8ab9a',hair:'241c16',trousers:'2a2c2e'},{animated:true,name:'genitore'}),
  paese:figura({cloth:'1e2a2a',skin:'9a9284',hair:'101010',trousers:'1a1e1e',hat:'2a3a2a'},{animated:true,name:'paese'})
 }
 // The village carries a lantern: its light travels with the figure.
 const lantern=k.lamp(0,0,0,'ffb060',11,1.6)
 const lanternBox=B.MeshBuilder.CreateBox('lanterna',{size:.18},scene);lanternBox.material=thingMat;lanternBox.parent=people.paese.root;lanternBox.position.set(.32,1.05,.2)
 for(const p of Object.values(people))p.root.setEnabled(false)
 const figlia=figura({cloth:'c49c38',hair:'392112',dress:true,child:true},{name:'figlia'})
 figlia.root.position.set(ritrovo.x,.03,ritrovo.z)
 const lampada=B.MeshBuilder.CreateSphere('lampada della figlia',{diameter:.19,segments:10},scene)
 lampada.material=thingMat;lampada.parent=figlia.root;lampada.position.set(.32,1.12,.1)
 const shore=[0,1,2].map(()=>k.lamp(0,0,0))
 let last=0
 return {
  render(now,me,them,yaw,pitch,{role,playing,tide=99,flood=[],taken=[],prints=[],shake=0,t=0}={}){
   const dt=k.pace(now)
   if(!playing){me={x:-2+Math.sin(now/6000),y:0,z:14+Math.sin(now/9000)*2,f:0};yaw=Math.PI*.1+.2*Math.sin(now/8000);pitch=-.02;them=null;tide=99}
   figlia.root.setEnabled(playing&&taken.length>=3)
   const village=playing&&role==='paese'
   k.eye(me.x,me.y+1.6,me.z,yaw,pitch,{torchOn:village,shake})
   k.torch.intensity=village?1.8:0;k.torch.diffuse=color('ffc080');k.torch.range=16
   // Lamps: the shore lights nearest to the eye.
   const near=lights.map(l=>({l,d:Math.hypot(l.x-me.x,l.z-me.z)})).sort((a,b)=>a.d-b.d)
   shore.forEach((p,i)=>{const n=near[i];p.position.set(n.l.x,2.6,n.l.z);p.diffuse=color(n.l.hex);p.range=n.l.range;p.intensity=1+.15*Math.sin(now/130+i)})
   // Tide plane from the waterline out past the lighthouse.
   const far=BOUND.z1+20,from=Math.max(0,Math.min(far,tide))
   sea.setEnabled(from<far-1);sea.scaling.z=Math.max(.01,far-from);sea.position.z=(far+from)/2
   sea.position.y=.15+.03*Math.sin(now/700)
   canals.forEach((m,i)=>m.setEnabled((flood[i]??-1)>t))
   beamRoot.rotation.y=now/2600
   objects.forEach((m,i)=>m.setEnabled(!taken.includes(i)))
   // Footprints: fresher ones darker.
   steps.forEach((s,i)=>{
    const p=prints[i]
    if(!p||!village){s.isVisible=false;return}
    const [x,z,a,age,side]=p
    s.isVisible=true;s.position.set(x+Math.cos(a)*(side?.11:-.11),.03,z-Math.sin(a)*(side?.11:-.11));s.rotation.y=a
    s.visibility=Math.max(.15,1-age/20)
   })
   for(const [key,f] of Object.entries(people)){
    const on=!!them&&them.role===key
    f.root.setEnabled(on)
    if(!on)continue
    f.root.position.set(them.x,them.y,them.z);f.root.rotation.y=them.yaw??0
    walk(f,dt,them.moving?1:0)
    if(!them.moving)for(const l of f.limbs)l.m.rotation.x*=.8
   }
   // The lantern glows wherever the village player is, seen or not by the parent.
   const v=playing?(role==='paese'?{x:me.x,z:me.z,y:me.y}:them?.role==='paese'?them:null):null
   lantern.setEnabled(!!v);if(v)lantern.position.set(v.x+.3,v.y+1.1,v.z)
   k.render()
  }
 }
}
