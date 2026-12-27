(()=>{
 const wipe=document.querySelector('#partners'), range=wipe.querySelector('input')
 const paper=[...document.querySelectorAll('#paper button')]
 function reveal(){
   const n=Number(range.value)
   wipe.style.setProperty('--pos',n+'%')
   wipe.classList.toggle('single',n===100||n===0)
   paper.forEach((b,i)=>b.setAttribute('aria-pressed',i===(n===100?0:n===0?2:1)))
   range.setAttribute('aria-valuetext',n+'% pencil, '+(100-n)+'% color')
 }
 range.oninput=reveal
 paper.forEach((b,i)=>b.onclick=()=>{range.value=[100,46,0][i];reveal()})
 reveal()
 const dome=document.querySelector('#dome'), passes=[...dome.querySelectorAll('.pass')]
 const keys=[...document.querySelectorAll('#build button')],depth=document.querySelector('.depth input')
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 let timer
 function show(n){
   clearTimeout(timer)
   keys.forEach((b,i)=>{
     b.classList.toggle('on',i<=n)
     b.setAttribute('aria-pressed',i===n)
   })
   passes.forEach((el,i)=>el.classList.toggle('off',i>=n))
   dome.setAttribute('aria-label',keys.slice(0,n+1).map(b=>b.textContent).join(', '))
 }
 function build(n=0){
   show(n)
   if(n<passes.length)timer=setTimeout(()=>build(n+1),780)
 }
 keys.forEach((b,i)=>b.onclick=()=>show(i))
 document.querySelector('#assemble').onclick=()=>build()
 depth.oninput=()=>{
   const ratio=depth.value/1000
   dome.querySelector('.tower').style.transform='translateY('+(-81.25*ratio)+'%)'
   depth.setAttribute('aria-valuetext',Math.round(ratio*100)+'% down')
 }
 depth.oninput()
 show(4)
 if(!reduced){
   const observer=new IntersectionObserver(([entry])=>{
     if(entry.intersectionRatio<.55)return
     observer.disconnect()
     if(!dome.parentElement.matches(':focus-within'))build()
   },{threshold:.55})
   observer.observe(dome)
 }
})()

;(()=>{
 const board=document.querySelector('#workbench'), key=document.querySelector('#tryAction')
 const tabs=[...document.querySelectorAll('#chooseAction button')]
 const canvas=document.querySelector('#reaction'),ctx=canvas.getContext('2d')
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 const poses={tuck:[6,10,20,29],stop:[0,20,31,47]}
 const sheets={}
 let action='tuck',held=false,frame=6,timer,bounce,visible=false,earliest=0,deferred
 function draw(){
   const img=sheets[action]
   if(!img?.naturalWidth)return
   const s=img.naturalWidth/6
   ctx.drawImage(img,frame%6*s,Math.floor(frame/6)*s,s,s,0,0,520,520)
   canvas.dataset.frame=frame
 }
 function tick(){
   const [idle,first,last,end]=poses[action]
   if(held) frame=frame>=last?(action==="stop"?last:last-1):frame+1
   else if(action==="stop")frame=frame>=end?idle:frame+1
   else if(frame<first) frame=Math.max(idle,frame-1)
   else frame=frame>=end?idle:Math.max(last+1,frame+1)
   draw()
   if((held||frame!==idle)&&visible)timer=setTimeout(tick,1000/12)
 }
 function press(on){
   clearTimeout(deferred)
   if(held===on)return
   if(on)earliest=performance.now()+(action==='tuck'?365:0)
   held=on
   clearTimeout(timer)
   key.setAttribute('aria-pressed',String(on))
   document.querySelector('#pressNote').textContent=on?'Release':'Hold to '+action
   bounce?.cancel()
   const [idle,first,last]=poses[action]
   if(reduced.matches){frame=on?first:idle;draw();return}
   if(on&&action==="stop")frame=first-1
   else if(on&&frame>last)frame=first
   if(!on){
     bounce=key.firstChild.animate([{transform:'scale(.9)'},{transform:'scale(1.1,.95)'},{transform:'scale(.98,1.045)'},{transform:'scale(1)'}],{duration:333,easing:'steps(4,end)'})
     if(action==="tuck"&&frame<first)frame=first-1
     if(action==="stop")frame=last
   }
   tick()
 }
 function release(){
   const remaining=earliest-performance.now()
   clearTimeout(deferred)
   if(held&&remaining>0&&!reduced.matches)deferred=setTimeout(()=>press(false),remaining)
   else press(false)
 }
 tabs.forEach((b,i)=>b.onclick=()=>{
   press(false);clearTimeout(timer)
   action=i?'stop':'tuck';board.dataset.action=action
   tabs.forEach(t=>t.setAttribute('aria-pressed',t===b))
   const label='Hold to '+action
   key.setAttribute('aria-label',label)
   document.querySelector('#pressNote').textContent=label
   frame=poses[action][0];draw()
   if(!reduced.matches){
     board.querySelectorAll('#pieces>div').forEach((piece,i)=>{
       piece.animate([{opacity:.25,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],
         {duration:250,delay:i*83,fill:'backwards',easing:'steps(3,end)'})
     })
   }
 })
 key.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   key.setPointerCapture(e.pointerId);press(true)
 }
 key.onpointerup=key.onlostpointercapture=key.onpointercancel=key.onblur=release
 key.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();press(true)}}
 key.onkeyup=e=>{if([' ','Enter'].includes(e.key))release()}
 key.onclick=e=>{if(!e.detail&&!held){press(true);setTimeout(release,825)}}
 window.addEventListener('blur',release)
 new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting
   if(!visible){press(false);clearTimeout(timer);frame=poses[action][0];draw();return}
   for(const id in poses)if(!sheets[id]){
     const img=sheets[id]=new Image()
     img.onload=draw
     img.src='media/acting/'+id+(id==='stop'?'-input.webp':'-cable.webp')
   }
 },{rootMargin:'180px'}).observe(board)
})()
