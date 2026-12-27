(()=>{
 const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
 const lab=$('#interfaceStudy'), tabs=all('#interfaceStudy .seg button'), panels=all('#interfaceStudy article')
 tabs.forEach((tab,i)=>tab.onclick=()=>{
  tabs.forEach((b,k)=>b.setAttribute('aria-pressed',i===k))
  panels.forEach((panel,k)=>panel.hidden=k!==i)
 })
 $('#noColor').onclick=e=>{
  const mono=lab.classList.toggle('mono')
  e.currentTarget.setAttribute('aria-pressed',mono)
  e.currentTarget.textContent=mono?'Restore color':'Check in grayscale'
 }
})()

;(()=>{
 const labels=['Jump & land','Victory flip','Diamond float','Idle','Shield','Double','Lock','Snow','Shield wave','Double streak','Lock seal','Frost bloom','Landing sparks','Diamond trail','Victory burst','Victory','Defeat','Start Journey','Next arena','Try again','Resume','Back','Journey map','Play stage','World map','Play again','Next stage','Restart','How to play','Journey','Rush','Duel','Free Play','Home','Sound on','Sound off','Full motion','Reduced motion','Help','Menu','Shield','Double','Lock','Snow']
 const quiet=matchMedia('(prefers-reduced-motion: reduce)')
 const $=(s,el=document)=>el.querySelector(s),all=(s,el=document)=>[...el.querySelectorAll(s)]
 const groups=[],modal=$('dialog'),stage=$('#stage')
 const make=(t,c,label)=>{const e=document.createElement(t);e.className=c;if(label)e.textContent=label;return e}
 const isMoving=n=>n<17||n===18||n===26||n>=40
 function update(){
  for(const group of groups)group.refresh()
 }
 function enlarge(id,film,slow){
  const moving=film||isMoving(id)
  const el=make(moving?'video':'img','largeTake')
  const name=film||labels[id]
  if(moving){
   el.controls=true;el.muted=true;el.playsInline=true;el.loop=!film;el.setAttribute('aria-label',name)
  }else el.alt=name
  el.src=film?'media/'+film+'.mp4?v=quiet3':'media/room/take'+id+(moving?'.mp4':'.jpg')+(id===16?'?v=quiet3':'')
  modal.classList.remove('game');modal.classList.add('blackModal')
  stage.replaceChildren(el);modal.showModal();update()
  if(moving){el.playbackRate=slow?.5:1;el.play().catch(()=>{})}
 }
 modal.addEventListener('close',()=>{modal.classList.remove('blackModal');update()})
 new MutationObserver(update).observe(modal,{attributes:true,attributeFilter:['open']})
 document.addEventListener('visibilitychange',update)
 for(const room of all('.blackRoom')){
  const tabs=all('.roomTabs button',room),panels=all('.motionGroup',room)
  function show(i){
   if(room.id==="vfx"){const a=$(".roomJump",room);a.dataset.cue=2+i;a.textContent=["Follow Snow from tile to button ↓","Watch Snow spread across the board ↓","See the victory burst in the duel ↓"][i]}
   panels.forEach((p,j)=>p.hidden=j!==i)
   tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
   update()
  }
  tabs.forEach((b,i)=>b.onclick=()=>show(i))
  show(0)
  for(const group of panels){
   const grid=$('.takes',group),cards=[]
   let paused=quiet.matches,slow=false
   const bar=make('div','groupPlay'),halt=make('button',''),rate=make('button','','½ speed')
   function refresh(){
    halt.textContent=paused?'Play all':'Pause all'
    rate.setAttribute('aria-pressed',slow)
    for(const card of cards){
     const v=card.video
     if(!v)continue
     const on=card.visible&&!group.hidden&&!document.hidden&&!modal.open&&!paused&&!card.stopped
     v.defaultPlaybackRate=v.playbackRate=slow?.5:1
     if(on&&v.paused)v.play().catch(()=>{})
     if(!on&&!v.paused)v.pause()
     card.toggle.textContent=paused||card.stopped?'▶':'Ⅱ'
     card.toggle.setAttribute('aria-label',(paused||card.stopped?'Play ':'Pause ')+card.name)
    }
   }
   groups.push({refresh})
   halt.onclick=()=>{paused=!paused;cards.forEach(c=>c.stopped=false);refresh()}
   rate.onclick=()=>{slow=!slow;refresh()}
   quiet.addEventListener('change',()=>{paused=quiet.matches;refresh()})
   for(const id of grid.dataset.ids.split(' ').filter(Boolean).map(Number)){
    const moving=isMoving(id),name=labels[id],url='media/room/take'+id
    const fig=make('figure','roomPiece'),view=make('button','openArt'),media=make(moving?'video':'img',''),label=make('figcaption','')
    const card={name,visible:false,stopped:false}
    view.setAttribute('aria-label','Enlarge '+name)
    view.onclick=()=>enlarge(id,null,slow)
    view.append(media,make('span','expandMark','⤢'))
    if(moving){
     card.video=media
     media.poster=url+'.jpg'+(id===16?'?v=quiet3':'');media.muted=true;media.loop=true;media.playsInline=true;media.preload='none';media.src=url+'.mp4'+(id===16?'?v=quiet3':'')
     const toggle=card.toggle=make('button','togglePiece')
     toggle.onclick=()=>{
      if(paused){paused=false;cards.forEach(c=>c.stopped=c!==card)}
      else card.stopped=!card.stopped
      refresh()
     }
     label.append(toggle)
     new IntersectionObserver(([e])=>{card.visible=e.isIntersecting;refresh()},{threshold:0}).observe(fig)
    }else{media.loading='lazy';media.alt=name;media.src=url+'.jpg'+(id===16?'?v=quiet3':'')}
    cards.push(card)
    if(!group.classList.contains('journeyDemo')&&!group.classList.contains('wideKeys')&&!group.classList.contains('playKeys')||id===38||id===39)label.prepend(make('span','',name))
    fig.append(view);if(label.childNodes.length)fig.append(label)
    grid.append(fig)
   }
   if(group.classList.contains('journeyDemo')){
    const keys=['Start Journey','Journey Map','Next arena','Try again']
    const outlines=[
     'M49 94 72 57H297L328 39 375 66V122L328 149 297 131H72Z',
     'M128.1 57H330L356 94 330 131H128.1A51 51 0 1 1 128.1 57Z',
     'M61 94 83 57H274L308 93 274 129H83Z',
     'M151.1 59H317L343 73 352 94 343 115 317 129H151.1A51 51 0 1 1 151.1 59Z'
    ]
    const header=$('.groupHead',group),list=[]
    const run=make('button','','Play all'),speed=make('button','','½ speed')
    bar.append(run,speed);header.append(bar)
    function flash(el,frames,duration,delay=0){
     const a=el.animate(frames,{duration,delay,easing:'cubic-bezier(.35,0,.2,1)'})
     a.playbackRate=slow?.5:1
     return a
    }
    function design(n,title){
     const k='cut'+n
     const color=['#30dfff','#939fff','#15eaff','#b38cff'][n]
     const deep=['#003bdd','#303fd5','#0064dd','#4934cb'][n]
     const contour=outlines[n]
     const rim='url(#'+k+'rim)',face='url(#'+k+'rim)'
     const frost=(x,y,r,a=.8)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.72}" opacity="${a}" fill="url(#${k}light)"/>`
     const jewel=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r/30})">
     <path d="M0 -30 21 -4 0 30 -21 -4Z" fill="${rim}" stroke="#eeffff" stroke-width="1.4"/>
     <path d="M0 -30 -8 0 -21 -4Z M8 0 0 30 0 3Z" fill="#fff"/>
     <path d="M0 -30 8 0 21 -4Z M-8 0 0 30 -21 -4Z" fill="${deep}" opacity=".8"/>
     <path d="M0 -30 8 0 0 30 -8 0Z" fill="${color}" fill-opacity=".62" stroke="#ebffff"/>
     <path d="M0 -30 0 30M-21 -4 0 4 21 -4M-14 -12 0 -4 14 -12" stroke="#fff" fill="none" stroke-width="1.2"/>
     </g>`
     const arrows=[300,333].map(x=>`<g transform="translate(${x} 93)"><g class="blade">
       <path d="M-10 -39 7 -39 44 0 7 39 -10 39 24 0Z" fill="${rim}" />
       <path d="M-10 -39 34 0 -10 39 24 0Z" fill="#e0ffff" opacity=".78"/>
       <path d="M-10 39 34 0 44 0 7 39Z" fill="${deep}" opacity=".46"/>
       <path class="tipLight" opacity="0" d="M-10 -39 34 0 -10 39" stroke="white" stroke-width="1.7" fill="none"/><g class="tipLight" opacity="0">${frost(33,0,16,.32)}</g></g></g>`).join('')
     const art=[
      `       <g class="launch" style="filter:drop-shadow(0 0 6px #20dcff)">
       <path d="M309 70 Q309 67 312 69 L349 92 Q352 94 349 96 L312 119 Q309 121 309 118Z" fill="${rim}" stroke="#f2ffff" stroke-width="2"/>
       <path d="M310 70 323 94 349 94Z" fill="#fff" opacity=".9"/>
       <path d="M310 70 323 94 310 118Z" fill="#a6f8ff"/>
       <path d="M310 118 323 94 349 94Z" fill="#42caff" opacity=".72"/>
       </g>`,
      `       <g transform="translate(103 94)">
       ${Array.from({length:16},(_,j)=>`<path transform="rotate(${j*22.5})" d="M0 -40V-${j%4?37:32}" stroke="#c7d5ff" stroke-width="${j%4?1.6:3}"/>`).join('')}
       <g class="needle" style="transform-origin:0 0;filter:drop-shadow(0 0 5px #809bff)">
       <path d="M23 -27 10 10 -23 27 -10 -10Z" fill="${rim}" stroke="white" stroke-width="1.6"/>
       <path d="M23 -27 0 0 -10 -10Z M-23 27 0 0 10 10Z" fill="white"/>
       <path d="M23 -27 0 0 10 10Z" fill="#b2ceff"/>
       <circle r="5" fill="#0b1864" stroke="white" stroke-width="2"/></g></g>`,
      arrows,
      `      <g transform="translate(114 94)"><g class="turn">
      <path fill="${rim}" stroke="#fff" d="M-18 -18 A26 26 0 1 1 -25 8L-17 5A18 18 0 1 0 -12 -13L-8 -10 -26 -5 -28 -26Z"/>
      </g></g>`+jewel(114,94,6)
     ][n]
     const sweep=n===0||n===2
     const cx=n===1?93:114
     const beams=`<g class="beam" opacity="0" clip-path="url(#${k}inside)">
      <path d="${contour}" fill="none" stroke="url(#${k}wash)" stroke-width="32" filter="url(#${k}diffuse)"/>
      <path d="${contour}" fill="none" stroke="url(#${k}wash)" stroke-width="3.2" stroke-linejoin="round"/>
     </g>`
     const button=make('button','cutKey')
     button.setAttribute('aria-label','Animate '+title)
     button.style.setProperty('--lit',color)
     button.innerHTML=`<svg viewBox="0 0 420 180" aria-hidden="true">
     <defs>
     <filter id="${k}silk"><feGaussianBlur stdDeviation="1.8"/></filter><clipPath id="${k}inside"><path d="${contour}"/></clipPath>
     <filter id="${k}diffuse" x="-25%" y="-65%" width="150%" height="230%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="6"/></filter>
     <radialGradient id="${k}wash" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1">
       <stop stop-color="#efffff" stop-opacity=".87"/><stop offset=".36" stop-color="#bcf3ff" stop-opacity=".62"/><stop offset=".73" stop-color="${color}" stop-opacity=".26"/><stop offset="1" stop-color="${color}" stop-opacity="0"/>
     </radialGradient>
     <linearGradient id="${k}rim" x2=".23" y2="1"><stop stop-color="#fff"/><stop offset=".13" stop-color="${color}"/><stop offset=".31" stop-color="#f9fdff"/><stop offset=".49" stop-color="${deep}"/><stop offset=".68" stop-color="${color}"/><stop offset=".88" stop-color="white"/><stop offset="1" stop-color="${deep}"/></linearGradient>
     <radialGradient id="${k}light"><stop stop-color="#fff"/><stop offset=".14" stop-color="${color}"/><stop offset=".52" stop-color="${deep}" stop-opacity=".52"/><stop offset="1" stop-color="${deep}" stop-opacity="0"/></radialGradient>
     </defs>
     <image href="media/room/lens${n}.png?v=quiet3" width="420" height="180"/>
     <g clip-path="url(#${k}inside)"><g class="reflected" filter="url(#${k}silk)" fill="#9bdfff"><path opacity=".15" d="M79 26h35L25 159H5zM288 29h14l-92 120h-7zM340 37h46l-78 112h-18z"/><path opacity=".085" d="M130 36h7L52 148H38zM272 33h5l-90 121h-16z"/></g></g>
     ${beams}
     <text x="${[174,244,187,248][n]}" y="${[104,104,103,104][n]}" fill="#f5fbff" text-anchor="middle">${title}</text>
      ${n<2?'<g transform="translate('+(n===0?4:-10)+' 0)">'+art+'</g>':art}</svg>`
     grid.append(button)
     const wash=$('#'+k+'wash',button),beam=$('.beam',button)
     let frame
     function animate(){
      cancelAnimationFrame(frame)
      beam.setAttribute("opacity",0)
      button.getAnimations({subtree:true}).forEach(a=>{if(a.animationName!=="routeLight")a.cancel()})
      if(quiet.matches){flash(button,[{opacity:.65},{opacity:1}],220);return}
      const part=s=>$(s,button)
      flash(part('svg'),{transform:['scale(1)','scale(.967)','scale(1.015)','scale(1)'],offset:[0,.2,.62,1]},440)
      if(n===0)flash(part('.launch'),{transform:['translateX(0)','translateX(-4px)','translateX(6px)','translateX(0)'],filter:['drop-shadow(0 0 6px #20dcff)','drop-shadow(0 0 3px #20dcff)','drop-shadow(0 0 8px #39dfff) brightness(1.09)','drop-shadow(0 0 6px #20dcff)']},850,490)
      if(n===1)flash(part('.needle'),{transform:['rotate(0)','rotate(-18deg)','rotate(373deg)','rotate(357deg)','rotate(360deg)'],offset:[0,.15,.72,.88,1]},1240).effect.updateTiming({easing:'linear'})
      if(n===2)all('.blade',button).forEach((el,i)=>flash(el,{transform:['translateX(0)','translateX(-3px)','translateX(9px)','translateX(0)'],filter:['brightness(1)','brightness(1)','brightness(1.13)','brightness(1)']},450,740+i*145))
      if(n===2)all('.blade',button).forEach((el,i)=>all('.tipLight',el).forEach(t=>flash(t,{opacity:[0,.26,0]},735,769+i*155)))
      if(n===3)flash(part('.turn'),{transform:['rotate(0)','rotate(-360deg)']},1070,130).effect.updateTiming({easing:'linear'})
      let time=0,prev=performance.now()
      function light(now){
       time+=Math.max(0,now-prev)*(slow?.5:1);prev=now
       const t=Math.min(1,time/[1480,1600,1430,1620][n])
       const ease=x=>x*x*(3-2*x)
       const u=ease(t)
       const angle=(n===1?-1.25+.99*u:-.75-2*u)*Math.PI
       const x=sweep?42+u*(n===0?303:267):cx+49*Math.cos(angle)
       const y=sweep?94:94+49*Math.sin(angle)
       wash.setAttribute('gradientTransform','translate('+x+' '+y+') scale('+(sweep?'80 114':'56 56')+')')
       beam.setAttribute('opacity',.58*ease(Math.min(1,t/.32,(1-t)/.43)))
       if(t<1)frame=requestAnimationFrame(light)
      }
      frame=requestAnimationFrame(light)
     }
     button.onclick=animate
     list.push(animate)
    }
    keys.forEach((title,i)=>design(i,title))
    speed.setAttribute('aria-pressed','false')
    speed.onclick=()=>{slow=!slow;speed.setAttribute('aria-pressed',slow);grid.getAnimations({subtree:true}).forEach(a=>a.updatePlaybackRate(slow?.5:1))}
    run.onclick=()=>list.forEach(play=>play())
    const original=make('button','sourceNext','Watch all four in Unity ↗')
    original.onclick=()=>enlarge(null,'journey',slow)
    group.append(original)
    continue
   }
   if(cards.some(c=>c.video)){bar.append(halt,rate);$('.groupHead',group).append(bar)}
   refresh()
  }
 }
 all('[data-scene]').forEach(b=>b.onclick=()=>enlarge(null,b.dataset.scene,false))
 all('[data-cue]').forEach(a=>a.onclick=e=>{
  e.preventDefault()
  $('#motion').scrollIntoView({behavior:'instant'})
  all('.beats>button')[Number(a.dataset.cue)].click()
 })
})()

;(()=>{
 const frame=document.querySelector('.citadelFrame img')
 const options=[...document.querySelectorAll('.lookAt button')]
 const notes=[
 'I placed the cubes at opposite ends of a diagonal. The three diamonds lead the eye from one starting corner to the other.',
 'I let Orange fill the entire tile while a narrow white edge separates adjacent squares. You can count the painted sides around a diamond even when the colors touch.',
 'I gave the diamond two sharp tips, Lock a curved arch and Snow six branches. Even in a tight cluster, each has a distinct outline.',
 'The double arrows feed a narrow crossing. Follow the line toward Orange and you pass the middle diamond, leaving the lower one behind.'
 ]
 const board=frame.parentElement
 const shapes=board.querySelector('.shapeStudy')
 const switchView=shapes.querySelector('button')
 function showCluster(on){
  board.classList.toggle('onBoard',on)
  switchView.textContent=on?'Isolate shapes':'Show on board'
  switchView.setAttribute('aria-pressed',String(on))
 }
 switchView.onclick=()=>showCluster(!board.classList.contains('onBoard'))
 function focus(i){
  shapes.hidden=i!==2
  showCluster(false)
  board.classList.toggle('pathVisible',i===3)
  frame.alt=i===3?'Route from the double arrows across the narrow bridge by the central diamond toward Orange.':'Blue and Orange on opposite sides of the three diamonds in Original Citadel.'
  if(i===3)for(const animation of board.querySelector('.pathStudy').getAnimations({subtree:true})){animation.currentTime=0;animation.play()}
  options.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  frame.style.transformOrigin=options[i].dataset.origin
  frame.style.transform='scale('+options[i].dataset.focus+')'
  document.querySelector('#boardReading').textContent=notes[i]
 }
 options.forEach((b,i)=>b.onclick=()=>focus(i))
 focus(0)
})()
