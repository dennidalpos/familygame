// Touch and keyboard controls shared by the stories: left thumb moves, right side looks around.
export function comandi({pad=document.getElementById('pad'),knob=document.getElementById('knob'),look=document.getElementById('look')}={}){
 const c={yaw:0,pitch:0,joy:[0,0],keys:new Set(),pitchLimit:1}
 let finger,eye,X,Y
 c.center=()=>{c.joy=[0,0];finger=null;knob.style.transform=''}
 c.stop=()=>{c.center();eye=null;c.keys.clear()}
 pad.onpointerdown=e=>{finger=e.pointerId;pad.setPointerCapture(finger);pad.onpointermove(e)}
 pad.onpointermove=e=>{
  if(e.pointerId!==finger)return
  const b=pad.getBoundingClientRect(),s=b.width/2,x=(e.clientX-b.left)/s-1,z=1-(e.clientY-b.top)/s
  const d=Math.max(1,Math.hypot(x,z));c.joy=[x/d,z/d]
  knob.style.transform='translate('+c.joy[0]*s+'px,'+-c.joy[1]*s+'px)'
 }
 pad.onlostpointercapture=c.center
 look.onpointerdown=e=>{eye=e.pointerId;look.setPointerCapture(eye);X=e.clientX;Y=e.clientY}
 look.onpointermove=e=>{
  if(e.pointerId!==eye)return
  c.yaw+=(e.clientX-X)*.007;c.pitch=Math.max(-c.pitchLimit,Math.min(c.pitchLimit,c.pitch+(e.clientY-Y)*.005))
  X=e.clientX;Y=e.clientY
 }
 look.onlostpointercapture=()=>eye=null
 addEventListener('keydown',e=>c.keys.add(e.code))
 addEventListener('keyup',e=>c.keys.delete(e.code))
 addEventListener('blur',c.stop)
 // World-space movement: the stick (or WASD, Shift to run) turned by the view.
 c.direction=()=>{
  let [x,z]=c.joy
  const k=c.keys
  const shift=k.has('ShiftLeft')||k.has('ShiftRight')
  if(k.has('KeyW')||k.has('KeyA')||k.has('KeyS')||k.has('KeyD')||shift){
   x=+k.has('KeyD')-k.has('KeyA');z=+k.has('KeyW')-k.has('KeyS')
   const s=(shift?1:.56)/Math.max(1,Math.hypot(x,z));x*=s;z*=s
  }
  return {dx:x*Math.cos(c.yaw)+z*Math.sin(c.yaw),dz:z*Math.cos(c.yaw)-x*Math.sin(c.yaw)}
 }
 c.running=()=>Math.hypot(...Object.values(c.direction()))>.59
 return c
}
