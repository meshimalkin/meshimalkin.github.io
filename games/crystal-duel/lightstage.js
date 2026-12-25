(()=>{
 const tau=Math.PI*2,clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-(1-clamp(x))**3
 const sin=Math.sin,cos=Math.cos,frac=x=>x-Math.floor(x),rand=i=>frac(sin(73.17*i+3.27)*4936.15)
 const colors=[['#9564ff','#ddaaff'],['#198aff','#52ffff'],['#922fff','#ea98ff'],['#397fff','#98faff']]
 const files=['shield-violet','double-charged','lock-violet']
 const icons=files.map(f=>{const img=new Image();img.src='models/'+f+'.png';return img})
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function paint(canvas,i,t,withIcon,mini=false){
  const c=canvas.getContext('2d'),size=canvas.width
  c.setTransform(size/600,0,0,size/600,size/2,size/2);c.clearRect(-300,-300,600,600)
  const [blue,ice]=colors[i],white='#f4ffff',rise=ease((t-.12)/.28)
  const hot=Math.exp(-(((t-.31)/.083)**2)),fade=1-ease((t-.66)/.34)
  const power=ease((t-.12)/.19)*fade
  const line=(points,color,w=1,alpha=1)=>{
   if(alpha<=.001)return
   c.globalAlpha=clamp(alpha);c.strokeStyle=color;c.lineWidth=w;c.beginPath()
   points.forEach(([x,y],k)=>k?c.lineTo(x,y):c.moveTo(x,y));c.stroke()
  }
  function haze(x,y,r,color,a,h=r){
   if(a<.002||r<=0||h<=0)return
   c.save();c.translate(x,y);c.scale(r,h)
   const g=c.createRadialGradient(0,0,0,0,0,1)
   g.addColorStop(0,color);g.addColorStop(.26,color+'8c');g.addColorStop(1,color+'00')
   c.globalAlpha=clamp(a);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  function star(x,y,r,a){
   if(a<=0||r<.2)return
   haze(x,y,r*2,ice,a*.55)
   c.globalAlpha=clamp(a);c.fillStyle=white;c.beginPath()
   for(let n=0;n<8;n++){
    const m=n%2?.145:1
    c.lineTo(x+cos(n*tau/8)*r*m,y+sin(n*tau/8)*r*m*1.26)
   }
   c.closePath();c.fill()
  }
  function ring(r,depth,y,a,start=0,span=tau,w=1){
   if(r<1||a<.003)return
   c.beginPath();c.ellipse(0,y,r,r*depth,0,start,start+span)
   for(const [col,weight,o] of [[blue,9,.19],[ice,3,.49],[white,1,.95]]){
    c.globalAlpha=clamp(a*o);c.strokeStyle=col;c.lineWidth=w*weight;c.stroke()
   }
  }
  function flake(r,amount,alpha,width){
   for(let n=0;n<6;n++){
    c.rotate(tau/6)
    for(const [col,w,o] of [[blue,4,.26],[ice,1.7,.78],[white,.62,1]]){
     line([[0,0],[0,-r*amount]],col,w*width,alpha*o)
     for(const k of [.4,.66,.8]){
      const branch=Math.min(r*(1-k)*.6,r*Math.max(0,amount-k))
      for(const sign of [-1,1])line([[0,-k*r],[sign*branch,-k*r-branch]],col,w*width*.75,alpha*o)
     }
    }
   }
  }
  c.lineCap='round';c.lineJoin='round';c.globalCompositeOperation='lighter'
  if(!mini)haze(0,0,264,blue,.18)
  haze(0,0,205,blue,power*.72);haze(0,0,134,ice,hot*.67)
  if(!mini){
   // Light fans share the same vanishing point as the chips.
   c.save()
   for(let k=0;k<24;k++){
    c.rotate(tau/24)
    const radius=76+rise*(70+rand(k)*105),w=rand(k+15)*17+3
    const g=c.createLinearGradient(0,-40,0,-radius)
    g.addColorStop(0,ice);g.addColorStop(1,blue+'00')
    c.globalAlpha=power*(.035+.085*rand(k+37)+hot*.105)
    c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(-w,-radius);c.lineTo(w,-radius);c.fill()
   }
   c.restore()
  }
  // A contraction before the common contact frame.
  if(t<.31)ring(120*(1-ease(t/.31))+50,.74,0,sin(Math.PI*t/.31)*.65)
  const u=ease((t-.26)/.41)
  if(i===0){
   // The pressure wave travels horizontally. The dome grows up from the rim.
   const y=mini?25:55,r=163*u
   ring(220*u,.25,y,power*.88,0,tau,1.6)
   ring(181*ease((t-.32)/.47),.24,y+7,power*.65)
   if(r>1){
    const g=c.createRadialGradient(0,y,0,0,y,r)
    g.addColorStop(0,'#27109000');g.addColorStop(.78,'#6947ff39');g.addColorStop(1,'#ccaaffaf')
    c.globalAlpha=power*.75;c.fillStyle=g;c.beginPath();c.arc(0,y,r,Math.PI,tau);c.fill()
    ring(r,1,y,power,Math.PI,Math.PI,1.5)
    for(let m=-3;m<=3;m++){
     const path=[]
     for(let j=0;j<=24;j++)path.push([r*sin(m*.4)*sin(j*Math.PI/48),y-r*cos(j*Math.PI/48)])
     line(path,ice,1,power*.42)
    }
    for(let m=1;m<5;m++)ring(r*sin(m*.315),.14,y-r*cos(m*.315),power*.36,0,Math.PI,.75)
    ring(r,.14,y,power)
    star(r*cos(3.4+u),y+r*sin(3.4+u),13,power)
   }
  }else if(i===1){
   c.save();c.rotate(-.17)
   for(let n=0;n<(mini?12:32);n++){
    const v=clamp((t-.16-rand(n)*.24)/.48),x=-240+465*v,y=(rand(111+n)-.5)*175
    const a=sin(Math.PI*v)*power,len=(35+95*rand(51+n))*sin(Math.PI*v)
    line([[x-len*.55,y],[x+len*.45,y]],blue,6,a*.36)
    line([[x-len*.55,y],[x+len*.45,y]],ice,.7+rand(n)*1.4,a)
   }
   for(let n=0;n<2;n++){
    const v=clamp((t-.21-.095*n)/.47),x=-142+302*ease(v)
    const pts=[[x-53,-76],[x+18,0],[x-53,76]],a=sin(Math.PI*v)
    line(pts,blue,24,a*.25);line(pts,ice,7,a*.66);line(pts,white,2,a)
    star(x+18,0,14,a)
   }
   c.restore()
  }else if(i===2){
   const squeeze=ease((t-.045)/.265)
   for(let n=0;n<6;n++){
    c.save();c.rotate(tau*n/6)
    const d=205-106*squeeze+10*u,pts=[[-52,-d+27],[0,-d],[52,-d+27]]
    const a=ease(t/.17)*fade
    line(pts,blue,14,a*.27);line(pts,ice,4,a*.8);line(pts,white,1.4,a)
    line([[-24,-d-4],[0,-d-17],[24,-d-4]],ice,1,a*.82)
    star(0,-d-17,6+hot*10,a);c.restore()
   }
   ring(94+101*u,1,0,power*.64,-2.75+t,1.56)
   ring(94+101*u,1,0,power*.64,.39+t,1.56)
   haze(0,4,247,ice,power*.8,3+hot*6)
  }else{
   c.save();c.rotate(.25*t);flake(176,u,power,2.8)
   for(let n=0;n<6;n++){
    c.rotate(tau/6);star(0,-176*u,10,power)
    c.save();c.rotate(tau/12);line([[0,-54],[0,-132*u]],ice,1,power*.66)
    star(0,-132*u,5,power);c.restore()
   }
   c.restore();ring(145*u,1,0,power*.31)
  }
  // Seeded paths keep scrubbing deterministic. Each power shares a cut-glass sparkle.
  for(let n=1;n<=(mini?28:82);n++){
   const p=clamp((t-.23-rand(n)*.17)/(.39+.23*rand(n+16)))
   const a=sin(p*Math.PI)**.75
   if(a<.01)continue
   const theta=rand(n+89)*tau,dist=(60+ease(p)*(30+163*rand(n+64)))
   let x=cos(theta)*dist,y=sin(theta)*dist
   if(i===0)y=y*.52+30-68*sin(p*Math.PI)
   if(i===1){x=420*p-210;y=y*.47-x*.17}
   if(i===3)y+=p*33
   if(n%6===0)star(x,y,3+8*rand(n+8),a)
   else{
    const len=(1+rand(n+81)*10)*(1-p)
    line([[x,y],[x-(i===1?2:cos(theta))*len,y-(i===1?-.3:sin(theta))*len]],n%2?ice:white,1+rand(n)*1.7,a)
   }
  }
  if(withIcon){
   const hit=clamp((t-.30)/.7)
   const s=1-.15*sin(Math.PI*clamp(t/.14))+.3*sin(Math.PI*clamp((t-.14)/.2))+.13*sin(hit*13)*Math.exp(-hit*4)
   const dx=i===1?(-50*sin(Math.PI*clamp(t/.32))+78*sin(13*hit)*Math.exp(-hit*5)):0
   const dy=i===0?-41*sin(Math.PI*clamp(t/.31))+24*sin(13*hit)*Math.exp(-hit*5):i===3?-16*sin(Math.PI*t):0
   c.save();c.translate(dx,dy);c.scale(s,s)
   haze(0,0,105,blue,.7)
   c.globalCompositeOperation='source-over';c.globalAlpha=1
   if(i===3)flake(64,1,1,5)
   else if(icons[i].naturalWidth){
    c.drawImage(icons[i],-81,-81,162,162)
    const shift=clamp((t-.22)/.39)
    if(shift>0&&shift<1){
     const x=-120+240*shift
     c.save();c.beginPath();c.moveTo(x+18,-82);c.lineTo(x+46,-82);c.lineTo(x-18,82);c.lineTo(x-46,82);c.closePath();c.clip()
     c.globalAlpha=.44*sin(shift*Math.PI);c.globalCompositeOperation='lighter'
     c.drawImage(icons[i],-81,-81,162,162);c.restore()
    }
   }
   c.globalCompositeOperation='lighter'
   star(35,-42,hot*22+5,.68+hot)
   haze(0,0,155,ice,.44*hot,6);c.restore()
  }
  c.globalAlpha=1
 }
 const panel=document.querySelector('#vfx'),q=s=>panel.querySelector(s),cv=q('canvas')
 const names=['Shield','Double','Lock','Snow'],lengths=[1980,1410,1690,2300]
 const captions=['I dropped the shield into a low wave. The rim of light spreads first, then the glass canopy rises over it.','I split the trail into two quick sweeps. The second arrow catches the first just as its light starts to fade.','Six pieces snap inward at once. A thin flash across the middle marks the instant the lock closes.','I grew six branches from one point. The tips light up last, leaving a few loose crystals to drift down.']
 const buttons=[...panel.querySelectorAll('#cues button')],bar=q('#fxTime'),play=q('#togglePass'),solo=q('#isolate')
 let index=0,time=.52,iconsOn=true,raf=0,slow=false,prev=0,seen=false
 function draw(){
  paint(cv,index,time,iconsOn)
  bar.value=Math.round(time*1000)
  q('#fxClock').textContent=(time*lengths[index]/1000).toFixed(2)+' s'
 }
 function pause(){cancelAnimationFrame(raf);raf=0;play.textContent=time>=1?'Replay':'Play'}
 function tick(now){
  time=Math.min(1,time+Math.min(70,now-prev)/lengths[index]*(slow?.5:1));prev=now;draw()
  if(time>=1){pause();if(!iconsOn){time=.52;draw()}return}
  raf=requestAnimationFrame(tick)
 }
 function run(){seen=true;pause();if(time>=1)time=0;prev=performance.now();play.textContent='Pause';raf=requestAnimationFrame(tick)}
 function select(n,start){
  pause();index=n;time=.52
  buttons.forEach((b,k)=>b.setAttribute('aria-pressed',k===n))
  q('#effectName').textContent=['Shield  /  Weight','Double  /  Speed','Lock  /  Tension','Snow  /  Drift'][n]
  cv.setAttribute('aria-label',names[n]+' light effect')
  q('#effectNote').textContent=captions[n];draw()
  if(start&&!reduced.matches){time=0;run()}
 }
 buttons.forEach((b,n)=>b.onclick=()=>select(n,true))
 bar.oninput=()=>{seen=true;pause();time=bar.value/1000;draw()}
 solo.onclick=()=>{iconsOn=!iconsOn;solo.setAttribute('aria-pressed',!iconsOn);select(index,true)}
 q('#fxSlow').onclick=e=>{slow=!slow;e.currentTarget.setAttribute('aria-pressed',slow)}
 play.onclick=()=>{if(raf)pause();else{if(time===.52)time=0;run()}}
 icons.forEach(icon=>icon.onload=draw)
 select(0,false)
 new IntersectionObserver(([e])=>{
  if(e.intersectionRatio>.6&&!seen&&!reduced.matches){time=0;run()}
  else if(!e.isIntersecting&&raf){pause();time=.52;draw()}
 },{threshold:[0,.65]}).observe(cv)
 window.powerImpact=(i,el)=>{
  if(reduced.matches)return
  const host=el.closest('.tableau'),base=host.getBoundingClientRect(),r=el.getBoundingClientRect()
  const fx=document.createElement('canvas');fx.className='powerImpact';fx.width=fx.height=480
  const size=Math.min(318,Math.max(125,r.width*2.45))
  Object.assign(fx.style,{left:r.x+r.width/2-base.x+'px',top:r.y+r.height/2-base.y+'px',width:size+'px',height:size+'px'})
  host.append(fx)
  const start=performance.now()
  function update(now){
   if(!fx.isConnected)return
   const t=.17+(now-start)/(lengths[i]*.52)
   if(t>=1)return fx.remove()
   paint(fx,i,t,false,true);requestAnimationFrame(update)
  }
  requestAnimationFrame(update)
 }
})()
