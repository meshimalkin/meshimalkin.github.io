(()=>{
 const root=document.querySelector('#powers'),q=s=>root.querySelector(s)
 const snow='<svg viewBox="-30 -30 60 60" fill="none" stroke="currentColor" stroke-width="3.3" stroke-linecap="round">'+Array.from({length:6},(_,i)=>'<path transform="rotate('+60*i+')" d="M0 0V-26M-7 -20L0 -14L7 -20"/>').join('')+'</svg>'
 const powers=[
 ['Shield','shield-violet','Protect a tile for 3 turns','Tap a blue tile to protect it.','A heavier landing hints at the shield’s weight. After I choose a blue tile, the dome shows where protection lasts for three turns.'],
 ['Double','double-charged','Two jumps in one turn','Choose the first of two jumps.','I repeated the arrow to suggest a second move. The charge is spent on the first jump, and the prompt keeps the extra jump visible.'],
 ['Lock','lock-violet','Block a tile for both players','Choose an open tile to block.','The violet lock stays on the tile. Both players lose that route for the rest of the duel.'],
 ['Snow','','Freeze your next 3 tracks','Tap a tile to make an icy jump.','Before activation, 1 means a stored power. After activation, 3 counts down the jumps that leave a frozen track.']
 ]
 const home=q('#powerText').textContent, reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const stock=[0,0,0,0],path=[0,0,0,0],tiles=[],slots=[]
 let active=-1,left=0,busy=false,round=0,at=-1
 const glyph=i=>i===3?snow:'<img alt="" draggable="false" src="models/'+powers[i][1]+'.png">'
 const note=(step,line)=>{q('#phase').textContent=step;q('#instruction').textContent=line}
 function describe(i){
  q('#powerTitle').textContent=i<0?'Symbol design':powers[i][0]+'  /  Interaction'
  q('#powerText').textContent=i<0?home:powers[i][4]
 }
 function draw(){
  powers.forEach(([name,file,label],i)=>{
   const b=tiles[i],slot=slots[i],on=stock[i]||active===i&&i===3
   const count=active===3&&i===3?left:stock[i]
   const caption=active===3&&i===3?'Active · jumps left':i===3&&on?'Tap to activate':label
   const target=active>=0&&path[i]!==3&&(active!==2||!path[i])&&(active!==0||!path[i])&&(active!==1&&active!==3||at!==i)
   b.className='island kind'+i+(target?' target':'')+((active===0&&target)||path[i]&&path[i]!==3?' blue':'')
   b.disabled=busy||(active<0?!!stock[i]||!!path[i]:!target)
   b.setAttribute('aria-label',active<0?'Collect '+name:'Use '+powers[active][0]+' on tile '+(i+1))
   b.innerHTML='<span class="slab"></span>'+(path[i]===3?'<span class="seal">'+glyph(2)+'</span>':path[i]===1?'<span class="dome"></span>':path[i]===4?'<span class="ice">'+snow+'</span>':'')+(active<0&&!stock[i]&&!path[i]?'<span class="token">'+glyph(i)+'</span>':'')
   slot.className='socket'+(on?' loaded':'')+(active===i?' selected':'')
   slot.disabled=busy||!stock[i]||active>=0
   slot.setAttribute('aria-label',name+' · '+count+' · '+caption)
   slot.innerHTML='<span class="hex"><img alt="" src="media/hud/'+(i===3?'Hex':(on?'Ready':'Empty')+(i+1))+'.png">'+(i===3?snow:'')+'<b>'+count+'</b></span><strong>'+name+'</strong><span>'+caption+'</span>'
  })
 }
 function animate(el,frames,duration){
  return el.animate(frames,{duration:reduced.matches?1:duration,fill:'forwards',easing:'linear'}).finished.catch(()=>{})
 }
 function burst(i,el){
  const r=el.getBoundingClientRect(),s=q('.tableau').getBoundingClientRect()
  const fx=document.createElement('i');fx.className='ring fx'+i;fx.style.left=r.left+r.width/2-s.left+'px';fx.style.top=r.top+r.height/2-s.top+'px'
  q('.tableau').append(fx)
  animate(fx,[{transform:'translate(-50%,-50%) scale(.4)',opacity:1},{transform:'translate(-50%,-50%) scale(1.65)',opacity:0}],i===0?520:400).then(()=>fx.remove())
 }
 async function collect(i){
  const token=tiles[i].querySelector('.token'),dest=slots[i].querySelector('.hex')
  if(!token)return
  const id=++round;path.fill(0);busy=true;describe(i);note('01   /   Collect',powers[i][0]+' is heading to your hand.')
  const a=token.getBoundingClientRect(),b=dest.getBoundingClientRect(),r=q('.tableau').getBoundingClientRect()
  const x=a.left+a.width/2-r.left,y=a.top+a.height/2-r.top,dy=b.top+b.height/2-r.top-y,dx=b.left+b.width/2-r.left-x
  token.style.visibility='hidden'
  const fx=document.createElement('div');fx.className='flier fx'+i;fx.innerHTML=glyph(i);fx.style.left=x+'px';fx.style.top=y+'px';q('.tableau').append(fx)
  const duration=[895,650,790,890][i],dir=i<2?1:-1
  const lift=Math.min(55,r.width*.078)*[.75,1,1.03,1.12][i]
  const width=Math.min(85,r.width*.125)*[.78,.94,1,.9][i]
  const smooth=t=>t*t*(3-2*t)
  const peak=[1.29,1.36,1.44,1.34][i]
  const points=[]
  const frames=Array.from({length:81},(_,j)=>{
   const t=j/80,prep=Math.min(1,t/.1),pop=smooth(Math.min(1,Math.max(0,(t-.1)/.21)))
   const u=Math.max(0,(t-.31)/.69),v=u*u*(1.55-.55*u)
   const tx=dx*v+dir*width*Math.sin(Math.PI*(.64*u+.36*v))
   const ty=(1-pop)*prep*6-lift*pop*(1-v)+dy*v
   const scale=1-.16*prep+(peak-.84)*pop-(peak-.48)*Math.pow(u,1.65)
   points.push([x+tx,y+ty])
   const surface=(i===1||i===3)?1-pop:0
   return {transform:'translate(-50%,-50%) translate('+tx+'px,'+ty+'px) scale('+scale+','+scale*(1-.39*surface)+') rotate('+(-30*surface)+'deg)',filter:'brightness('+(1+.57*Math.sin(pop*Math.PI)+.36*u)+') drop-shadow(0 0 '+(8+9*pop)+'px currentColor)'}
  })
  if(!reduced.matches){
   const trail=document.createElementNS('http://www.w3.org/2000/svg','svg')
   trail.setAttribute('class','ribbon fx'+i)
   trail.setAttribute('viewBox','0 0 '+r.width+' '+r.height)
   q('.tableau').append(trail)
   // Trace the same samples as the icon, keeping the luminous head behind its centre.
   const dist=[0]
   points.slice(1).forEach(([xx,yy],k)=>dist.push(dist[k]+Math.hypot(xx-points[k][0],yy-points[k][1])))
   const total=dist[80]
   for(const layer of [0,1]){
    const path=document.createElementNS(trail.namespaceURI,'path')
    path.setAttribute('d','M'+points.map(pt=>pt.join(',')).join(' L'))
    path.setAttribute('stroke',layer?'#f4ffff':'currentColor')
    path.setAttribute('stroke-width',layer?1.5:i===0?11:6)
    if(i===1)path.setAttribute('transform','translate('+(layer?4:-4)+' 0)')
    trail.append(path)
    const keys=Array.from({length:99},(_,j)=>{
     const end=dist[Math.min(80,j)],start=dist[Math.max(0,j-18)]
     return {strokeDasharray:(end-start)+'px '+(total+10)+'px',strokeDashoffset:-start+'px',opacity:Math.min(1,Math.max(0,(j-23)/14),(98-j)/18)*(layer?.88:.7)}
    })
    path.animate(keys,{duration:duration*98/80,fill:'both'}).finished.then(()=>trail.remove())
   }
   for(let j=29;j<80;j+=i===3?6:9){
    const dot=document.createElement('i');dot.className='spark fx'+i;dot.style.left=points[j][0]+'px';dot.style.top=points[j][1]+'px'
    if(i===3)dot.innerHTML=snow
    q('.tableau').append(dot)
    const drift=(j%2?-1:1)*(i===3?16:6)
    dot.animate([{transform:'scale(.2)',opacity:0},{transform:'scale(.86)',opacity:.98,offset:.28},{transform:'translate('+drift+'px,15px) scale(.12)',opacity:0}],{delay:j*duration/80,duration:i===3?510:260}).finished.then(()=>dot.remove())
   }
   animate(tiles[i].querySelector('.slab'),[{filter:'brightness(1)'},{filter:'brightness(1.85)',offset:.32},{filter:'brightness(1)'}],430)
   dest.animate([{scale:'1'},{scale:'.86',filter:'brightness(1.5)'}],{delay:duration*.84,duration:duration*.16,fill:'forwards'})
  }
  await animate(fx,frames,duration);fx.remove();if(id!==round)return
  stock[i]=1;busy=false;draw()
  const hex=slots[i].querySelector('.hex');burst(i,hex)
  animate(hex,[{scale:'.86',filter:'brightness(1.72)'},{scale:i===0?'1.07':'1.18',filter:'brightness(1.28)',offset:.38},{scale:'.98',offset:.72},{scale:'1',filter:'brightness(1)'}],i===0?440:340)
  animate(hex.querySelector('b'),[{scale:'.2'},{scale:'1.25',offset:.6},{scale:'1'}],350)
  if(i===2)animate(hex.querySelector('img'),[{translate:'0 -5%'},{translate:'0 4%',offset:.35},{translate:'0 0'}],230)
  note('02   /   Ready','Tap '+powers[i][0]+' below to use it.')
 }
 function activate(i){
  if(busy||active>=0||!stock[i])return
  round++;path.fill(0);active=i;left=[1,2,1,3][i];at=-1;describe(i)
  if(i===3)stock[i]=0
  note('03   /   '+powers[i][0],powers[i][3]);draw();burst(i,slots[i].querySelector('.hex'))
 }
 function use(n){
  const i=active,from=at
  stock[i]=0;left--;at=n;path[n]=[1,2,3,4][i]
  if(!left){
   active=-1
   note('04   /   '+powers[i][0],['Shielded for three turns.','Two jumps in one turn.','Blocked for both players.','Three frozen tracks.'][i])
  }else note('03   /   '+powers[i][0],i===1?'One more jump. Tap another tile.':left+(left===1?' icy jump left.':' icy jumps left.'))
  draw();burst(i,tiles[n])
  if(i===1||i===3){
   const pawn=document.createElement('span');pawn.className='pawn';tiles[n].append(pawn)
   const x=(from<0?0:from-n)*tiles[n].offsetWidth
   animate(pawn,[{transform:'translateX('+x+'px) scale(1.07,.9)'},{transform:'translate('+x*.52+'px,-55%) scale(.96,1.08)',offset:.43},{transform:'scale(1.06,.92)',offset:.83},{transform:'scale(1)'}],320)
  }
  if(!left){const id=++round;setTimeout(()=>{if(round===id&&active<0&&!busy){path.fill(0);draw();note("01   /   Collect","Try another symbol or use a stored power.")}},2050)}
 }
 powers.forEach((p,i)=>{
  const b=document.createElement('button'),slot=document.createElement('button')
  q('.rack').append(b);q('.inventory').append(slot);tiles.push(b);slots.push(slot)
  b.onclick=()=>{if(!busy)active<0?collect(i):use(i)}
  slot.onclick=()=>activate(i)
 })
 function reset(){
  round++;busy=false;active=-1;stock.fill(0);path.fill(0);at=-1
  root.querySelectorAll('.flier,.spark,.ring,.ribbon').forEach(e=>e.remove())
  note('01   /   Collect','Tap a symbol on the glass.');describe(-1);draw()
 }
 q('#again').onclick=reset;reset()
})()
