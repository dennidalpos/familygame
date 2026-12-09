// Babylon toolkit for the stories: fog, first-person eye, textured boxes batched per material,
// painted signs, simple figures, torch and lamps, horror post-processing with performance tiers.
// fog: hex or Color3. post: bloom, grain and grade overrides. torch:false when the story lights the eye itself.
export function scena(canvas,{fog='071012',density=.07,fov=1.15,near=.05,far=80,seed=101,curves={},post={},torch:withTorch=true}={}){
 const B=BABYLON,V=B.Vector3,C=B.Color3
 const engine=new B.Engine(canvas,true,{stencil:false})
 if(engine.webGLVersion<2)throw Error('WebGL 2')
 const scene=new B.Scene(engine)
 const color=hex=>C.FromHexString('#'+hex)
 const FOG=typeof fog==='string'?color(fog):fog
 scene.clearColor=new B.Color4(FOG.r,FOG.g,FOG.b,1)
 scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogDensity=density;scene.fogColor=FOG
 scene.ambientColor=C.Black()
 const cam=new B.FreeCamera('occhi',V.Zero(),scene)
 cam.minZ=near;cam.maxZ=far;cam.fov=fov
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function texture(w,h,draw,alpha=false){
  const t=new B.DynamicTexture('dipinto',{width:w,height:h},scene,true)
  t.hasAlpha=alpha
  draw(t.getContext(),w,h);t.update();return t
 }
 // Textured, lit material; the emissive part stands in for baked ambient light.
 const bumps=[]
 function lit(file,{glow=.5,spec=.06,bump=true,tint}={}){
  const m=new B.StandardMaterial(file,scene)
  const t=typeof file==='string'?new B.Texture('tex/'+file+'.jpg',scene):file
  t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;m.diffuseTexture=t
  if(bump&&typeof file==='string'){const n=new B.Texture('tex/'+file+'-n.jpg',scene);n.level=.8;m.bumpTexture=n;bumps.push([m,n])}
  m.emissiveColor=new C(glow,glow,glow);if(tint)m.diffuseColor=color(tint)
  m.specularColor=new C(spec,spec,spec);m.specularPower=24
  m.backFaceCulling=false;m.twoSidedLighting=true;m.maxSimultaneousLights=6
  return m
 }
 // Untextured colour (vertex colours carry the hue).
 function plain(glow=.45,spec=.04){
  const m=new B.StandardMaterial('tinta',scene)
  m.emissiveColor=new C(glow,glow,glow);m.specularColor=new C(spec,spec,spec);m.backFaceCulling=false;m.maxSimultaneousLights=6
  return m
 }
 const materials={}
 // Geometry is batched per material key; UVs are in world metres divided by the tile size.
 const bufs={}
 function face(k,O,U,W,hex,tile,shade=1){
  const b=bufs[k]??={pos:[],uv:[],col:[],idx:[],tile}
  const a=Math.hypot(...U),l=Math.hypot(...W),start=b.pos.length/3,c=color(hex)
  const corners=[[0,0],[1,0],[1,1],[0,1]]
  for(const [i,j] of corners){
   b.pos.push(O[0]+U[0]*i+W[0]*j,O[1]+U[1]*i+W[1]*j,O[2]+U[2]*i+W[2]*j)
   b.uv.push(a*i/b.tile,l*j/b.tile)
   const s=shade*(j?1:.82)
   b.col.push(c.r*s,c.g*s,c.b*s,1)
  }
  b.idx.push(start,start+1,start+2,start,start+2,start+3)
 }
 // Axis-aligned box centred on (x,z), from y up by h; a along x, b along z.
 function box(x,y,z,a,h,b,k,hex='ffffff',{tile=2,top=true,bottom=false,shade=1,angle=0}={}){
  const ca=Math.cos(angle),sa=Math.sin(angle)
  const P=(u,v,w)=>[x+u*ca+w*sa,y+v,z-u*sa+w*ca]
  const D=(u,v,w)=>[u*ca+w*sa,v,-u*sa+w*ca]
  const hx=a/2,hz=b/2
  face(k,P(-hx,0,-hz),D(a,0,0),D(0,h,0),hex,tile,shade)
  face(k,P(hx,0,hz),D(-a,0,0),D(0,h,0),hex,tile,shade)
  face(k,P(hx,0,-hz),D(0,0,b),D(0,h,0),hex,tile,shade)
  face(k,P(-hx,0,hz),D(0,0,-b),D(0,h,0),hex,tile,shade)
  if(top)face(k,P(-hx,h,-hz),D(a,0,0),D(0,0,b),hex,tile,shade*1.1)
  if(bottom)face(k,P(-hx,0,hz),D(a,0,0),D(0,0,-b),hex,tile,shade*.7)
 }
 function floor(x0,x1,z0,z1,y,k,hex='ffffff',tile=2){face(k,[x0,y,z0],[x1-x0,0,0],[0,0,z1-z0],hex,tile)}
 function ceiling(x0,x1,z0,z1,y,k,hex='ffffff',tile=2){face(k,[x0,y,z1],[x1-x0,0,0],[0,0,z0-z1],hex,tile,.8)}
 // Slanted quad for ramps: from foot (x0..x1 at z=zA, height yA) to head (z=zB, yB).
 function ramp(x0,x1,zA,yA,zB,yB,k,hex='ffffff',tile=1){face(k,[x0,yA,zA],[x1-x0,0,0],[0,yB-yA,zB-zA],hex,tile)}
 const meshes=[]
 function bake(){
  for(const [k,b] of Object.entries(bufs)){
   const m=new B.Mesh('lotto-'+k,scene),d=new B.VertexData(),normals=[]
   d.positions=b.pos;d.indices=b.idx;d.uvs=b.uv;d.colors=b.col
   B.VertexData.ComputeNormals(b.pos,b.idx,normals);d.normals=normals
   d.applyToMesh(m);m.material=materials[k];m.freezeWorldMatrix();m.isPickable=false
   meshes.push(m);delete bufs[k]
  }
 }
 // A painted sign or picture on a vertical plane facing angle (0 = facing -z).
 function sign(draw,x,y,z,w,h,{angle=0,res=256,glow=1,alpha=false}={}){
  const t=texture(res,Math.round(res*h/w),draw,alpha)
  const m=new B.StandardMaterial('cartello',scene);m.diffuseTexture=t;m.emissiveColor=new C(glow,glow,glow);m.disableLighting=glow>=1
  if(alpha){m.useAlphaFromDiffuseTexture=true;t.hasAlpha=true}
  m.backFaceCulling=true
  const p=B.MeshBuilder.CreatePlane('cartello',{width:w,height:h},scene)
  p.material=m;p.position.set(x,y,z);p.rotation.y=angle;p.isPickable=false
  return p
 }
 // Figures: a merged, vertex-coloured mannequin; limbs stay separate on animated ones.
 const figMat=plain(.32,.05)
 const eyeMat=new B.StandardMaterial('occhi',scene);eyeMat.emissiveColor=new C(.9,1,.8);eyeMat.disableLighting=true
 function tint(mesh,hex){
  const c=color(hex),n=mesh.getTotalVertices(),cols=[]
  const pos=mesh.getVerticesData(B.VertexBuffer.PositionKind)
  for(let i=0;i<n;i++){const s=.75+.25*Math.min(1,Math.max(0,(pos[i*3+1]+.5)));cols.push(c.r*s,c.g*s,c.b*s,1)}
  mesh.setVerticesData(B.VertexBuffer.ColorKind,cols)
  return mesh
 }
 // look: {cloth,skin,hair,dress(bool),veil(bool),child(bool),hat(hex)}
 function figura(look={},{animated=false,name='figura'}={}){
  const {cloth='2a2826',skin='b9b1a4',hair='16120f',dress=false,veil=false,child=false,trousers=cloth,hat}=look
  const root=new B.TransformNode(name,scene),parts=[],limbs=[]
  const add=(m,hex,x,y,z)=>{tint(m,hex);m.position.set(x,y,z);m.material=figMat;m.isPickable=false;parts.push(m);return m}
  const M=B.MeshBuilder
  if(dress)add(M.CreateCylinder('abito',{height:1.05,diameterTop:.34,diameterBottom:.86,tessellation:14},scene),cloth,0,.52,0)
  else for(const k of [-1,1]){const l=add(M.CreateCapsule('gamba',{height:.9,radius:.075,tessellation:8},scene),trousers,k*.1,.45,0);limbs.push({m:l,k:-k,arm:false})}
  const torso=add(M.CreateCapsule('busto',{height:.65,radius:.19,tessellation:12},scene),cloth,0,1.22,0)
  torso.scaling.set(1.13,1,.75)
  add(M.CreateCylinder('collo',{height:.12,diameter:.12,tessellation:10},scene),skin,0,1.55,0)
  add(M.CreateSphere('testa',{diameterX:.235,diameterY:.29,diameterZ:.225,segments:12},scene),skin,0,1.71,0)
  add(M.CreateSphere('capelli',{diameterX:.25,diameterY:.24,diameterZ:.24,segments:12,slice:.62},scene),hair,0,1.74,-.012)
  add(M.CreateSphere('naso',{diameterX:.037,diameterY:.061,diameterZ:.045,segments:6},scene),skin,0,1.7,.109)
  for(const side of [-1,1]){
   const lapel=add(M.CreateBox('colletto',{width:.053,height:.16,depth:.016},scene),dress?'c3aea3':'d8cbb7',side*.045,1.445,.1)
   lapel.rotation.z=-side*.43
  }
  if(veil)add(M.CreateCylinder('velo',{height:1.2,diameterTop:.2,diameterBottom:.62,tessellation:12},scene),'e9e4da',0,1.2,-.08)
  if(hat)add(M.CreateCylinder('cappello',{height:.12,diameter:.36,tessellation:12},scene),hat,0,1.83,0)
  for(const k of [-1,1]){
   const a=add(M.CreateCapsule('braccio',{height:.64,radius:.063,tessellation:8},scene),cloth,k*.205,1.21,.005)
   a.rotation.z=k*.095
   const hand=add(M.CreateSphere('mano',{diameterX:.077,diameterY:.125,diameterZ:.084,segments:8},scene),skin,k*.236,.87,.018)
   if(animated)hand.setParent(a)
   limbs.push({m:a,k,arm:true})
  }
  const eyes=[-1,1].map(k=>{const e=M.CreateSphere('occhio',{diameter:.024,segments:4},scene);e.material=eyeMat;e.position.set(k*.045,1.71,.115);e.parent=root;e.isPickable=false;return e})
  let body
  if(animated){
   for(const p of parts)if(!p.parent)p.parent=root
   // Pivot limbs at shoulder / hip.
   for(const l of limbs){l.m.setPivotPoint(new V(0,.33,0));l.m.position.y+=0}
  }else{
   body=B.Mesh.MergeMeshes(parts,true,true);body.material=figMat;body.parent=root;body.isPickable=false
  }
  root.scaling.setAll(child?.66:1)
  return {root,body,limbs,eyes,phase:0}
 }
 // Static copies of a merged figure, cheap to draw.
 function copia(fig,name='copia'){
  const root=new B.TransformNode(name,scene)
  const i=fig.body.createInstance(name);i.parent=root
  for(const e of fig.eyes){const j=e.createInstance('occhio');j.parent=root;j.position.copyFrom(e.position)}
  return {root}
 }
 function walk(fig,dt,speed){
  fig.phase+=dt*speed*11
  for(const {m,k,arm} of fig.limbs)m.rotation.x=k*Math.sin(fig.phase)*(arm?.4:.55)*Math.min(1,speed)
 }
 // Lights.
 let torch=null
 if(withTorch){
  torch=new B.SpotLight('torcia',V.Zero(),new V(0,0,1),1.65,7,scene)
  torch.innerAngle=.35
  torch.range=18;torch.intensity=2.2;torch.diffuse=new C(1,.93,.8);torch.specular=new C(.3,.28,.25)
 }
 const lamp=(x,y,z,hex='ffc88a',range=8,intensity=1)=>{const l=new B.PointLight('lampada',new V(x,y,z),scene);l.diffuse=color(hex);l.specular=color(hex).scale(.2);l.range=range;l.intensity=intensity;return l}
 // Post-processing.
 let pipe=null
 try{
  pipe=new B.DefaultRenderingPipeline('horror',false,scene,[cam])
  pipe.samples=1;pipe.fxaaEnabled=false
  const {bloomThreshold=.6,bloomWeight=.24,bloomKernel=32,grain=4,contrast=1.08,exposure=1.28,vignetteWeight=.85}=post
  pipe.bloomEnabled=true;Object.assign(pipe,{bloomThreshold,bloomWeight,bloomKernel});pipe.bloomScale=.5
  pipe.grainEnabled=true;pipe.grain.intensity=grain;pipe.grain.animated=true
  pipe.imageProcessingEnabled=true
  const ip=pipe.imageProcessing
  ip.contrast=contrast;ip.exposure=exposure;ip.vignetteEnabled=true;ip.vignetteWeight=vignetteWeight;ip.vignetteStretch=.3
  ip.vignetteColor=new B.Color4(0,0,0,0);ip.vignetteCameraFov=cam.fov
  ip.colorCurvesEnabled=true
  const cc=new B.ColorCurves()
  Object.assign(cc,{globalSaturation:-30,shadowsHue:200,shadowsDensity:40,shadowsSaturation:40,highlightsHue:35,highlightsDensity:15,highlightsSaturation:12},curves)
  ip.colorCurves=cc
 }catch{pipe=null}
 let quality=1,avg=17,check=0,tier=0,last=0
 function resize(){
  const ratio=Math.min(devicePixelRatio,1.6,1550/Math.max(1,canvas.clientWidth))*quality
  engine.setHardwareScalingLevel(1/ratio);engine.resize()
 }
 addEventListener('resize',resize);resize()
 // For stories with their own pacing: render scale from .7 to 1.
 function setQuality(q){quality=q;resize()}
 // Called once per frame before rendering: adapts quality to the device.
 function pace(now){
  const ms=now-last,dt=Math.min(.08,ms/1000);last=now
  if(ms<200)avg+=.04*(ms-avg)
  if(now>check){
   check=now+4000
   if(avg>24){
    if(tier<2){tier++;if(pipe)pipe.bloomEnabled=tier<1;for(const [m,n] of bumps)m.bumpTexture=tier>=2?null:n}
    else if(quality>.7){quality-=.15;resize()}
   }else if(avg<17&&quality<.96){quality+=.05;resize()}
  }
  return dt
 }
 // Places the eye: position, yaw, pitch; the torch follows the gaze.
 const fwd=new V()
 function eye(x,y,z,yaw,pitch,{torchOn=true,shake=0}={}){
  cam.position.set(x+(Math.random()-.5)*shake*.05,y+(Math.random()-.5)*shake*.05,z)
  cam.rotation.set(pitch,yaw,0)
  fwd.set(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
  if(!torch)return
  torch.position.set(x+Math.cos(yaw)*.18,y-.15,z-Math.sin(yaw)*.18)
  torch.direction.copyFrom(fwd);torch.setEnabled(torchOn)
 }
 return {B,V,C,engine,scene,cam,color,rand,texture,lit,plain,materials,box,floor,ceiling,ramp,bake,sign,figura,copia,walk,torch,lamp,pipe,pace,setQuality,eye,render:()=>scene.render()}
}
