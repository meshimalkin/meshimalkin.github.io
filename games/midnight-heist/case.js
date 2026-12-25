(()=>{
 const $=id=>document.getElementById(id),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 $('watch').onclick=e=>{
   e.preventDefault()
   if(!$('game').hidden)$('back').click()
   $('stage').scrollIntoView({block:'center'})
   $('film').play().catch(()=>{})
 }
 const input=$('inputClip')
 function select(tuck){
  $('stopKey').setAttribute('aria-pressed',!tuck)
  $('tuckKey').setAttribute('aria-pressed',tuck)
  $('actionName').textContent=tuck?'Tuck':'Stop'
  $('actionText').textContent=tuck?'The cyan ring confirms the press. The thief folds under the pendulum while the descent continues.':'The red button reads HELD while the scanner sweeps past. CLEAR tells you when to let go.'
  input.poster=tuck?'media/f298.jpg':'media/f145.jpg'
  input.src=tuck?'media/fold.mp4':'media/scan.mp4'
  input.play().catch(()=>{})
 }
 $('stopKey').onclick=()=>select(false)
 $('tuckKey').onclick=()=>select(true)
 const observer=new IntersectionObserver(entries=>entries.forEach(({isIntersecting,target})=>{
  if(!isIntersecting)target.pause()
  else if(!reduced&&$('game').hidden&&$('film').paused)target.play().catch(()=>{})
 }),{threshold:.36})
 document.querySelectorAll('.motion,#inputClip').forEach(v=>observer.observe(v))
 const scrub=$('scrub'),loop=$('loop'),steps=document.querySelectorAll('[data-at]')
 let timer,cache=[]
 function warm(){
  if(cache.length)return
  for(let i=60;i<=84;i++)for(const prefix of ['p','f']){
   const im=new Image();im.src='media/'+prefix+'0'+i+'.jpg';cache.push(im)
  }
 }
 function show(n){
   scrub.value=n
   $('time').value=(n>=63?'+':'')+Math.round((n-63)*1000/30)+' ms'
   $('pass').src='media/p0'+n+'.jpg';$('composite').src='media/f0'+n+'.jpg'
   steps.forEach((b,i)=>{const active=i===(n<65?0:n<72?1:2);b.classList.toggle('on',active);b.setAttribute('aria-pressed',active)})
 }
 function pause(){clearInterval(timer);timer=null;loop.textContent='▶';loop.setAttribute('aria-label','Play pickup in slow motion')}
 loop.onclick=()=>{
  if(timer)return pause()
  warm();loop.textContent='Ⅱ';loop.setAttribute('aria-label','Pause pickup')
  show(60);timer=setInterval(()=>{if(+scrub.value>=84)return pause();show(+scrub.value+1)},115)
 }
 scrub.oninput=()=>{pause();show(+scrub.value)}
 $('fx').onpointerenter=warm
 steps.forEach(b=>b.onclick=()=>{pause();show(+b.dataset.at)})
 show(67)
 const layers=[
 [58,70,19,'Warm brass makes the swinging weight stand out against the softer gears in the distance.'],
 [47,36,23,'I anchored the pose to the rope. Knees lift, hands cover the visor and the scarf keeps moving.'],
 [93.4,87,11,'The player holds TUCK to fit through the gap. The button stays lit for as long as the input is held.'],
 [49,35,19,'A pair of cyan chevrons closes around the thief. It echoes the button where the player is already looking.']
 ]
 const buttons=document.querySelectorAll('[data-layer]')
 function layer(i){
  const [x,y,w,description]=layers[i]
  $('plate').src=i<2?'media/plate301.jpg':'media/f301.jpg'
  $('plate').alt=i<2?'Mid-swing pose without the HUD':'Tuck pressed and cyan feedback around the folded thief'
  Object.assign($('pin').style,{left:x+'%',top:y+'%',width:w+'%'})
  $('explain').textContent=description
  buttons.forEach((b,j)=>{b.classList.toggle('on',i===j);b.setAttribute('aria-pressed',i===j)})
 }
 buttons.forEach((b,i)=>b.onclick=()=>layer(i));layer(0)
})()
{
 const clip=document.getElementById('inputClip')
 function reflectPress(time=clip.currentTime){
  const stop=clip.src.endsWith('scan.mp4')
  const held=stop?time>=.96&&time<2.37:time>=1&&time<2.41
  document.getElementById('stopKey').setAttribute('aria-pressed',stop&&held)
  document.getElementById('tuckKey').setAttribute('aria-pressed',!stop&&held)
 }
 if(clip.requestVideoFrameCallback){
  function sync(_,frame){reflectPress(frame.mediaTime);clip.requestVideoFrameCallback(sync)}
  clip.requestVideoFrameCallback(sync)
 }else clip.addEventListener('timeupdate',()=>reflectPress())
}
