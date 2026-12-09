import {walls,doors,props,H,sites,floors,height,zone,stairs,holes,walled,watchers} from './mappa.js'
export function world(canvas){
 const B=BABYLON,V=B.Vector3,C=B.Color3
 const engine=new B.Engine(canvas,true,{stencil:false})
 if(engine.webGLVersion<2)throw Error('WebGL 2')
 const scene=new B.Scene(engine)
 const FOG=new C(.018,.026,.032)
 scene.clearColor=new B.Color4(FOG.r,FOG.g,FOG.b,1)
 scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogDensity=.052;scene.fogColor=FOG
 scene.ambientColor=C.Black()
 const cam=new B.FreeCamera('eyes',V.Zero(),scene)
 cam.minZ=.055;cam.maxZ=60;cam.fov=1.18
 const color=hex=>C.FromHexString('#'+hex)
 let seed=203
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function texture(w,h,draw,alpha=false){
  const t=new B.DynamicTexture('paint',{width:w,height:h},scene,true)
  t.hasAlpha=alpha
  draw(t.getContext(),w,h);t.update();return t
 }
 function mat(t){
  const m=new B.StandardMaterial('baked',scene);m.disableLighting=true
  m.emissiveColor=C.White();m.diffuseTexture=t;m.backFaceCulling=false;return m
 }
 // Value noise for the untextured, baked surfaces and the floor glaze.
 const paint=mat(texture(256,256,g=>{
  const pixels=g.createImageData(256,256)
  const layers=[2,4,8,16,32,64].map(n=>Array.from({length:n*n},rand))
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   let val=215
   layers.forEach((l,i)=>{
    const n=2<<i,a=x*n/256,b=y*n/256,u=a%1,v=b%1
    const at=(k,j)=>l[((Math.floor(a)+k)%n)+((Math.floor(b)+j)%n)*n]
    val+=46*((at(0,0)*(1-u)+at(1,0)*u)*(1-v)+(at(0,1)*(1-u)+at(1,1)*u)*v-.5)/(1+i*.36)
   })
   pixels.data.set([val,val,val,255],4*(x+y*256))
  }
  g.putImageData(pixels,0,0)
  for(let i=0;i<22000;i++){g.fillStyle='rgba(20,10,0,'+rand()*.25+')';g.fillRect(rand()*256,rand()*256,1,rand()*4)}
  for(let i=0;i<100;i++){g.fillStyle='#21130310';g.fillRect(rand()*256,rand()*256,rand()*45,rand()*34)}
 }))
 paint.lit=false
 paint.diffuseTexture.wrapU=paint.diffuseTexture.wrapV=B.Texture.WRAP_ADDRESSMODE

 // Rotted damask wallpaper painted over the CC0 plaster scan.
 function wallpaper(g,w,h,img){
  if(img)g.drawImage(img,0,0,w,h);else{g.fillStyle='#b9b0a0';g.fillRect(0,0,w,h)}
  g.fillStyle='#5e6a5a33';g.fillRect(0,0,w,h)
  for(let x=0;x<w;x+=64){g.fillStyle='#2e352c22';g.fillRect(x,0,26,h)}
  g.strokeStyle='#38402f55';g.lineWidth=3
  for(let y=-32;y<h+64;y+=128)for(let x=-32;x<w+64;x+=128)for(const [dx,dy] of [[0,0],[64,64]]){
   const cx=x+dx,cy=y+dy
   g.beginPath();g.ellipse(cx,cy,20,34,0,0,7);g.stroke()
   for(const k of [-1,1]){
    g.beginPath();g.moveTo(cx,cy-30);g.bezierCurveTo(cx+k*30,cy-10,cx+k*26,cy+18,cx,cy+34);g.stroke()
    g.beginPath();g.arc(cx+k*30,cy,6,0,7);g.stroke()
   }
  }
  const r=mulberry(77)
  for(let i=0;i<14;i++){
   const x=r()*w,y=r()*h,s=30+r()*90
   const stain=g.createRadialGradient(x,y,2,x,y,s)
   stain.addColorStop(0,'#3a2a1255');stain.addColorStop(.7,'#4b371833');stain.addColorStop(1,'#4b371800')
   g.fillStyle=stain;g.fillRect(x-s,y-s,2*s,2*s)
  }
  // Water runs and peeling strips.
  for(let i=0;i<9;i++){
   const x=r()*w,y=r()*h*.4,l=60+r()*260
   const run=g.createLinearGradient(0,y,0,y+l);run.addColorStop(0,'#2a1f1066');run.addColorStop(1,'#2a1f1000')
   g.fillStyle=run;g.fillRect(x,y,3+r()*6,l)
  }
  for(let i=0;i<6;i++){
   const x=r()*w,y=r()*h,pw=20+r()*50,ph=30+r()*80
   g.fillStyle='#cfc6b2cc';g.beginPath();g.moveTo(x,y)
   for(let k=0;k<8;k++)g.lineTo(x+pw*(k%2?1:.3+r()*.5),y+ph*k/7)
   g.fill();g.strokeStyle='#1a120a88';g.lineWidth=2;g.stroke()
  }
  for(let i=0;i<3000;i++){g.fillStyle=i%3?'#1b231122':'#ffffff10';g.fillRect(r()*w,h*.7+r()*h*.3,2,2)}
 }
 function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
 const paper=texture(512,512,(g,w,h)=>wallpaper(g,w,h))
 {const img=new Image();img.onload=()=>{wallpaper(paper.getContext(),512,512,img);paper.update()};img.src='tex/muro.jpg'}

 // Lit, textured materials. Vertex colours carry the baked light pools.
 const bumps=[]
 function lit(name,file,{scale=1,bump=true,glow=1.25,spec=.06,diffuse}={}){
  const m=new B.StandardMaterial(name,scene)
  const t=diffuse||new B.Texture('tex/'+file+'.jpg',scene)
  t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE
  t.uScale=t.vScale=scale;m.diffuseTexture=t
  if(bump){const n=new B.Texture('tex/'+file+'-n.jpg',scene);n.uScale=n.vScale=scale;n.level=.9;m.bumpTexture=n;bumps.push([m,n])}
  m.emissiveColor=new C(glow,glow,glow)
  m.specularColor=new C(spec,spec,spec);m.specularPower=28
  m.backFaceCulling=false;m.twoSidedLighting=true;m.maxSimultaneousLights=4
  m.lit=true;return m
 }
 const M={
  baked:paint,
  muro:lit('muro','muro',{diffuse:paper}),
  vecchio:lit('vecchio','muro-vecchio'),
  legno:lit('legno','legno',{glow:1.2,spec:.1}),
  pietra:lit('pietra','pietra'),
  pavimento:lit('pavimento','pavimento',{scale:.5,spec:.35,glow:1.35}),
  metallo:lit('metallo','metallo',{bump:false,spec:.3}),
  soffitto:lit('soffitto','soffitto',{glow:1}),
  // Dust sheets over the furniture: stained, never washed.
  telo:lit('telo','muro-vecchio',{bump:false,glow:1.15,spec:.02})
 }

 const wood='5a3a2c', brass='a28a60',stone='9a968c',ink='1c1d20'
 // Batch geometry per material with baked light pools and ambient shading on vertices.
 const bufs={}
 let base=0,local=false,mk='baked',formKey='baked'
 const lights=[[-10,-2],[0,-2],[10,-2],[-8,4],[0,5],[8,6],[-14,4],[14,4],[0,11]]
 // Half the bulbs are dead; the pattern changes per floor.
 const alive=(f,i)=>(i*7+f*5)%3!==0
 function face(O,U,W,hex,shade,glow,k=mk){
  const b=bufs[k]??={pos:[],uv:[],col:[],idx:[]}
  const a=Math.hypot(...U),l=Math.hypot(...W),nx=Math.ceil(a/1.45),ny=Math.ceil(l/1.45),start=b.pos.length/3,c=color(hex)
  const f=Math.round(base/H)
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const [x,y,z]=O.map((v,n)=>v+U[n]*i/nx+W[n]*j/ny)
   b.pos.push(x,y+base,z);b.uv.push(i*a/nx,j*l/ny)
   let pool=0
   if(!local&&!glow)lights.forEach(([X,Z],n)=>{if(alive(f,n))pool=Math.max(pool,1/(1+((x-X)**2+(z-Z)**2)*.3+(y-2.6)**2*.12))})
   const light=local?.78:.4+1.05*pool
   const kk=glow?1.45:shade*light*(y<.25&&shade<1?.6:1)
   // Warm sodium near live bulbs, drowned cyan everywhere else.
   const w=local||glow?.5:Math.min(1,pool*1.4)
   b.col.push(c.r*kk*(.72+.45*w),c.g*kk*(.9+.02*w),c.b*kk*(1.18-.48*w),glow===2?.5:1)
   if(i&&j){const n=start+j*(nx+1)+i;b.idx.push(n,n-1,n-nx-2,n,n-nx-2,n-nx-1)}
  }
 }
 function box(x,y,z,a,h,b,c,glow=false,k=mk){
  const X=x-a/2,Z=z-b/2,Y=y-h/2,u=[a,0,0],v=[0,h,0],w=[0,0,b]
  for(const s of [0,1]){
   face([X,Y+s*h,Z],u,w,c,s?1:.55,glow,k)
   face([X+s*a,Y,Z],v,w,c,.69,glow,k)
   face([X,Y,Z+s*b],u,v,c,.88,glow,k)
  }
 }
 function build(k,b,material){
  const mesh=new B.Mesh('g-'+k,scene),data=new B.VertexData()
  Object.assign(data,{positions:b.pos,indices:b.idx,colors:b.col,uvs:b.uv})
  if(material.lit!==false){const n=[];B.VertexData.ComputeNormals(b.pos,b.idx,n);data.normals=n}
  data.applyToMesh(mesh);mesh.material=material;return mesh
 }
 function batch(){
  const out=[]
  for(const k of Object.keys(bufs)){if(bufs[k].idx.length)out.push(build(k,bufs[k],M[k]));delete bufs[k]}
  return out
 }
 const one=()=>{const [m,...rest]=batch();for(const r of rest)r.parent=m;return m}
 function panel(x,y,z,a,h,m,angle=0){
  const p=B.MeshBuilder.CreatePlane('print',{width:a,height:h},scene)
  p.position.set(x,y+base,z);p.rotation.y=angle;p.material=m;return p
 }
 function label(x,y,z,s,angle=0){
  const m=mat(texture(256,64,g=>{
   g.fillStyle='#1d1e1c';g.fillRect(0,0,256,64);g.strokeStyle='#7a6a48';g.strokeRect(4,4,248,56)
   g.fillStyle='#b9a77e';g.font='bold 25px Georgia';g.textAlign='center';g.fillText(s,128,41)
   for(let i=0;i<900;i++){g.fillStyle=i%2?'#0008':'#5a3a2240';g.fillRect(rand()*256,rand()*64,rand()*6,2)}
  }))
  m.emissiveColor=new C(.55,.55,.55)
  panel(x,y,z,1.4,.35,m,angle)
 }
 // Decals: blood, handprints, scratches and writing, revealed by the torch.
 function decalMat(draw,w=256,h=256){
  const m=new B.StandardMaterial('decal',scene)
  m.diffuseTexture=texture(w,h,draw,true);m.useAlphaFromDiffuseTexture=true
  m.emissiveColor=new C(.32,.3,.3);m.specularColor=new C(.25,.1,.1);m.backFaceCulling=false
  m.zOffset=-2;m.maxSimultaneousLights=4;return m
 }
 const blood=(g,x,y,s,r)=>{
  g.fillStyle='#5c0705';g.beginPath();g.arc(x,y,s,0,7);g.fill()
  for(let i=0;i<24;i++){
   const a=r()*7,d=s*(1+r()*1.6),q=s*(.08+r()*.28)
   g.beginPath();g.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,q,0,7);g.fill()
  }
 }
 const splat=decalMat((g,w,h)=>{const r=mulberry(9);blood(g,w/2,h/2,38,r)
  for(let i=0;i<7;i++){const x=w/2+(r()-.5)*70;g.fillStyle='#4a0504';g.fillRect(x,h/2,3+r()*4,40+r()*90)}})
 const hands=decalMat(g=>{const r=mulberry(4);g.fillStyle='#4f0605'
  for(let k=0;k<3;k++){const x=50+k*70+r()*20,y=90+r()*70,a=r()-.5
   g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.ellipse(0,0,20,25,0,0,7);g.fill()
   for(let f=0;f<5;f++){g.save();g.rotate(-.9+f*.42);g.fillRect(-4,-58,8,34);g.restore()}
   g.fillRect(-3,22,6,30+r()*60);g.restore()}})
 const scratches=decalMat((g,w,h)=>{const r=mulberry(12);g.strokeStyle='#120c08cc';g.lineCap='round'
  for(let k=0;k<4;k++){const x=40+k*48;g.lineWidth=3+r()*3;g.beginPath();g.moveTo(x,30+r()*30)
   g.bezierCurveTo(x+10,90,x-8,150,x+r()*30,220);g.stroke()}})
 const pool=decalMat((g,w,h)=>{const r=mulberry(31);blood(g,w/2,h/2,60,r)
  g.fillStyle='#3c0403';for(let i=0;i<10;i++)g.fillRect(w/2+(r()-.5)*40,h/2,4+r()*8,-r()*120)})
 // One message per storey, plus the one the assembly faces and the one on the walled door.
 const words=['HO CONTATO LE PORTE: SONO DI PIÙ','MAMMA NON È MAMMA','ART. 7 · CHI ESCE VIENE SOSTITUITO','TRE COLPI E SEI DEI NOSTRI','TRE COLPI']
 const writing=words.map((s,i)=>decalMat((g,w,h)=>{const r=mulberry(50+i)
  let size=64
  do{g.font='italic bold '+size+'px Georgia';size-=2}while(g.measureText(s).width>w-36&&size>20)
  g.textAlign='center';g.fillStyle='#600806'
  g.save();g.translate(w/2,110);g.rotate(-.05+r()*.1);g.fillText(s,0,0);g.restore()
  for(let k=0;k<26;k++){const x=40+r()*(w-80);g.fillRect(x,100+r()*16,2+r()*3,20+r()*80)}
 },512,256))
 // Bricks laid across the door of flat 8, mortar still dirty with fingerprints.
 const bricks=mat(texture(256,320,(g,w,h)=>{
  const r=mulberry(21);g.fillStyle='#5b4f45';g.fillRect(0,0,w,h)
  for(let y=0,row=0;y<h;y+=20,row++)for(let x=row%2?-24:0;x<w;x+=48){
   const t=70+r()*40;g.fillStyle='rgb('+(t+40)+','+(t*.62|0)+','+(t*.5|0)+')';g.fillRect(x+2,y+2,44,16)
  }
  for(let i=0;i<40;i++){g.fillStyle='#2a0504'+(['55','88','aa'][i%3]);g.beginPath();g.ellipse(60+r()*140,120+r()*160,5,7,r()*3,0,7);g.fill()}
  for(let i=0;i<6000;i++){g.fillStyle=i%2?'#0003':'#fff1';g.fillRect(r()*w,r()*h,2,2)}
 }))
 bricks.emissiveColor=new C(.5,.46,.44)
 // Static on the porter's television, scrolled at random every frame.
 const snow=mat(texture(128,96,(g,w,h)=>{
  const px=g.createImageData(w,h)
  for(let i=0;i<w*h;i++){const v=Math.random()*255|0;px.data.set([v*.8,v*.9,v,255],i*4)}
  g.putImageData(px,0,0)
 }))
 snow.diffuseTexture.wrapU=snow.diffuseTexture.wrapV=B.Texture.WRAP_ADDRESSMODE
 snow.emissiveColor=new C(1.3,1.35,1.45);snow.fogEnabled=false
 function decal(m,x,y,z,a,h,angle=0,flat=false){
  const p=panel(x,y,z,a,h,m,angle);if(flat)p.rotation.x=Math.PI/2
  return p
 }
 // Night street beyond an open exit: fog, a dead moon and one cold lamp.
 const street=mat(texture(512,640,g=>{
  const sky=g.createLinearGradient(0,0,0,640);sky.addColorStop(0,'#04070d');sky.addColorStop(.55,'#1b2a33');sky.addColorStop(1,'#0b0f12')
  g.fillStyle=sky;g.fillRect(0,0,512,640)
  const moon=g.createRadialGradient(120,90,4,120,90,120);moon.addColorStop(0,'#e9f3ffcc');moon.addColorStop(.12,'#b9cddc66');moon.addColorStop(1,'#b9cddc00')
  g.fillStyle=moon;g.fillRect(0,0,300,260)
  for(let i=0;i<6;i++){
   const y=110+rand()*130;g.fillStyle=['#0d1217','#11171c','#0a0e12'][i%3];g.fillRect(i*90,y,89,420-y)
   for(let j=y+15;j<380;j+=46)for(const dx of [14,54]){g.fillStyle=rand()<.07?'#7d8f6a':'#06080a';g.fillRect(i*90+dx,j,18,30)}
  }
  const mist=g.createLinearGradient(0,300,0,520);mist.addColorStop(0,'#7c94a000');mist.addColorStop(.6,'#7c94a066');mist.addColorStop(1,'#7c94a022')
  g.fillStyle=mist;g.fillRect(0,300,512,340)
  g.fillStyle='#0b0d0f';g.fillRect(0,470,512,170)
  g.fillStyle='#16191c';g.fillRect(388,212,7,300)
  const lamp=g.createRadialGradient(392,206,2,392,206,110);lamp.addColorStop(0,'#e2f4ffee');lamp.addColorStop(.25,'#8fb3c455');lamp.addColorStop(1,'#8fb3c400')
  g.fillStyle=lamp;g.fillRect(282,96,220,220)
  const cone=g.createLinearGradient(0,210,0,520);cone.addColorStop(0,'#cfe6f244');cone.addColorStop(1,'#cfe6f200')
  g.fillStyle=cone;g.beginPath();g.moveTo(386,210);g.lineTo(300,520);g.lineTo(480,520);g.lineTo(398,210);g.fill()
  // Someone waits under the lamp.
  g.fillStyle='#030405';g.beginPath();g.ellipse(350,420,9,12,0,0,7);g.fill()
  g.beginPath();g.moveTo(340,430);g.lineTo(334,505);g.lineTo(366,505);g.lineTo(360,430);g.fill()
  for(let i=0;i<30000;i++){g.fillStyle=i%2?'#00000030':'#c8dce81a';g.fillRect(rand()*512,rand()*640,1,3+rand()*5)}
 }))
 street.emissiveColor=new C(1.25,1.25,1.25)
 // Portraits of the dead tenants with the eyes scratched out.
 const art=mat(texture(256,384,(g,w,h)=>{
  const fade=g.createRadialGradient(128,150,3,128,170,230);fade.addColorStop(0,'#5d5648');fade.addColorStop(1,'#141214')
  g.fillStyle=fade;g.fillRect(0,0,w,h)
  g.fillStyle='#0c0b0c';g.beginPath();g.ellipse(128,330,95,90,0,Math.PI,0);g.fill()
  g.fillStyle='#9d968a';g.beginPath();g.ellipse(128,160,48,64,0,0,7);g.fill()
  g.fillStyle='#161314';g.beginPath();g.ellipse(128,112,56,40,0,Math.PI,0);g.fill()
  for(const k of [-1,1]){
   g.fillStyle='#050404';g.beginPath();g.ellipse(128+k*19,150,11,14,0,0,7);g.fill()
   g.fillStyle='#3a0605';g.fillRect(126+k*19,158,4,40+rand()*50)
  }
  g.fillStyle='#070505';g.beginPath();g.ellipse(128,206,9,16,0,0,7);g.fill()
  for(let i=0;i<14000;i++){g.fillStyle=i%2?'#e8d9b81c':'#0004';g.fillRect(rand()*w,rand()*h,2,3)}
 }))
 art.emissiveColor=new C(.55,.55,.55)
 const soft=(inner,outer)=>texture(128,128,g=>{
  const flare=g.createRadialGradient(64,64,0,64,64,63)
  flare.addColorStop(0,inner);flare.addColorStop(1,outer)
  g.fillStyle=flare;g.fillRect(0,0,128,128)
 })
 const halo=mat(soft('#ffd9a0','#000'))
 halo.alphaMode=B.Engine.ALPHA_ADD;halo.alpha=.5;halo.fogEnabled=false
 const redHalo=mat(soft('#ff3b2a','#000'))
 redHalo.alphaMode=B.Engine.ALPHA_ADD;redHalo.alpha=.7;redHalo.fogEnabled=false
 // Wet floor: a thin specular layer reflects the live lamps.
 const glaze=new B.ShaderMaterial('terrazzo',scene,{
  vertexSource:`precision highp float;
  attribute vec3 position;
  uniform mat4 world,worldViewProjection;
  varying vec3 pt;
  void main(){pt=(world*vec4(position,1.)).xyz;gl_Position=worldViewProjection*vec4(position,1.);}`,
  fragmentSource:`precision highp float;
  varying vec3 pt;
  uniform vec3 eye;
  uniform sampler2D grain;
  void main(){
    vec3 v=normalize(pt-eye);
    vec2 p=pt.xz;
    float grit=texture2D(grain,p*.65).r;
    vec2 mirror=p+v.xz*2.65/max(.09,-v.y+(.83-grit)*.09);
    vec2 lamp=vec2(clamp(floor(mirror.x/10.+.5),-1.,1.)*10.,-2.);
    float d=length(mirror-lamp);
    float light=(.42*exp(-d*2.35)+.12*exp(-d*.6))*grit;
    float edge=smoothstep(0.,.65,min(-p.y,4.+p.y));
    gl_FragColor=vec4(vec3(.9,.78,.6)*edge,light*edge);
  }`
 },{attributes:['position'],uniforms:['world','worldViewProjection','eye'],samplers:['grain'],needAlphaBlending:true})
 glaze.setTexture('grain',paint.diffuseTexture)
 for(const f of [0,1]){
  const tiles=B.MeshBuilder.CreateGround('polish',{width:24,height:4},scene)
  tiles.material=glaze;tiles.position.set(0,f*H+.006,-2)
 }
 // Exit signs: dark until the doors open, then a buzzing red glow.
 const drawSign=g=>{
  g.fillStyle='#0a0606';g.fillRect(0,0,256,96);g.fillStyle='#ff2a1a';g.fillRect(6,6,244,84)
  g.fillStyle='#fff1e8';g.font='bold 44px DM, Arial';g.textAlign='center';g.fillText('USCITA',150,64)
  g.beginPath();g.arc(36,30,7,0,7);g.fill();g.fillRect(31,38,10,24)
  g.save();g.translate(36,60);g.rotate(.5);g.fillRect(-3,0,6,22);g.restore();g.save();g.translate(36,60);g.rotate(-.6);g.fillRect(-3,0,6,22);g.restore()
 }
 const signTextures=[]
 const signMat=()=>{
  const m=mat(texture(256,96,drawSign))
  signTextures.push(m.diffuseTexture)
  m.emissiveColor=new C(.15,.06,.06);return m
 }
 // The canvas may paint before the webfont arrives: repaint the signs once it has.
 document.fonts?.load('bold 44px DM').then(()=>signTextures.forEach(t=>{drawSign(t.getContext());t.update()})).catch(()=>{})
 const bulbs=[]
 const gates=[],leaves=[],sheets=[],screens=[]
 const telo='b3ae9f'
 for(let f=0;f<3;f++){
  base=f*H
  box(0,-.1,4,24,.18,16,'8c8a84',false,'soffitto')
  // One continuous dirty-tile floor per storey.
  face([-12,0,-4],[24,0,0],[0,0,16],f===1?'d3bfb4':'c7c6bc',1,false,'pavimento')
  // The top storey is roofed over its rooms; the corridor and the back strip stay open to the night.
  if(f===2)box(0,H-.1,4.65,24,.2,9.3,stone,false,'soffitto')
  const front=sites.find(s=>s.f===f&&s.z<0)
  for(const k of [-1,1]){
   const x=14*k
   for(const z of [-2,10])box(x,-.1,z,4,.2,4,stone,false,'pietra')
   if(f<2){
    for(let i=0;i<20;i++){
     box(x,i*.18+.04,i*.4+.2,4,.25,.4,stone,false,'pietra')
     box(x,i*.18+.17,i*.4+.03,3.9,.018,.05,brass,false,'metallo')
    }
    // Solid soffit under the flight: no more saw-tooth slabs hanging over the stair below.
    face([x-2,-.27,0],[0,3.67,8.15],[4,0,0],stone,.55,false,'pietra')
    // Direction signs sit on the outer wall instead of floating in the stairwell.
    label(k*15.86,2.2,-1.6,'↑   '+floors[f+1],k*Math.PI/2)
   }
   if(f)label(k*15.86,2.2,10,'↓   '+floors[f-1],k*Math.PI/2)
   label(k*11.86,1.6,4,stairs[k<0?0:1].toUpperCase(),k*Math.PI/2)
  }
  for(const {x,z,a,b} of walls.filter(w=>w.f===f)){
   const low=f===2&&Math.abs(x)<12&&(z===-4||z===12)||f===1&&z===12
   const h=low?1.19:H
   box(x,h/2,z,a,h,b,['c4c8bc','d8cdb6','c2c6c4'][f],false,f?'muro':'vecchio')
   box(x,.54,z,a+.025,1.08,b+.025,['7d8a82','8b6a60','78808a'][f],false,'legno')
   for(const y of [.07,1.1,h-.09])box(x,y,z,a+.08,.09,b+.08,y===1.1?brass:wood,false,y===1.1?'metallo':'legno')
  }
  lights.forEach(([x,z],n)=>{
   if(Math.abs(x)>12)return
   if(f===2&&(z<0||z>9))return
   const on=alive(f,n)
   box(x,3.12,z,.032,.67,.032,ink,false,'metallo')
   box(x,2.8,z,.57,.12,.57,brass,false,'metallo')
   box(x,2.68,z,.42,.14,.42,on?(f===2?'9fb8d0':'e8b870'):'2a2622',on)
   if(!on)return
   const bloom=panel(x,2.7,z,2.3,2.3,halo)
   bloom.billboardMode=B.Mesh.BILLBOARDMODE_ALL
   bulbs.push({bloom,f,x,z,place:zone({x,z,f}),phase:rand()*9})
  })
  if(f<2){
   for(let x=-11;x<=11;x++){
    if(Math.abs(x-front.x)<1.4)continue
    box(x,.56,-3.828,.84,.86,.04,wood,false,'legno')
    box(x,.56,-3.798,.75,.77,.035,f?'6b4a40':'4d5a52',false,'legno')
    if((x+1)%5===0){
     box(x,2.18,-3.805,1.53,1.86,.08,wood,false,'legno')
     for(const k of [-1,1])for(const j of [-1,1]){
      box(x+.35*k,2.18+.425*j,-3.739,.63,.78,.03,j===1?'22313d':'121820',true)
      for(let n=0;n<7;n++)box(x+.35*k+rand()*.5-.25,2.18+.425*j,-3.716,.006,rand()*.66,.006,'6d7d86')
     }
     box(x,1.23,-3.74,1.64,.085,.28,stone,false,'pietra')
    }
    if(x%4===0)box(x,3.32,-2,.16,.23,3.77,wood,false,'legno')
   }
   for(const z of [-3.8,-.19])for(const k of [0,1])box(0,3.23+k*.085,z,24,.084,.18+k*.12,stone,false,'pietra')
  }
  for(const d of [...doors,...sites,...walled].filter(d=>d.f===f)){
   const frame=(dx,y,a,h,b,c,k)=>box(d.x+(d.side?0:dx),y,d.z+(d.side?dx:0),d.side?b:a,h,d.side?a:b,c,false,k)
   frame(0,3.06,2,1.08,.24,stone,'pietra')
   for(const k of [-1,1])frame(k,1.26,.14,2.52,.34,wood,'legno')
   frame(0,2.52,2.2,.14,.38,wood,'legno')
   if(walled.includes(d)){
    // Flat 8: the door bricked up from the landing side, the bricks still fingered.
    panel(d.x,1.25,d.z-.16,1.86,2.5,bricks)
    decal(writing[4],d.x,1.55,d.z-.166,1.7,.85)
    label(d.x,2.86,d.z-.125,'INT.  8')
   }else if(d.id!=null){
    const angle=d.z<0?Math.PI:0,inward=d.z<0?1:-1
    const print=panel(d.x,1.24,d.z,1.95,2.5,street,angle)
    const sign=signMat(),plate=panel(d.x,2.86,d.z+inward*.21,.9,.34,sign,angle)
    const glow=panel(d.x,2.86,d.z+inward*.3,2.2,1.4,redHalo,angle)
    gates[d.id]={print,sign,plate,glow,f,x:d.x,z:d.z+inward*.4}
    // Exits cut in a parapet open onto a fire escape whose posts reach the street.
    if(f===2||f===1&&d.z>0){
     const out=-inward,z=d.z+out*1
     box(d.x,.03,z,2.4,.06,1.5,ink,false,'metallo')
     for(const s of [-1,1]){
      box(d.x+s*1.2,.55,z,.04,1.1,1.5,ink,false,'metallo')
      box(d.x+s*1.2,-base/2,z+out*.72,.07,base+.06,.07,ink,false,'metallo')
      for(let i=1;i<6;i++)box(d.x+s*1.2,i*.2,z,.03,.03,1.5,ink,false,'metallo')
     }
     box(d.x,1.1,z+out*.75,2.44,.05,.05,ink,false,'metallo')
    }
   }
  }
  // The breach into flat 8: ragged brick edges, a broken lintel and rubble.
  for(const o of holes.filter(o=>o.f===f)){
   box(o.x,3,o.z,.24,1.2,2.1,'b9ac9a',false,'vecchio')
   for(let i=0;i<9;i++){
    const s=i%2?1:-1
    box(o.x+(rand()-.5)*.1,.3+rand()*2.2,o.z+s*(.92+rand()*.12),.26,.16+rand()*.3,.22,'8a5a44',false,'vecchio')
    box(o.x+(rand()-.5)*1.6,.06,o.z+(rand()-.5)*1.4,.12+rand()*.2,.09,.1+rand()*.2,'8a6a54')
   }
   for(let i=0;i<5;i++)box(o.x,2.38-rand()*.2,o.z+(rand()-.5)*1.6,.2,.1+rand()*.25,.12+rand()*.1,'9a8a76',false,'vecchio')
  }
  if(f===0)label(-10,2.7,-.125,'PORTINERIA')
  if(f===1)label(-10,2.86,-.125,'INT.  7')
  if(!f)for(let i=0;i<12;i++){
   const x=1.8+i%4*.58,y=.86+Math.floor(i/4)*.36
   box(x,y,-.2,.54,.33,.18,brass,false,'metallo');box(x,y+.08,-.3,.38,.035,.02,ink,false,'metallo')
  }
  // Framed portraits along the landing; the open-air top storey has none.
  if(f<2)for(const x of [-8,-3,3,8]){
   if(!f&&x===3)continue
   box(x,1.85,-.155,.84,1.14,.08,brass,false,'metallo')
   box(x,1.85,-.21,.73,1.03,.04,'2a2622')
   panel(x,1.85,-.238,.68,.97,art)
   for(const k of [-1,1]){
    box(x+k*.398,1.85,-.216,.034,1.1,.07,wood,false,'legno')
    box(x,1.85+k*.538,-.216,.8,.032,.07,wood,false,'legno')
   }
  }
  // What happened here: writing, hands and scratches flush on the plaster, above the rail.
  const spot=[{w:-5.5,h:5.5,s:-1.8},{w:5.5,h:-5.5,s:1.65},{w:-5.5,h:5.5,s:1.65}][f]
  decal(writing[f],spot.w,1.95,-.118,2.3,1.15)
  decal(hands,spot.h,1.75,-.118,1,1)
  decal(scratches,spot.s,1.62,-.118,.7,.8)
  // The assembly faces its own rule.
  if(f===2)decal(writing[3],-8,1.9,.118,3,1.5,Math.PI)
  // On the roof the parapet is too low for the old splash: it lies on the floor instead.
  if(f===2)decal(splat,-1.5,.016,-1,1.1,1.1,0,true)
  else decal(splat,4.4,2.1,-3.76,.9,.9,Math.PI)
  for(let i=0;i<3;i++)decal(pool,-9+i*7.5+rand()*2,.015,-2.6+rand()*1.6,1.2+rand(),1.2+rand(),rand()*6,true)
  if(f===1){
   // Mourning: the mirror is covered; the wall phone still works.
   box(-11.8,1.8,6,.06,1.25,.95,telo,false,'telo')
   box(-11.84,1.55,2.5,.08,.26,.17,'2a2622',false,'metallo')
   box(-11.78,1.57,2.5,.07,.06,.26,'1c1d20',false,'metallo')
  }
  for(const o of props.filter(o=>o.f===f)){
   const {kind,x,z,a,b}=o
   const p=(dx,y,dz,w,h,l,c,k='baked')=>box(x+dx,y,z+dz,w,h,l,c,false,k)
   if(kind==='cloth'){sheets.push(o);continue}
   p(0,.012,0,a+.18,.018,b+.18,'2a2422')
   if(kind==='table'||kind==='desk'){
    for(const k of [-1,1])for(const j of [-1,1])p(k*a*.42,.38,j*b*.41,.09,.76,.09,wood,'legno')
    p(0,.77,0,a,.11,b,wood,'legno')
    if(kind==='table'){
     // Laid for two. One plate has been eaten from.
     p(0,.83,0,a*.9,.01,b*.9,'d8d0bc')
     for(const k of [-1,1]){
      p(k*a*.28,.85,0,.26,.02,.26,'efe7d6');p(k*a*.28,.92,b*.22,.06,.12,.06,'c8d4d8')
      p(k*a*.62,.45,0,.42,.05,.42,wood,'legno');p(k*a*.8,.72,0,.05,.55,.42,wood,'legno')
      for(const j of [-1,1])for(const l of [-1,1])p(k*a*.62+j*.18,.22,l*.18,.04,.44,.04,wood,'legno')
     }
     p(-a*.28,.865,0,.14,.01,.1,'5a2a1a')
    }else{
     p(-.5,.86,0,.56,.05,.38,'573a26');
     for(const side of [-1,1]){p(-.5+side*.13,.894,0,.25,.02,.34,'eee2bb');for(let i=0;i<5;i++)p(-.5+side*.13,.907,-.1+i*.047,.18,.002,.006,'645a4a')}
     p(.6,.95,-.2,.06,.3,.06,brass,'metallo');p(.6,1.1,-.2,.22,.12,.22,'3a3020','metallo')
     p(0,.45,b*.75,.44,.05,.44,wood,'legno');p(0,.72,b*.95,.44,.55,.05,wood,'legno')
    }
   }else if(kind==='tv'){
    p(0,.3,0,a,.6,b,wood,'legno')
    p(0,.88,0,.72,.56,.55,'2a2622','metallo')
    const s=panel(x,.9,z-.279,.56,.42,snow);s.material=snow
    screens.push(s)
   }else if(kind==='cabinet'||kind==='sideboard'){
    const h=kind==='cabinet'?2.1:.9
    p(0,h/2,0,a,h,b,wood,'legno')
    for(const k of [-1,1]){
     const along=a>=b
     p(along?k*a/4:0,h/2,along?b/2:k*b/4,along?a/2-.08:.04,h*.78,along?.04:b/2-.08,'6c4a38','legno')
    }
    if(kind==='sideboard')for(let i=0;i<3;i++)p(-.6+i*.6,h+.12,0,.16,.22,.04,'2a2622','metallo')
   }else if(kind==='cage'){
    // Cellar box of nailed laths: you see through, but never all the way.
    const h=2.1
    for(const j of [-1,1])for(const l of [-1,1])p(j*a/2,h/2,l*b/2,.07,h,.07,wood,'legno')
    for(const y of [.15,1.05,h-.05]){p(0,y,-b/2,a,.06,.03,wood,'legno');p(0,y,b/2,a,.06,.03,wood,'legno');p(-a/2,y,0,.03,.06,b,wood,'legno');p(a/2,y,0,.03,.06,b,wood,'legno')}
    for(let t=-a/2+.15;t<a/2-.05;t+=.2)for(const l of [-1,1])if(rand()>.12)p(t,h/2,l*b/2,.07,h-.1,.015,'5a3a2c','legno')
    for(let t=-b/2+.15;t<b/2-.05;t+=.2)for(const j of [-1,1])if(rand()>.12)p(j*a/2,h/2,t,.015,h-.1,.07,'5a3a2c','legno')
    for(let i=0;i<3;i++)p((rand()-.5)*(a-.6),.2+i*.32,(rand()-.5)*(b-.6),.4+rand()*.2,.3,.35+rand()*.2,'6a5644','legno')
   }else if(kind==='boiler'){
    p(0,1.1,0,a,2.2,b,'5f5e56','metallo')
    for(const y of [.4,1.2,2])p(0,y,0,a+.04,.06,b+.04,'3a3934','metallo')
    for(const k of [-1,1]){p(k*.6,2.9,0,.13,1.4,.13,'4a3a2c','metallo');p(k*.6,3.45,-b,.13,.13,b*2,'4a3a2c','metallo')}
    box(x,.5,z-b/2-.015,.22,.12,.02,'ff3a1a',true)
   }else if(kind==='tank'){
    p(0,.8,0,a,1.6,b,'5e4a3a','metallo');p(0,1.62,0,a*.6,.06,b*.6,'3a2e24','metallo')
   }else if(kind==='shroud'){
    // Someone seated in an armchair under a dust sheet, facing the door (-z), head a little bowed.
    // Rings are not lit by the baked pools, so they use a darker cloth tone to match the boxes.
    const dark='86827a'
    p(0,.22,.05,a,.44,b*.9,telo,'telo')
    for(const k of [-1,1])p(k*(a/2-.08),.56,.08,.16,.24,b*.72,telo,'telo')
    p(0,.64,.4,a*.7,.4,.1,telo,'telo')
    formKey='telo'
    // Torso upright against the back, shoulders wider than the waist, then neck and head.
    form(x,base+.44,z+.14,[[0,.22,.16],[.18,.21,.15],[.36,.2,.14],[.48,.23,.14],[.55,.25,.13],[.6,.18,.11],[.64,.08,.07],[.69,.06,.06]],dark)
    form(x,base+1.12,z+.06,[[0,.06,.06],[.04,.095,.105],[.1,.115,.125],[.17,.11,.12],[.23,.075,.085],[.27,0,0]],dark)
    // Upper arms down the sides, shins under the knees.
    for(const k of [-1,1]){
     form(x+k*.28,base+.62,z+.12,[[0,.055,.06],[.1,.065,.065],[.38,.06,.06],[.42,0,0]],dark)
     form(x+k*.11,base,z-.37,[[0,.09,.1],[.3,.07,.075],[.52,.085,.09],[.6,.07,.075],[.63,0,0]],dark)
    }
    // The sheet itself: hanging off the head and flaring over the shoulders like a cape.
    form(x,base+.66,z+.11,[[0,.31,.25],[.16,.29,.23],[.32,.27,.2],[.42,.21,.16],[.48,.12,.11],[.52,0,0]],dark)
    formKey='baked'
    // Thighs, forearms on the armrests, and the sheet falling from the chest over the knees to the floor.
    for(const k of [-1,1]){p(k*.11,.56,-.12,.18,.14,.54,telo,'telo');p(k*.33,.71,-.06,.11,.09,.42,telo,'telo')}
    face([x-.27,.98,z-.08],[.54,0,0],[0,-.36,-.32],telo,.7,false,'telo')
    face([x-.28,0,z-.5],[.56,0,0],[0,.62,.1],telo,.62,false,'telo')
   }else if(kind==='stove'){
    p(0,.43,0,a,.86,b,'cfc8b6','metallo');p(0,.87,0,a,.02,b,'1c1d20','metallo')
    p(-.3,.98,0,.32,.2,.32,'4a4a44','metallo');p(-.3,1.09,0,.34,.02,.34,'2a2a26','metallo')
   }else if(kind==='bed'){
    // A child's iron bed; the blanket is not flat.
    for(const j of [-1,1])for(const l of [-1,1])p(j*a/2,.4,l*b/2,.04,.8,.04,ink,'metallo')
    for(const l of [-1,1])p(0,.75,l*b/2,a,.04,.04,ink,'metallo')
    p(0,.38,0,a-.06,.16,b-.06,'a59c86');p(0,.5,-b/2+.22,a*.7,.1,.3,'d8d0bc')
    p(0,.49,.12,a-.02,.05,b*.7,'4a5560');p(0,.6,.05,.32,.16,.95,'4a5560')
   }else if(kind==='coats'){
    p(0,1.86,0,.03,.03,b,ink,'metallo')
    for(const l of [-1,1])p(0,.93,l*b/2,.04,1.86,.04,ink,'metallo')
    for(let t=-b/2+.2,i=0;t<b/2-.1;t+=.32,i++){
     const kid=i===3
     p(0,kid?1.42:1.25,t,kid?.3:.46,kid?.75:1.1,.09,kid?'8a2a22':['2a2a2e','3a3226','24282c'][i%3])
    }
   }else if(kind==='chairs'){
    // Rows of chairs facing the wall, as if the meeting never ended.
    const n=Math.floor(a/.7)
    for(let i=0;i<n;i++){
     const cx=-a/2+.35+i*a/n
     p(cx,.45,0,.42,.05,.42,wood,'legno');p(cx,.72,.19,.42,.5,.04,wood,'legno')
     for(const j of [-1,1])for(const l of [-1,1])p(cx+j*.18,.22,l*.18,.04,.44,.04,wood,'legno')
    }
   }else for(const k of [-1,1]){
    p(k*.5,.5,0,.97,1,b,'a8a593','metallo')
    p(k*.5,1.01,0,.8,.03,b-.2,'2a2c2a','metallo')
    p(k*.2,.55,b/2+.04,.05,.18,.06,brass,'metallo')
   }
  }
  for(const m of batch())m.freezeWorldMatrix()
  // Sheets on the lines sway on their wire, harder in the wind of the roof.
  for(const o of sheets.filter(o=>o.f===f&&!o.m)){
   box(o.x,2.26,o.z,o.a,.023,.023,ink,false,'metallo')
   for(let i=0;i<18;i++)box(o.x+(i-8.5)*o.a/18,1.32,o.z+Math.sin(i)*.06,o.a/18+.01,1.84+rand()*.05,.065,i%3?'b9b6a6':'9ea29e',false,'telo')
   o.m=one();o.m.setPivotPoint(new V(o.x,base+2.26,o.z));o.phase=rand()*7;o.wind=f===2?1:.4
  }
 }
 base=0
 // Dead skyline beyond balcony and roof.
 for(const k of [-1,1])for(let i=-6;i<=6;i++){
  const h=9+rand()*16,z=k*22+4
  box(i*5,h/2,z,4.97,h,4,'262c34')
  for(let y=4;y<h-1;y+=2.5)for(const n of [-1,1]){
   const lit=rand()<.06
   box(i*5+n,y,z-k*2.02,.9,1.45,.04,lit?'6f7d58':ink,lit)
  }
 }
 for(const m of batch())m.freezeWorldMatrix()
 local=true;mk='legno'
 box(.95,1.23,0,1.9,2.46,.09,wood)
 for(const x of [.48,1.42])for(const y of [.59,1.83]){
  box(x,y,0,.78,1.02,.112,'6a4a34')
  box(x,y,0,.69,.93,.13,wood)
 }
 box(1.72,1.19,0,.12,.09,.24,brass)
 mk='baked'
 const leaf=one();leaf.isVisible=false
 for(const d of [...doors,...sites]){
  const m=leaf.clone('door');m.isVisible=true
  m.position.set(d.x-(d.side?0:.95),H*d.f,d.z-(d.side?.95:0))
  if(d.id==null)leaves.push({m,d,open:0})
  else Object.assign(gates[d.id],{m,d,open:0})
 }

 // Figures share a spectral shader: torch-lit from the eye, cold rim, dissolve and jitter.
 const spectre=()=>{
  const m=new B.ShaderMaterial('spettro',scene,{
   vertexSource:`precision highp float;
   attribute vec3 position;attribute vec3 normal;attribute vec4 color;
   uniform mat4 world,worldViewProjection;uniform float time,jitter;
   varying vec3 vW,vN;varying vec4 vC;
   float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}
   void main(){
    vec3 p=position;
    p+=normal*jitter*.05*(h(floor(p*9.)+floor(time*16.))-.5);
    vec4 w=world*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(world)*normal);vC=color;
    gl_Position=worldViewProjection*vec4(p,1.);
   }`,
   fragmentSource:`precision highp float;
   varying vec3 vW,vN;varying vec4 vC;
   uniform vec3 eye,rim,fogColor;uniform float time,fade,fogDensity;
   float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}
   float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
     mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
   void main(){
    float d=n3(vW*6.+vec3(0.,time*.5,0.));
    if(d>fade)discard;
    vec3 v=normalize(eye-vW),n=normalize(vN);if(dot(n,v)<0.)n=-n;
    float diff=max(dot(n,v),0.),fr=pow(1.-diff,2.4),dist=length(eye-vW);
    vec3 c=vC.rgb*(.18+.95*diff*diff)/(1.+dist*.09)+rim*fr;
    if(vC.a<.75)c=vC.rgb*2.2;
    c+=rim*smoothstep(fade-.07,fade,d)*2.5;
    float fog=exp(-pow(fogDensity*dist,2.));
    gl_FragColor=vec4(mix(fogColor,c,vC.a<.75?max(fog,.6):fog),1.);
   }`
  },{attributes:['position','normal','color'],uniforms:['world','worldViewProjection','time','jitter','eye','rim','fogColor','fade','fogDensity']})
  m.backFaceCulling=false;m.lit=true
  m.setFloat('fade',1.1);m.setFloat('jitter',0);m.setColor3('rim',new C(.12,.2,.18))
  m.setColor3('fogColor',FOG);m.setFloat('fogDensity',scene.fogDensity)
  return m
 }
 function form(x,y,z,rings,hex,glow=false,seg=20){
  const b=bufs[formKey]??={pos:[],uv:[],col:[],idx:[]},c=color(hex),start=b.pos.length/3
  for(let j=0;j<rings.length;j++){
   const [h,w,d]=rings[j]
   for(let i=0;i<=seg;i++){
    const a=i*2*Math.PI/seg,k=glow?1:.7+.25*Math.sin(a+.8)
    b.pos.push(x+w*Math.cos(a),y+h,z+d*Math.sin(a));b.uv.push(i/seg,h)
    b.col.push(c.r*k,c.g*k,c.b*k,glow?.5:1)
    if(i&&j){const n=start+j*(seg+1)+i;b.idx.push(n,n-1,n-seg-2,n,n-seg-2,n-seg-1)}
   }
  }
 }
 const oval=(x,y,z,w,h,d,c,glow=false,seg=14)=>form(x,y,z,Array.from({length:9},(_,i)=>{
  const a=i*Math.PI/8;return [-h*Math.cos(a),w*Math.sin(a),d*Math.sin(a)]
 }),c,glow,seg)
 const fig=(material,parent,x=0,y=0,z=0)=>{
  const m=build('figure',bufs.baked,material);delete bufs.baked
  m.parent=parent;m.position.set(x,y,z);return m
 }
 const shadowMat=mat(soft('#000000','#00000000'))
 shadowMat.diffuseTexture.hasAlpha=true;shadowMat.useAlphaFromDiffuseTexture=true;shadowMat.emissiveColor=C.Black();shadowMat.alpha=.75
 function blob(root,s){const p=B.MeshBuilder.CreatePlane('blob',{size:s},scene);p.material=shadowMat;p.parent=root;p.rotation.x=Math.PI/2;p.position.y=.012;return p}
 const r9=mulberry(99)
 // Head with sunken sockets, pinpoint glowing pupils and an open jaw.
 function head(skin,hair,{long=false,veil=false,child=false}={}){
  form(0,0,0,[[-.03,.03,.04],[.02,.075,.085],[.09,.098,.11],[.17,.1,.115],[.24,.085,.1],[.3,.05,.06],[.33,0,0]],skin)
  for(const k of [-1,1]){
   oval(.043*k,.15,.092,.032,.026,.026,'030202')
   oval(.043*k,.15,.112,.012,.012,.008,child?'bfe3ff':'f2ffd0',true,8)
  }
  oval(0,.055,.098,.03,.055,.02,'050303')
  oval(0,.11,.112,.012,.03,.016,skin)
  const n=long?40:12
  for(let i=0;i<n;i++){
   const a=(i/n)*Math.PI*2,front=Math.cos(a)>.3
   if(front&&!long&&!veil)continue
   const len=long?(front?.42:.65)+r9()*.25:.18+r9()*.2
   oval(.1*Math.sin(a),.26-len*.5,.1*Math.cos(a)+(front?.03:0),long?.014:.02,len*.55,.012,i%2?hair:'0c0b0c',false,8)
  }
 }
 function limb(len,w,cloth,end,endHex,fingers=0){
  oval(0,-len*.45,0,w,len*.55,w*.95,cloth)
  if(end==='hand'){
   oval(0,-len,.01,w*.7,.05,w*.5,endHex)
   for(let i=0;i<fingers;i++)box(-.022+i*.015,-len-.09,.015,.009,.13,.009,endHex)
  }else oval(0,-len,.04,w*.85,.045,w*2,endHex)
 }
 function person(kind){
  const root=new B.TransformNode('figure',scene),m=spectre(),limbs=[]
  let headNode,upper
  if(kind==='madre'){
   const hem=Array.from({length:7},(_,i)=>[-.02+i*.012,.36+r9()*.08,.36+r9()*.08])
   form(0,0,0,[...hem.slice(0,1),[.3,.31,.3],[.8,.22,.19],[1.12,.16,.12],[1.34,.2,.14],[1.48,.13,.1],[1.54,0,0]],'131216')
   for(let i=0;i<9;i++)oval((r9()-.5)*.5,.12,(r9()-.5)*.4,.06,.12,.06,'0a090b')
   fig(m,root)
   upper=new B.TransformNode('upper',scene);upper.parent=root;upper.position.y=1.5
   head('c9c6bc','080709',{long:true,veil:true});headNode=fig(m,upper,0,.06,0)
   for(const k of [-1,1]){limb(.78,.035,'131216','hand','bdb9ae',4);const a=fig(m,upper,k*.21,-.12,0);limbs.push({m:a,k,arm:true})}
  }else{
   const child=kind==='bimbo',cloth=child?'6f7f84':'2b2925',skin=child?'b9b3a8':'6f7a66',hair=child?'0d0b0c':'1b1816'
   form(0,0,0,[[0,.17,.12],[.22,.16,.11],[.42,.19,.12],[.58,.23,.13],[.66,.13,.1],[.7,0,0]],cloth)
   // Old blood soaked into the front, running down in streaks.
   for(let i=0;i<7;i++){const x=(r9()-.5)*.24,y=.3+r9()*.35;oval(x,y,.118,.02+r9()*.02,.02+r9()*.03,.008,'2a0605');oval(x,y-.1,.12,.008,.09+r9()*.08,.006,'240504')}
   oval(0,.7,.0,.05,.08,.05,skin)
   upper=new B.TransformNode('upper',scene);upper.parent=root;upper.position.y=.92
   fig(m,upper)
   head(skin,hair,{long:child,child});headNode=fig(m,upper,0,.74,0)
   for(const k of [-1,1]){limb(child?.62:.9,.05,cloth,'hand',skin,child?0:4);const a=fig(m,upper,k*.25,.64,0);limbs.push({m:a,k,arm:true})}
   for(const k of [-1,1]){limb(.88,.07,child?cloth:'201e1c','foot',child?skin:'0e0d0c');const l=fig(m,root,k*.1,.92,0);limbs.push({m:l,k:-k,arm:false})}
   root.scaling.setAll(child?.64:1)
  }
  blob(root,kind==='madre'?1.1:.9)
  return {root,upper,head:headNode,limbs,m,twitch:0,glitch:0,phase:0}
 }

 // Two close-ups in an isolated set. The cup and keys have their own animation.
 const ivory='efe3cd'
 box(0,-.08,0,4,.16,2,wood)
 for(let i=0;i<16;i++)box(0,.002,-1+i*.125,4,.003,.003,'392a25')
 box(0,.006,0,.53,.008,2,'bda486')
 const set=one();set.position.x=80
 const mesh=()=>{const b=bufs.baked;delete bufs.baked;return build('set',b,paint)}
 oval(0,.022,0,.205,.018,.205,ivory)
 form(0,.035,0,[[0,0,0],[0,.068,.068],[.02,.077,.077],[.04,.078,.078],[.11,.12,.12],[.19,.132,.132],[.19,.123,.123],[.10,.11,.11]],ivory)
 form(0,.035,0,[[.178,.132,.132],[.184,.133,.133]],brass)
 oval(0,.187,0,.119,.004,.119,'9c7554')
 for(let i=-10;i<=10;i++)oval(.106+.082*Math.cos(i*.19),.137+.055*Math.sin(i*.19),0,.013,.013,.013,ivory)
 const cup=mesh();cup.position.x=80
 oval(0,.13,0,.008,.167,.009,'ddd2bc');oval(0,.27,0,.016,.043,.009,'ddd2bc')
 const spoon=mesh();spoon.position.set(79.975,.135,0)
 for(const k of [-1,1]){
  for(let i=0;i<24;i++)oval(.034*k+.039*Math.cos(i*.262),.028,.039*Math.sin(i*.262),.009,.009,.009,brass)
  box(.034*k,.03,-.115,.015,.015,.16,brass)
  for(const z of [-.15,-.18])box(.048*k,.03,z,.04,.014,.014,brass)
 }
 const keys=mesh();keys.position.x=80
 // A grey hand comes down for the keys: nobody else is in the room.
 oval(0,.09,0,.045,.05,.022,'bdb9ae')
 for(let i=0;i<4;i++)box(-.03+i*.02,.01,0,.011,.09,.011,'bdb9ae')
 box(.05,.06,0,.011,.06,.011,'bdb9ae');oval(0,.2,0,.028,.08,.022,'2a2826')
 const hand=mesh();hand.position.x=80
 let endingAt=0,endingRound=0
 const adult=person('vicino'),kid=person('bimbo'),mother=person('madre')
 // Tenants who stand facing the wall. They turn only when you are not looking.
 const tenants=watchers.map(w=>{
  const t=person('vicino'),walls4=[[w.x+12,-Math.PI/2],[12-w.x,Math.PI/2],[w.z+4,Math.PI],[12-w.z,0]]
  if(w.z>0)walls4.push([Math.abs(w.z),Math.PI])
  t.face=walls4.sort((a,b)=>a[0]-b[0])[0][1]
  t.root.position.set(w.x,H*w.f,w.z);t.root.rotation.y=t.face;t.root.setEnabled(false)
  t.m.setColor3('rim',new C(.06,.1,.09))
  return Object.assign(t,w,{unseen:0,turned:false,gone:false})
 })
 let tenantFloor=-1
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
 const apparitionMeshes=mother.root.getChildMeshes()

 // Dynamic light: a torch, two flickering lamps near the eye, the red exit glow.
 const torch=new B.SpotLight('torcia',V.Zero(),new V(0,0,1),1.15,1.4,scene)
 torch.range=20;torch.intensity=2.4;torch.diffuse=new C(1,.93,.8);torch.specular=new C(.4,.38,.34)
 const lamps=[0,1].map(i=>{const l=new B.PointLight('lampada'+i,V.Zero(),scene);l.range=7.5;l.diffuse=new C(1,.78,.48);l.specular=new C(.3,.25,.2);return l})
 const red=new B.PointLight('uscita',V.Zero(),scene);red.range=7;red.diffuse=new C(1,.12,.06);red.specular=new C(.6,.1,.05);red.intensity=0

 // Dust in the air and a low mist that follows the eye.
 const dot=soft('#ffffffff','#ffffff00');dot.hasAlpha=true
 const dust=new B.ParticleSystem('polvere',260,scene)
 Object.assign(dust,{particleTexture:dot,emitter:V.Zero(),minEmitBox:new V(-6,-1.6,-6),maxEmitBox:new V(6,1.6,6),
  minSize:.012,maxSize:.04,minLifeTime:5,maxLifeTime:9,emitRate:40,blendMode:B.ParticleSystem.BLENDMODE_ADD,
  direction1:new V(-.05,-.03,-.05),direction2:new V(.05,.04,.05),minEmitPower:.1,maxEmitPower:.25,gravity:V.Zero(),
  color1:new B.Color4(1,.9,.75,.5),color2:new B.Color4(.7,.85,.9,.35),colorDead:new B.Color4(0,0,0,0)})
 dust.start()
 const mist=new B.ParticleSystem('nebbia',46,scene)
 Object.assign(mist,{particleTexture:dot,emitter:V.Zero(),minEmitBox:new V(-7,0,-7),maxEmitBox:new V(7,.35,7),
  minSize:1.6,maxSize:3.4,minLifeTime:7,maxLifeTime:12,emitRate:5,blendMode:B.ParticleSystem.BLENDMODE_STANDARD,
  direction1:new V(-.1,0,-.1),direction2:new V(.1,.02,.1),minEmitPower:.05,maxEmitPower:.15,gravity:V.Zero(),
  color1:new B.Color4(.45,.55,.6,.07),color2:new B.Color4(.35,.42,.48,.05),colorDead:new B.Color4(.3,.35,.4,0),
  minAngularSpeed:-.1,maxAngularSpeed:.1})
 mist.start()

 // Footprints that lead the fugitive to the nearest open exit.
 const stepMat=decalMat((g,w,h)=>{
  g.fillStyle='#ff3424';g.beginPath();g.ellipse(w/2,h*.6,w*.17,h*.26,0,0,7);g.fill()
  for(let i=0;i<5;i++){g.beginPath();g.arc(w/2-w*.14+i*w*.07,h*.27-Math.abs(i-1.5)*5,w*.035+(i===0?w*.015:0),0,7);g.fill()}
 },128,128)
 stepMat.emissiveColor=new C(1.4,.3,.2);stepMat.disableLighting=true;stepMat.fogEnabled=false
 const steps=Array.from({length:14},()=>{const s=B.MeshBuilder.CreatePlane('orma',{width:.26,height:.42},scene);s.material=stepMat.clone('orma');s.isVisible=false;return s})


 // Post-processing: grain, vignette, aberration, bloom and a drained grade.
 let pipe=null
 try{
  pipe=new B.DefaultRenderingPipeline('horror',false,scene,[cam])
  pipe.samples=1;pipe.fxaaEnabled=false
  pipe.bloomEnabled=true;pipe.bloomThreshold=.55;pipe.bloomWeight=.26;pipe.bloomKernel=40;pipe.bloomScale=.5
  pipe.grainEnabled=true;pipe.grain.intensity=5;pipe.grain.animated=true
  pipe.chromaticAberrationEnabled=false;pipe.chromaticAberration.aberrationAmount=4;pipe.chromaticAberration.radialIntensity=1.4
  pipe.imageProcessingEnabled=true
  const ip=pipe.imageProcessing
  ip.contrast=1.1;ip.exposure=1.25;ip.vignetteEnabled=true;ip.vignetteWeight=.9;ip.vignetteStretch=.3
  ip.vignetteColor=new B.Color4(0,0,0,0);ip.vignetteCameraFov=cam.fov
  ip.colorCurvesEnabled=true
  const curves=new B.ColorCurves()
  curves.globalSaturation=-18;curves.shadowsHue=195;curves.shadowsDensity=45;curves.shadowsSaturation=45;curves.highlightsHue=30;curves.highlightsDensity=20;curves.highlightsSaturation=15
  ip.colorCurves=curves
 }catch(e){pipe=null}

 let last=0,quality=1,avg=17,check=0,low=false,tier=0
 // Tiers drop, in order: aberration and bloom, mist, normal maps, then frame rate.
 function setTier(t){
  if(t===tier)return
  tier=t
  if(pipe)pipe.bloomEnabled=t<1
  if(t>=2)mist.stop();else mist.start()
  for(const [m,n] of bumps)m.bumpTexture=t>=3?null:n
  red.range=t>=3?5:7
 }
 function resize(){
  const ratio=Math.min(devicePixelRatio,1.6,1550/canvas.clientWidth)*quality
  engine.setHardwareScalingLevel(1/ratio);engine.resize()
 }
 addEventListener('resize',resize);resize()
 let appearAt=0,appearNext=14000,appear=null,flick=1,flickUntil=0
 const forward=new V(0,0,1),dirTmp=new V()
 function clear(p,f){
  if(Math.abs(p.x)>11.4||p.z<-3.4||p.z>11.3)return false
  return ![...walls,...props].some(o=>o.f===f&&Math.abs(o.x-p.x)<o.a/2+.45&&Math.abs(o.z-p.z)<o.b/2+.45)
 }
 function animate(fig,dt,now,speed,{creep=false}={}){
  fig.phase+=dt*speed*(creep?10:12)
  for(const {m,k,arm} of fig.limbs){
   const swing=Math.sin(fig.phase)+(creep?.35*Math.sin(fig.phase*2.7):0)
   m.rotation.x=k*swing*(arm?.42:.56)*speed+(arm&&creep?.12:0)
  }
  if(now>fig.twitch){fig.twitch=now+400+Math.random()*2600;fig.tilt=(Math.random()-.5)*(creep?1.1:.5);fig.nod=(Math.random()-.3)*.4}
  if(fig.head){fig.head.rotation.z+=((fig.tilt||0)-fig.head.rotation.z)*Math.min(1,dt*(creep?30:6));fig.head.rotation.x+=((fig.nod||0)-fig.head.rotation.x)*Math.min(1,dt*20)}
 }
 return (now,p,q,yaw,pitch,r,playing,scareAge,fx={})=>{
  if(low&&now-last<31)return {}
  const ms=now-last,dt=Math.min(.08,ms/1000);last=now
  if(ms<200)avg+=.04*(ms-avg)
  if(now>check){
   check=now+4000
   if(avg>24&&!low){
    if(tier<3)setTier(tier+1)
    else if(quality>.72){quality-=.15;resize()}else low=true
   }else if(!low&&avg<18&&quality<.96){quality+=.05;resize()}
   else if(!low&&avg<16&&tier>0)setTier(tier-1)
   else if(low&&avg<35&&now%30000<4200)low=false
  }
  const out={}
  if(!playing){
   p={x:-9,z:-1.94,f:1,runner:true}
   q={x:-2.8,z:-2.12,f:1,yaw:-1.57}
   if(r?.compare){p.runner=r.compare==='adult';q.x=-4.9}
   yaw=1.28+.022*Math.sin(now/3600);pitch=.04
  }
  const danger=fx.danger||0,shake=fx.shake||0
  cam.position.set(p.x,(p.y??height(p))+1.57,p.z);cam.rotation.set(pitch,yaw,0)
  if(shake){
   const s=shake*shake*.06
   cam.position.x+=(Math.random()-.5)*s;cam.position.y+=(Math.random()-.5)*s
   cam.rotation.z=(Math.random()-.5)*s*1.5
  }else cam.rotation.z=.008*Math.sin(now/1700)*(playing?1:0)

  // Latest slam per door, gathered once per frame.
  const strikes=new Map()
  for(const e of r?.events||[])if(e.kind==='slam')strikes.set(e.i,e)
  leaves.forEach((o,i)=>{
   const {m,d}=o
   const near=a=>a&&a.f===d.f&&Math.hypot(a.x-d.x,a.z-d.z)<1.85
   const strike=strikes.get(i)
   const age=strike?r.t-strike.t:2
   o.open+=((near(p)||near(q)||age<.5?1:0)-o.open)*Math.min(1,dt*12)
   const recoil=age<.65?.26*Math.sin(age*23)*Math.exp(-age*5):0
   m.rotation.y=(d.side?-1.571:0)-o.open*(1.61+recoil)
  })
  // Exits: doors swing open on the night, the sign burns red.
  let nearExit=null
  gates.forEach((g,i)=>{
   const on=!!r?.exits?.some(e=>e.id===i)
   g.open+=((on?1:0)-g.open)*Math.min(1,dt*2.5)
   g.m.rotation.y=-g.open*1.75
   g.print.isVisible=g.open>.02
   g.glow.isVisible=on
   const buzz=on?(Math.sin(now*.05+i)>.96?.35:1):0
   g.plate.material.emissiveColor.set(.15+1.35*buzz,.06+.25*buzz,.06+.2*buzz)
   g.glow.visibility=.55+.35*buzz
   if(on&&g.f===p.f){const d=Math.hypot(g.x-p.x,g.z-p.z);if(!nearExit||d<nearExit.d)nearExit={g,d}}
  })
  red.intensity=nearExit?1.6*(.85+.15*Math.sin(now*.02)):0
  if(nearExit)red.position.set(nearExit.g.x,height(p)+2.6,nearExit.g.z)
  // Floor trail toward the exit, pulsing away from the player.
  const trail=fx.trail
  steps.forEach((s,i)=>{
   const n=trail?.[i+1]
   s.isVisible=!!n
   if(!n)return
   const prev=trail[i],dir=Math.atan2(n.x-prev.x,n.z-prev.z),side=i%2?.13:-.13
   s.position.set(n.x+Math.cos(dir)*side,height(n)+(n.ramp?.1:.025),n.z-Math.sin(dir)*side)
   s.rotation.set(Math.PI/2,dir,0)
   s.material.alpha=Math.max(.12,(.35+.65*Math.max(0,Math.sin(now*.005-i*.7)))*(1-i/16))
  })
  adult.root.setEnabled(!!q&&p.runner);kid.root.setEnabled(!!q&&!p.runner)
  if(q){
   const fig=p.runner?adult:kid
   const speed=Math.hypot(q.dx||0,q.dz||0)
   // On the stairs the feet rest on the treads, not 7 cm inside them.
   fig.root.position.set(q.x,(q.y??height(q))+(q.ramp?.075:0),q.z);fig.root.rotation.y=q.yaw
   animate(fig,dt,now,playing?speed:0,{creep:p.runner})
   if(fig.upper)fig.upper.rotation.x=p.runner?.32+.05*Math.sin(now/600):.06
   // The dead neighbour stutters in place now and then.
   if(p.runner&&playing&&!reducedMotion.matches){
    if(now>fig.glitch&&Math.random()<dt*.5)fig.glitch=now+90
    if(fig.glitch>now){fig.root.position.x+=(Math.random()-.5)*.25;fig.root.position.z+=(Math.random()-.5)*.25}
    fig.m.setFloat('jitter',fig.glitch>now?1:.15+danger*.4)
   }else fig.m.setFloat('jitter',0)
   fig.m.setFloat('fade',1.1)
  }
  for(const f of [adult,kid,mother]){f.m.setFloat('time',now/1000);f.m.setVector3('eye',cam.position)}
  // The mother: a jump scare in the face, or a figure at the end of the corridor.
  const closeUp=scareAge!=null
  if((mother.root.parent===cam)!==closeUp){
   mother.root.parent=closeUp?cam:null
   for(const m of apparitionMeshes)m.renderingGroupId=closeUp?1:0
  }
  if(closeUp){
   appear=null
   const distance=reducedMotion.matches?.88:1.04-.45*Math.min(1,scareAge/.22)
   mother.root.position.set(.09,-1.62,distance);mother.root.rotation.set(0,Math.PI,0)
   mother.m.setFloat('jitter',reducedMotion.matches?0:.9);mother.m.setFloat('fade',1.1)
   mother.m.setColor3('rim',new C(.5,.52,.5))
   mother.root.setEnabled(true)
  }else{
   mother.m.setColor3('rim',new C(.16,.22,.22))
   if(playing&&p.runner&&r.t>0&&!appear&&now-appearAt>appearNext){
    cam.getDirectionToRef(forward,dirTmp)
    for(const dist of [8,6.5,5]){
     const spot={x:p.x+dirTmp.x*dist,z:p.z+dirTmp.z*dist}
     if(!p.ramp&&clear(spot,p.f)){appear={...spot,f:p.f,at:now};out.apparition=true;break}
    }
    appearAt=now;appearNext=22000+Math.random()*20000
   }
   if(appear&&(!playing||!p.runner||appear.f!==p.f))appear=null
   if(appear){
    const age=(now-appear.at)/1000
    if(age>3.2)appear=null
    else{
     const fade=age<.5?age/.5:age>2.4?1-(age-2.4)/.8:1
     mother.root.position.set(appear.x,H*appear.f+.06+.04*Math.sin(now/300),appear.z)
     mother.root.rotation.set(0,Math.atan2(p.x-appear.x,p.z-appear.z),0)
     mother.m.setFloat('fade',fade*1.1);mother.m.setFloat('jitter',age>2.4?1.5:.3)
     animate(mother,dt,now,0)
    }
   }
   mother.root.setEnabled(!!appear)
  }
  const ending=r?.stage==='end'&&r.result!=='cancel'&&!r.compare
  if(ending){
   if(endingRound!==r.round){endingRound=r.round;endingAt=now}
   const won=r.result==='out',s=(now-endingAt)/1000
   set.setEnabled(true);cup.setEnabled(won);spoon.setEnabled(won);keys.setEnabled(!won)
   const wide=canvas.clientWidth>canvas.clientHeight
   cam.position.set(80,won?.375:.34,won?-.64:-.51)
   cam.rotation.set(won?.34:.58,wide?-.53:0,0)
   cam.fov=won?.95:.82
   spoon.rotation.z=.18+(s<1.29?.59*(.5+.5*Math.cos(s*14.61)):.59)
   keys.position.y=Math.min(.8,Math.max(0,(s-3)*.45))
   keys.rotation.x=Math.min(.85,keys.position.y*4)
   // The hand comes down at 2.2 s, closes on the keys at 3 s and lifts them away.
   hand.setEnabled(!won&&s>2.2)
   hand.position.y=s<3?Math.max(.035,.8-(s-2.2)*.96):keys.position.y+.035
  }else{endingRound=0;cam.fov=1.18;hand.setEnabled(false)}
  // Tenants facing the wall: only the fugitive sees them, one storey at a time.
  const tf=playing&&p.runner?p.f:-1
  if(tf!==tenantFloor){
   tenantFloor=tf
   for(const t of tenants){t.gone=false;t.turned=false;t.unseen=0;t.root.rotation.y=t.face}
  }
  cam.getDirectionToRef(forward,dirTmp)
  for(const t of tenants){
   const show=t.f===tf&&!t.gone&&!ending
   t.root.setEnabled(show)
   if(!show)continue
   const dx=t.x-cam.position.x,dz=t.z-cam.position.z,d=Math.hypot(dx,dz)||1
   const seen=(dx*dirTmp.x+dz*dirTmp.z)/d>Math.cos(.8)
   if(seen)t.unseen=0
   else{
    t.unseen+=dt
    // Out of sight they turn to face you; later, some are simply no longer there.
    if(t.unseen>1.2&&!t.turned){t.turned=true;t.root.rotation.y=Math.atan2(-dx,-dz)}
    if(t.unseen>7&&Math.random()<dt*.15)t.gone=true
   }
   t.m.setFloat('time',now/1000);t.m.setVector3('eye',cam.position)
   t.m.setFloat('fade',Math.max(0,Math.min(1.1,(d-1.1)*.9)))
   t.m.setFloat('jitter',reducedMotion.matches?0:.08)
   animate(t,dt,now,0)
  }
  // Sheets on the lines breathe in the draught; the porter's television hisses.
  for(const o of sheets)if(o.m)o.m.rotation.x=o.wind*(.05*Math.sin(now*.0011+o.phase)+.02*Math.sin(now*.0037+o.phase*2))
  for(const s of screens){
   const t=s.material.diffuseTexture;t.uOffset=Math.random();t.vOffset=Math.random()
   s.visibility=Math.random()<.04?.35:.9
  }
  // Lamps: live bulbs flicker; the hinted zone pulses red for the neighbour.
  const hint=r?.events?.find(e=>e.kind==='hint')
  if(now>flickUntil){flick=Math.random()<.18+danger*.5?.15+Math.random()*.5:1;flickUntil=now+(flick<1?40+Math.random()*120:300+Math.random()*1800)}
  const eyeF=Math.round((cam.position.y-1.57)/H)
  // The two closest live bulbs on this storey, without sorting every frame.
  const nearest=[]
  let d0=Infinity,d1=Infinity
  for(const b of bulbs){
   if(b.f!==eyeF)continue
   const d=(b.x-cam.position.x)**2+(b.z-cam.position.z)**2
   if(d<d0){d1=d0;nearest[1]=nearest[0];d0=d;nearest[0]=b}else if(d<d1){d1=d;nearest[1]=b}
  }
  for(const b of bulbs){
   const pulse=hint&&hint.f===b.f&&hint.place===b.place
   const wob=.82+.12*Math.sin(now*.003+b.phase)+(Math.sin(now*.031+b.phase*3)>.985?-.5:0)
   b.bloom.visibility=pulse?.55+.45*Math.sin(now*.012):b===nearest[0]?wob*flick:wob
   b.bloom.material=pulse?redHalo:halo
  }
  lamps.forEach((l,i)=>{
   const b=nearest[i]
   if(!b||ending){l.intensity=0;return}
   const pulse=hint&&hint.f===b.f&&hint.place===b.place
   l.position.set(b.x,b.f*H+2.55,b.z)
   l.diffuse.set(pulse?1:1,pulse?.15:.78,pulse?.1:.48)
   l.intensity=(pulse?1.4:1.1)*(i?1:flick)*(.9+.1*Math.sin(now*.004+b.phase))
  })
  // Torch: follows the eye, sputters when the neighbour is close.
  torch.position.copyFrom(cam.position);torch.position.y-=.12
  cam.getDirectionToRef(forward,torch.direction)
  const sputter=danger>.35&&Math.random()<danger*.25?.2:1
  torch.intensity=ending?0:(p.runner?2.4:1.8)*sputter*(.96+.04*Math.sin(now*.013))
  torch.diffuse.set(p.runner?1:.75,p.runner?.93:1,p.runner?.8:.85)
  dust.emitter.copyFrom(cam.position)
  mist.emitter.set(cam.position.x,cam.position.y-1.57,cam.position.z)
  if(pipe){
   pipe.grain.intensity=5+danger*6+shake*8
   // Aberration only while threatened: at rest it darkens the screen edges.
   pipe.chromaticAberrationEnabled=tier<1&&(danger>.08||shake>0)
   pipe.chromaticAberration.aberrationAmount=danger*16+shake*40
   pipe.imageProcessing.vignetteWeight=.9+danger*1.1*(.7+.3*Math.sin(now*.012))
   pipe.imageProcessing.exposure=1.4-danger*.08
  }
  glaze.setVector3('eye',cam.position)
  scene.render()
  return out
 }
}
