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
  const duration=[900,650,780,860][i],dir=i<2?1:-1
  const frames=Array.from({length:41},(_,j)=>{
   const t=j/40,u=Math.max(0,(t-.23)/.77),v=u*u
   const tx=dx*v+dir*Math.sin(Math.PI*u)*Math.min(60,r.width*.09),ty=dy*v-Math.sin(Math.PI*t)*32
   const scale=1+.29*Math.sin(Math.min(t/.4,1)*Math.PI)-.62*v
   return {transform:'translate(-50%,-50%) translate('+tx+'px,'+ty+'px) scale('+scale+')'}
  })
  if(!reduced.matches)for(let j=9;j<40;j+=2){
   const dot=document.createElement('i');dot.className='spark fx'+i;dot.style.left=x+'px';dot.style.top=y+'px'
   if(i===3)dot.innerHTML=snow
   q('.tableau').append(dot)
   dot.animate([{...frames[j],opacity:.94},{transform:frames[j].transform+' translateY(14px) scale(.1)',opacity:0}],{delay:j*duration/40,duration:i===3?400:210}).finished.then(()=>dot.remove())
  }
  await animate(fx,frames,duration);fx.remove();if(id!==round)return
  stock[i]=1;busy=false;draw()
  const hex=slots[i].querySelector('.hex');burst(i,hex)
  animate(hex,[{scale:'.86'},{scale:i===0?'1.07':'1.17'},{scale:'1'}],320)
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
  root.querySelectorAll('.flier,.spark,.ring').forEach(e=>e.remove())
  note('01   /   Collect','Tap a symbol on the glass.');describe(-1);draw()
 }
 q('#again').onclick=reset;reset()
})()
