// HUD helpers shared by the stories.
export const $=id=>document.getElementById(id)
export const write=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s}
export const show=(id,on)=>$(id).hidden=!on
export const land=()=>innerWidth>innerHeight
export const time=t=>{const n=Math.ceil(t);return [Math.floor(n/60),n%60].map(i=>String(i).padStart(2,'0')).join(':')}
export function fx(kind){
 const el=$('fx');el.classList.remove(kind);void el.offsetWidth;el.classList.add(kind)
}
// A sound cue on the screen edge, in the direction it came from (radians, relative to the view).
export function cue(a){
 const el=document.createElement('i')
 el.style.cssText='left:'+(50+45*Math.sin(a))+'%;top:'+(50-35*Math.cos(a))+'%;transform:translate(-50%,-50%) rotate('+a+'rad)'
 $('cue').append(el);setTimeout(()=>el.remove(),900)
}
// Banners: each new message stays in full for a few seconds, then folds away.
// Digits are ignored so a countdown does not count as a new message.
export function banners(){
 let folds={}
 const b={
  reset(){folds={}},
  open(id,text,now,ms){
   const key=text.replace(/\d+/g,'#'),f=folds[id]??={}
   if(f.key!==key){f.key=key;f.at=now;f.closed=false}
   return !!text&&!f.closed&&now-f.at<ms
  },
  toggle(id,ms){
   const f=folds[id]??={},now=performance.now()
   if(f.closed||now-f.at>=ms){f.at=now;f.closed=false}else f.closed=true
  },
  close(id){(folds[id]??={}).closed=true}
 }
 return b
}
// The guide banner at the top: goal, details that fold after 6 s, the × / i button.
export function guide(b){
 const compact=matchMedia('(max-height: 380px), (max-width: 720px)')
 let expanded=false,lastGoal=''
 $('fold').onclick=()=>{if(compact.matches)expanded=!expanded;else b.toggle('how',6000)}
 $('noticeClose').onclick=()=>b.close('notice')
 return (now,overlay)=>{
  const detail=$('how').textContent
  if(detail!==lastGoal||overlay)expanded=false
  lastGoal=detail
  const full=!overlay&&(compact.matches?expanded:b.open('how',detail,now,6000))
  show('how',full);$('guide').classList.toggle('folded',!full)
  const fold=$('fold');fold.textContent=full?'×':'i'
  fold.setAttribute('aria-expanded',full);fold.setAttribute('aria-label',full?'Nascondi dettagli':'Mostra dettagli')
 }
}
