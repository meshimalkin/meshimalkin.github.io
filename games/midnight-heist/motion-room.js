(()=>{
const $=id=>document.getElementById(id), all=(s,el=document)=>[...el.querySelectorAll(s)]
const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
const dialog=document.querySelector('dialog'), viewer=$('viewer')
const play=v=>v.play().catch(()=>{})
function select(b){all('button',b.parentNode).forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}
function make(tag,props){return Object.assign(document.createElement(tag),props)}
const onscreen=new Set()
const paused=quiet
function sync(){
 for(const v of onscreen){
  if(v.hidden||document.hidden||dialog.open||(!$('gameFrame').hidden&&$('screen')===document.activeElement)||v.dataset.stop||(paused&&!quiet))v.pause()
  else if(!paused&&!v.dataset.manual)play(v)
 }
}
const observe=new IntersectionObserver(rows=>{
 for(const row of rows){
  const v=row.target
  if(row.intersectionRatio>=.28)onscreen.add(v)
  else{onscreen.delete(v);v.pause()}
 }
 sync()
},{threshold:[0,.28]})
for(const v of all('.auto'))observe.observe(v)
for(const v of all('.auto')){
 v.addEventListener('pause',()=>{if(!v.hidden&&!document.hidden&&!dialog.open&&!paused&&onscreen.has(v))v.dataset.manual='1'})
 v.addEventListener('play',()=>{delete v.dataset.manual})
}
for(const v of all('video[controls]'))new IntersectionObserver(([r])=>{if(!r.isIntersecting)v.pause()}).observe(v)
for(const v of all('video[controls]'))v.addEventListener('play',()=>{
 for(const other of all('video[controls]'))if(other!==v && !other.classList.contains('auto'))other.pause()
})
document.addEventListener('visibilitychange',sync)

const nav=all('nav a')
function update(){
 $('progress').style.transform='scaleX('+scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+')'
 const current=nav.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<innerHeight*.36).pop()
 for(const a of nav)if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')
}
addEventListener('scroll',update,{passive:true});update()
function jump(v,t){
 v.dataset.stop='1';v.pause()
 const seek=()=>{v.currentTime=t;v.onloadedmetadata=null}
 if(v.readyState)seek();else{v.onloadedmetadata=seek;v.load()}
}
function change(v,name){
 delete v.dataset.stop
 v.onloadedmetadata=null
 if(v.getAttribute('src')!=='media/'+name+'.mp4'){v.removeAttribute('poster');v.src='media/'+name+'.mp4'}
 else v.currentTime=0
}
for(const b of all('[data-move]'))b.onclick=()=>{select(b);change($('move'),b.dataset.move);play($('move'))}
function open(src,alt){
 all('video').forEach(v=>v.pause())
 const film=src.endsWith('.mp4')
 const el=film?make('video',{src,muted:true,playsInline:true,loop:true,controls:true}):make('img',{src,alt})
 viewer.replaceChildren(el);dialog.showModal()
 if(film){el.setAttribute('aria-label',alt);play(el)}
}
$('close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
dialog.onclose=()=>{viewer.querySelector('video')?.pause();viewer.replaceChildren();sync()}
for(const b of all('.enlarge,[data-screen],[data-film]'))b.onclick=()=>{
 const img=b.querySelector('img')
 if(b.dataset.film||b.dataset.screen==='win')open('media/'+(b.dataset.film||'win')+'.mp4',b.textContent)
 else open(img.src,img.alt)
}
$('values').onclick=()=>{$('values').setAttribute('aria-pressed',String($('rooms').classList.toggle('mono')))}
function tabs(id,list,fn){
 list.forEach(([key,label],i)=>{
  const b=make('button',{textContent:label})
  $(id).append(b)
  b.onclick=()=>{select(b);fn(key,label)}
  if(!i)b.click()
 })
}
tabs('sheets',[['model','Eclipse'],['cat','The cat'],['stickers','Stickers'],['showoff','Crown']],(name,label)=>{
 $('sheet').src='media/'+name+'.webp';$('sheet').alt=label+' · character development'
})
const land=$('landing')
for(const b of all('[data-beat]'))b.onclick=()=>{
 select(b);change(land,'landing');jump(land,+b.dataset.beat)
 all('[data-take]').forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.take==='landing')))
}
for(const b of all('[data-take]'))b.onclick=()=>{
 all('[data-take]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)))
 change(land,b.dataset.take);land.playbackRate=$('slow').getAttribute('aria-pressed')==='true'?.5:1;play(land)
}
land.onplay=()=>{delete land.dataset.stop;all('[data-beat]').forEach(t=>t.setAttribute('aria-pressed','false'))}
$('slow').onclick=()=>{land.playbackRate=land.playbackRate===1?.5:1;$('slow').setAttribute('aria-pressed',String(land.playbackRate===.5));$('slow').textContent=land.playbackRate===1?'½ speed':'1× speed';play(land)}
const hudNotes=[
 'The left thumb steers. The mask follows the drag so you can see where you’re aiming.',
 'The right thumb gets two distinct targets. Red stops the drop. Blue folds Eclipse without slowing the descent.',
 'Depth and loot sit in opposite corners. The open space between them keeps the next obstacle in view.'
]
const guide=$('guide'), zones=all('#hudTabs button'),hud=document.querySelector('.hud')
let zone=0,tourEnabled=!quiet,hudVisible=false,hudTimer
function highlight(i){
 zone=i;select(zones[i]);$('hudText').textContent=hudNotes[i];hud.dataset.zone=i
}
function scheduleTour(){
 clearInterval(hudTimer)
 guide.textContent=tourEnabled?'Pause tour':'Play tour'
 if(tourEnabled&&hudVisible&&!document.hidden&&!dialog.open)
  hudTimer=setInterval(()=>highlight((zone+1)%zones.length),3800)
}
zones.forEach((b,i)=>b.onclick=()=>{tourEnabled=false;highlight(i);scheduleTour()})
guide.onclick=()=>{tourEnabled=!tourEnabled;scheduleTour()}
new IntersectionObserver(([e])=>{hudVisible=e.intersectionRatio>.3;scheduleTour()},{threshold:[0,.31]}).observe(hud)
document.addEventListener('visibilitychange',scheduleTour)
new MutationObserver(scheduleTour).observe(dialog,{attributes:true,attributeFilter:['open']})
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{tourEnabled=!e.matches;scheduleTour()})
scheduleTour()
// Each gallery has its own playback controls. Frame indices are zero-based.
function ensemble(id,takes,pauseId=id+'Pause',speedId=id+'Slow'){
let halt=quiet,slow=false
const players=[]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function refresh(){
 $(pauseId).textContent=halt?'Play all':'Pause all'
 for(const p of players)p.update()
}
$(pauseId).onclick=()=>{
 halt=!halt
 for(const p of players)p.paused=false
 refresh()
}
$(speedId).onclick=()=>{
 slow=!slow
 $(speedId).setAttribute('aria-pressed',String(slow))
}
reduced.addEventListener('change',()=>{halt=reduced.matches;refresh()})
for(const [file,name,key,length,note,asset] of takes){
 const card=make('figure'),button=make('button',{className:'stageArt'}),
 canvas=make('canvas',{width:624,height:624}),caption=make('figcaption',{textContent:name}),
 image=new Image()
 const status=make('span')
 status.setAttribute('aria-hidden','true')
 button.append(canvas,status)
 card.append(button,caption)
 if(note)card.append(make('p',{textContent:note}))
 $(id).append(card)
 let position=key,prev=0,raf=0,visible=false,loaded=false
 function draw(){
  const n=Math.floor(position),w=image.naturalWidth/6
  canvas.getContext('2d').drawImage(image,n%6*w,Math.floor(n/6)*w,w,w,0,0,624,624)
  canvas.dataset.frame=n
 }
 function tick(t){
  const next=(position+(prev?Math.min(t-prev,100):0)*(slow?.006:.012))%length
  prev=t
  const changed=Math.floor(next)!==Math.floor(position)
  position=next
  if(changed)draw()
  raf=requestAnimationFrame(tick)
 }
 const player={paused:false,update(){
  cancelAnimationFrame(raf);prev=0
  const stopped=halt||player.paused
  button.setAttribute('aria-label',(stopped?'Play ':'Pause ')+name)
  status.textContent=stopped?'▶':'Ⅱ'
  button.classList.toggle('still',stopped)
  if(visible&&loaded&&!stopped&&!document.hidden&&!dialog.open)raf=requestAnimationFrame(tick)
 }}
 players.push(player)
 button.onclick=()=>{
  if(halt){halt=false;for(const p of players)p.paused=true}
  player.paused=!player.paused
  refresh()
 }
 new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  if(visible&&!image.src){
   image.src=asset?'media/acting/'+asset+'-cable.webp':'media/stage/'+file+'.webp'
   image.decode().then(()=>{loaded=true;draw();player.update()})
  }
  player.update()
 },{rootMargin:'180px'}).observe(button)
}
refresh()
document.addEventListener('visibilitychange',refresh)
dialog.addEventListener('close',refresh)
new MutationObserver(refresh).observe(dialog,{attributes:true,attributeFilter:['open']})
}
ensemble('performances',[
 ['13-tuck-return','Tuck',14,36,null,'tuck'],
 ['03-brake-drop','Stop',21,48,null,'stop'],
 ['14-ouch','Hit',11,24,null,'hit'],
 ['01-reach','Reach',21,48,null,'reach']
],'perform','rate')
ensemble('controls',[
 ['10-steer','Steer',16,48,'The mask follows your thumb.'],
 ['09-brake','Stop',20,48,'Hold to brake. The ring stays lit.'],
 ['12-tuck','Tuck',29,48,'Release to unfold. The button bounces back.'],
 ['11-loot','Gem counter',15,48,'Each arriving gem lights one more slot.']
])
ensemble('loops',[
 ['04-lady','Side-eye',12,48],
 ['05-monocle','Double take',20,48],
 ['07-clock','Pendulum',9,48],
 ['08-scanner','Scanner',15,36]
])
ensemble('fxStudy',[
 ['18-twirl','Diamond glint',24,48,'Light travels across the facets before the next turn.'],
 ['19-trail','Pickup trail',15,24,'A white flash becomes a cyan arc to the counter.'],
 ['20-stars','Impact sparks',13,30,'Gold sparks scatter from the emitter.'],
 ['shock','Electric shock',11,24,'Two red jolts interrupt the fall.', 'hit']
])
// Both passes share a single 60 Hz recording, with contact aligned at frame 90.
const flight=$('flight'),bar=$('scrub'),stack=$('stacked'),small=matchMedia('(max-width:700px)')
let inView=false,started=false,manualPause=quiet
const exposures=all('[data-pick]')
exposures.forEach(b=>b.onclick=()=>seekFlight(+b.dataset.pick))
let lastBeat=-1
function flightFrame(){
 const n=Math.min(179,Math.round(flight.currentTime*60))
 const beat=Math.floor((n-90)/5)
 if(beat!==lastBeat){
  exposures.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===beat)))
  lastBeat=beat
 }
 bar.value=n;bar.style.setProperty("--fill",n/179*100+"%")
 $('time').value=(n>=90?'+':'')+Math.round((n-90)*1000/60)+' ms'
 all('[data-at]').forEach(b=>b.setAttribute('aria-pressed',String(n>=90&&n<145&&+b.dataset.at===(n<95?90:n<115?105:115))))
 if(small.matches&&flight.readyState>=2){
  const ctx=stack.getContext('2d')
  for(let i=0;i<2;i++)ctx.drawImage(flight,i*960,0,960,540,0,i*540,960,540)
 }
}
function layoutFlight(){
 stack.hidden=!small.matches
 flight.classList.toggle('packed',small.matches)
 flightFrame()
}
function flightTick(){
 flightFrame()
 if(!flight.paused)flight.requestVideoFrameCallback?flight.requestVideoFrameCallback(flightTick):requestAnimationFrame(flightTick)
}
function updateFlight(){
 $('loop').textContent=flight.paused?'▶':'Ⅱ'
 $('loop').setAttribute('aria-label',flight.paused?'Play pickup':'Pause pickup')
}
function seekFlight(n){manualPause=true;flight.pause();flight.currentTime=n/60;flightFrame()}
flight.onplay=()=>{updateFlight();flightTick()}
flight.onpause=updateFlight
flight.onseeked=flightFrame
flight.onloadeddata=flightFrame
$('loop').onclick=()=>{manualPause=!flight.paused;if(manualPause)flight.pause();else play(flight)}
$('halfFlight').onclick=()=>{
 flight.playbackRate=flight.playbackRate===1?.5:1
 $('halfFlight').setAttribute('aria-pressed',String(flight.playbackRate===.5))
 manualPause=false;play(flight)
}
bar.oninput=()=>seekFlight(+bar.value)
all('[data-at]').forEach(b=>b.onclick=()=>seekFlight(+b.dataset.at))
function showFlight(){
 if(!inView||document.hidden||dialog.open){flight.pause();return}
 if(!started&&quiet)seekFlight(105)
 started=true
 if(!manualPause)play(flight)
}
small.addEventListener('change',layoutFlight);layoutFlight()
new IntersectionObserver(([e])=>{inView=e.isIntersecting;showFlight()},{threshold:0}).observe($('collection'))
document.addEventListener('visibilitychange',showFlight)
dialog.addEventListener('close',showFlight)
})()
document.querySelector('.quick').onclick=e=>{
 e.preventDefault()
 if(document.getElementById('gameFrame').hidden)document.getElementById('jump').click()
 else document.getElementById('stage').scrollIntoView({block:'center'})
}

;(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const floors=[...document.querySelectorAll('.floor')].map((floor,i)=>{
  const rider=floor.querySelector('.rappel')
  const rig=document.createElement('div')
  rig.className='rig'
  rig.ariaHidden='true'
  rig.innerHTML='<i class="strand"></i><i class="strand"></i><i class="pin"></i><i class="pin exit"></i>'
  floor.insertBefore(rig,rider)
  const dust=document.createElement('div')
  dust.className='motes'
  dust.ariaHidden='true'
  for(let j=0;j<28;j++){
   const dot=document.createElement('i')
   dot.style.cssText='left:'+((j*61+i*7)%99)+'%;top:'+((j*37+i*5)%99)+'%;opacity:'+(0.2+(j%5)*.14)+';width:'+(j%4?2:4)+'px'
   dust.append(dot)
  }
  floor.insertBefore(dust,rider)
  return {floor,rider,lines:rig.querySelectorAll('.strand'),i}
 })
 function line(el,x,y,endX,endY){
  const dx=endX-x,dy=endY-y
  el.style.height=Math.hypot(dx,dy)+'px'
  el.style.transform='translate('+x+'px,'+y+'px) rotate('+Math.atan2(-dx,dy)+'rad)'
 }
 let scheduled=false
 function paint(){
  scheduled=false
  for(const {floor,rider,lines,i} of floors){
   const {top,height:h,width:w}=floor.getBoundingClientRect()
   if(!reduce.matches&&(top>innerHeight+200||top+h< -200))continue
   const t=reduce.matches?0:Math.max(-1,Math.min(1,(innerHeight-2*top-h)/(innerHeight+h)))
   const y=t*(1.34-.34*t*t)
   const mobile=w<=700
   const size=rider.offsetWidth
   const dx=Math.sin(t*3.6)*w*(mobile?.014:.018)*(i%2?1:-1)
   const x=rider.offsetLeft+dx,mid=rider.offsetTop+y*h*(mobile?.20:.24)
   const a=-.09*Math.sin(t*3.6)*(i%2?1:-1)
   const css=floor.style
   css.setProperty('--fall',(mid-rider.offsetTop)+'px')
   css.setProperty('--slide',dx+'px')
   css.setProperty('--sway',a+'rad')
   // Attach both runs of cable to the painted rope, rotated about the upper hand.
   const ax=x+.70*size,ay=mid-.29*size
   line(lines[0],w*(mobile?.652:.516),h*.055,ax,ay+.028*size)
   line(lines[1],ax+size*(.108*Math.cos(a)-.615*Math.sin(a)),ay+size*(.108*Math.sin(a)+.615*Math.cos(a)),w*(mobile?.682:.54),h*.945)
   css.setProperty('--drift',(-y*h*.155)+'px')
   css.setProperty('--near',(-y*h*.32)+'px')
   css.setProperty('--rise',(-y*h*.064)+'px')
   css.setProperty('--length',1+t*.4)
   css.setProperty('--dial',(-45+t*112)+'deg')
   css.setProperty('--scan',(12+t*29)+'deg')
   css.setProperty('--sweep',t*75+'%')
   css.setProperty('--flash',Math.max(0,1-Math.abs(t)*1.8))
   css.setProperty('--lit',.28+Math.max(0,1-Math.abs(t)*1.45)*.67)
  }
 }
 function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(paint)}}
 addEventListener('scroll',queue,{passive:true})
 addEventListener('resize',queue)
 reduce.addEventListener('change',paint)
 window.addEventListener('load',paint)
 document.fonts.ready.then(paint)
 paint()
})()
