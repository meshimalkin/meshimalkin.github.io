(()=>{
 const $=id=>document.getElementById(id),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 $('watch').onclick=e=>{
   e.preventDefault()
   if(!$('game').hidden)$('back').click()
   $('stage').scrollIntoView({block:'center'})
   $('film').play().catch(()=>{})
 }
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
;(()=>{
 const $=id=>document.getElementById(id)
 const notes={
 risk:['Steer · Keep descending','The gem pulls the player toward a laser. Its trail races to the counter while the thief keeps moving, so the reward never feels like a brake.'],
 wait:['Stop · Wait for CLEAR','Braking buys time but leaves the rope swinging. I wanted waiting to cost a little control, even when the player makes the right call.'],
 squeeze:['Tuck · Keep your speed','The knees draw in and the head stays the same size. The silhouette shows how much room the thief needs to pass the gear.'],
 impact:['Late turn · Contact','I held Tuck in both gear runs. Here I steered left too late. The flash starts at the contact point and the thief recoils. The alert count goes up.'],
 escape:['Earlier turn · Safe passage','I kept the same tuck and started steering left a few frames earlier. The gear passes the boots, the scarf follows through and the next gem stays in sight.'],
 brake:['Landing · Perfect brake','The boots meet the glass before the gold lettering appears below. I let the scarf settle above the message so the player can read both the landing and the reward.']
 }
 document.querySelectorAll('.decision').forEach(deck=>{
  const video=deck.querySelector('video'),buttons=deck.querySelectorAll('button')
  function choose(button,play){
   const shot=button.dataset.shot
   buttons.forEach(b=>b.setAttribute('aria-pressed',b===button))
   deck.querySelector('.reading b').textContent=notes[shot][0]
   deck.querySelector('.reading p').textContent=notes[shot][1]
   video.setAttribute('aria-label',notes[shot][0])
   if(play){
    video.poster='media/'+shot+'.jpg'
    video.src='media/'+shot+'.mp4'
    video.play().catch(()=>{})
   }
  }
  buttons.forEach(b=>b.onclick=()=>choose(b,true))
  choose(buttons[0],false)
 })
 const pair=[...document.querySelectorAll('.duet video')],slider=$('splitTime'),play=$('twins')
 let frame=0,active=false
 function displayTime(t){
  slider.value=Math.round(t*100)
  $('splitLabel').textContent=t<.8?'Approach':t<2?'Hold':'Outcome'
 }
 function stop(){
  active=false;cancelAnimationFrame(frame);pair.forEach(v=>v.pause())
  play.textContent='▶';play.setAttribute('aria-label','Play both scanner outcomes')
 }
 function tick(){
  if(!active)return
  const t=pair[0].currentTime
  displayTime(t)
  if(t>=3.95||pair[0].ended)return stop()
  if(Math.abs(pair[1].currentTime-t)>.12&&!pair[1].seeking)pair[1].currentTime=t
  frame=requestAnimationFrame(tick)
 }
 let ready
 function prepare(){
  if(ready)return ready
  ready=Promise.all(pair.map(async v=>{
   if(location.protocol!=='file:'){
    const response=await fetch(v.src)
    if(response.ok)v.src=URL.createObjectURL(await response.blob())
   }
   if(v.readyState<1)await new Promise((resolve,reject)=>{
    v.onloadedmetadata=resolve;v.onerror=reject;v.load()
   })
  }))
  return ready
 }
 function fail(){stop();$('splitLabel').textContent='Retry';ready=null}
 async function run(){
  if(active)return stop()
  active=true
  play.textContent='Ⅱ';play.setAttribute('aria-label','Pause comparison')
  try{
   await prepare()
   if(!active)return
   const t=slider.value>=395?0:slider.value/100
   await Promise.all(pair.map(v=>{v.currentTime=t;return v.play()}))
   tick()
  }catch(e){if(active)fail()}
 }
 slider.oninput=()=>{
  stop();displayTime(slider.value/100)
  prepare().then(()=>pair.forEach(v=>v.currentTime=slider.value/100)).catch(fail)
 }
 play.onclick=run
 new IntersectionObserver(([e])=>{
  if(!e.isIntersecting)stop()
  else prepare().catch(fail)
 }).observe(slider)
 const clip=$('inputClip'),keys=[$('stopKey'),$('tuckKey')],states=[...document.querySelectorAll('.stateRow button')].slice(0,4)
 const labels=[
 ['The red face and pause symbol mark the brake before the scanner arrives.','The rim lights up as the brake engages. The rope takes the weight.','HELD confirms pressure while the scanner sweeps across the path.','CLEAR is the cue to let go. The rope pays out again.'],
 ['The down arrows point along the route through the gears.','The cyan button dips as the knees draw in.','The compact silhouette stays readable as the thief continues down.','The boots extend first. The scarf trails behind the opening pose.']
 ]
 let picked=0
 const times=[[.4,1,1.58,2.44],[.4,1.05,1.65,2.48]]
 function reflect(t){
  let start=picked?1:.96,end=picked?2.41:2.37
  const n=t<start?0:t<start+.16?1:t<end?2:t<end+.32?3:0
  keys.forEach((b,i)=>{
   b.dataset.phase=picked===i?['rest','press','hold','release'][n]:'rest'
   b.setAttribute('aria-pressed',picked===i&&(n===1||n===2))
  })
  states.forEach((b,i)=>b.setAttribute('aria-pressed',i===n))
  const msg=document.querySelector('.stateNote')
  if(msg.textContent!==labels[picked][n])msg.textContent=labels[picked][n]
 }
 keys.forEach((b,i)=>b.onclick=()=>{
  picked=i
  $('actionName').textContent=i?'Tuck':'Stop'
  $('actionText').textContent=i?'Fold under the pendulum while the descent continues.':'Hold through the sweep and release on CLEAR.'
  clip.poster=i?'media/f298.jpg':'media/f145.jpg'
  clip.src=i?'media/fold.mp4':'media/scan.mp4'
  reflect(0);clip.play().catch(()=>{})
 })
 states.forEach((b,i)=>b.onclick=()=>{
  clip.pause();clip.currentTime=times[picked][i];reflect(clip.currentTime)
 })
 $('statePlay').onclick=()=>{clip.currentTime=0;clip.play().catch(()=>{})}
 clip.onseeked=()=>reflect(clip.currentTime)
 if(clip.requestVideoFrameCallback){
  function sync(_,info){if(!clip.paused)reflect(info.mediaTime);clip.requestVideoFrameCallback(sync)}
  clip.requestVideoFrameCallback(sync)
 }else clip.ontimeupdate=()=>reflect(clip.currentTime)
 reflect(0)
})()
