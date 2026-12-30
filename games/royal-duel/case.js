const $=id=>document.getElementById(id),names=['Gorilla King','Little Devil','Lucy','Wind Monkey'],colors=['#8433ea','#e73248','#ba2bde','#018f94'],actions=['idle','atk','hit','heal','block','win','lose'],labels=['Idle','Attack','Hit','Heal','Blocked','Win','Loss'];
const bios=[
['I exaggerated the jaw to give the King weight even when only his face fits on a reel.','Shield breaker','A shield cuts his damage in half. He breaks it in return.','Gorilla-King-Model'],
['I gave him a throne to make a tiny character feel powerful. The less effort he puts into an attack, the smugger he looks.','Hellfire','Burn costs the rival another 25 HP on each of the next two rolls unless shielded.','Prince-attack-v3'],
['I gave the spirit its own reactions so Lucy could share a joke even in idle.','Possession','After a hit, her spirit can turn a mismatched row into a pair.','lucy-sheet'],
['The fan doubles as a hiding place. I wanted the same prop to sell both confidence and panic.','Gale combo','A pair shuffles the board. Bringing in a third monkey adds 90 damage.','wind-sheet']];
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),cache=new Map();
let meta,choice=0,action=1,playing=!reduce.matches,elapsed=0,previous=0,onscreen=false,still=reduce.matches;
function image(k){if(!cache.has(k)){let im=new Image();im.src='play/'+k+'.webp';cache.set(k,im);if(cache.size>8)cache.delete(cache.keys().next().value)}return cache.get(k)}
function paint(c,k,t,cx,cy,scale,mirror=false){
 let im=image(k);if(!im.naturalWidth)return false;
 let [dur,seq]=meta[k];
 if(k==='1atk'){let f=t%dur,b=f-36;t=f<17?[54,54,54,52,52,51,51,49,49,46,46,43,43,0,0][Math.floor(f*15/17)]:f<23?0:f<26?23:f<29?26:f<31?29:b<13?31:b<19?40:b<25?43:b<30?46:b<35?49:b<41?51:b<48?52:54}
 let r=seq.findLast(x=>x[0]<=t%dur)||seq[0],id=+k[0],m=[209,705,715,201][id];
 c.save();c.translate(cx,cy);c.scale(mirror?-scale:scale,scale);c.drawImage(im,...r.slice(1,5),r[5]-m,r[6]-295,r[7],r[8]);c.restore();return true
}
async function cover(){
 const sprites=[image('0idle'),image('1idle')],toggle=$('idleToggle');
 const layers=Array.from(document.querySelectorAll('.opponent canvas'));
 let visible=false,paused=reduce.matches,request=0,start=0,last=[];
 function draw(time){
  if(!start)start=time;
  layers.forEach((layer,i)=>{
   const [duration,seq]=meta[i+'idle'];
   const f=((time-start)*.06)%(duration+(i?100:48));
   const cell=f>=duration?seq[0]:seq.findLast(row=>row[0]<=f)||seq[0];
   if(cell===last[i])return;
   const ctx=layer.getContext('2d');
   ctx.save();ctx.resetTransform();ctx.clearRect(0,0,layer.width,layer.height);ctx.restore();
   ctx.drawImage(sprites[i],...cell.slice(1,5),cell[5],cell[6],cell[7],cell[8]);
   layer.previousElementSibling.style.visibility='hidden';
   last[i]=cell;
  });
  request=requestAnimationFrame(draw)
 }
 function refresh(){
  cancelAnimationFrame(request);
  toggle.textContent=paused?'▶':'Ⅱ';
  toggle.setAttribute('aria-label',(paused?'Play':'Pause')+' character animation');
  if(visible&&!paused&&!document.hidden)request=requestAnimationFrame(draw)
 }
 await Promise.all(sprites.map(img=>img.decode()));
 layers.forEach((layer,i)=>{
   const f=meta[i+'idle'][1][0];
   layer.width=Math.ceil(f[7]);layer.height=Math.ceil(f[8]);
   layer.getContext('2d').translate(-f[5],-f[6])
 });
 toggle.hidden=false;
 toggle.onclick=()=>{paused=!paused;refresh()};
 reduce.addEventListener('change',()=>{paused=reduce.matches;refresh()});
 document.addEventListener('visibilitychange',refresh);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(document.querySelector('.arena'))
}
const hook=document.querySelector('.hook span');
function fitHook(){
 const el=hook.parentElement;
 const room=el.clientWidth-2*parseFloat(getComputedStyle(el).paddingLeft);
 hook.style.transform='scaleX('+Math.min(1,room/hook.offsetWidth)+')'
}
new ResizeObserver(fitHook).observe(hook.parentElement);
document.fonts.ready.then(fitHook);
const boardObserver=new IntersectionObserver(entries=>{
 let position=0;
 for(const e of entries)if(e.isIntersecting){e.target.style.setProperty('--delay',(position++*.105)+'s');e.target.classList.add('arrived');boardObserver.unobserve(e.target)}
},{threshold:.2});
document.querySelectorAll('.comparison').forEach(row=>boardObserver.observe(row));
function tab(parent,html,fn){let b=document.createElement('button');b.innerHTML=html;b.onclick=fn;$(parent).append(b)}
function mark(parent,index){[...$(parent).children].forEach((b,i)=>b.setAttribute('aria-pressed',i===index))}
function choose(i,a){
 choice=i;action=a;elapsed=0;mark('cast',i);mark('acts',a);$('studio').style.setProperty('--accent',colors[i]);$('name').textContent=names[i];$('personality').textContent=bios[i][0];$('skill').textContent=bios[i][1];$('power').textContent=bios[i][2];$('sheet').href='media/'+bios[i][3]+'.png';$('perform').setAttribute('aria-label',names[i]+' · '+labels[a]);image(i+actions[a]);image(i+'idle')
}
function step(now){
 let dt=Math.min(65,now-previous);previous=now;
 if(onscreen&&meta){
 let c=$('perform').getContext('2d'),k=choice+actions[action],duration=k==='1atk'?92:meta[k][0],repeat=[0,5,6].includes(action);
 if(image(k).naturalWidth){
 if(playing)elapsed+=dt*.06;
 let t=elapsed%(duration+(repeat?0:36));c.clearRect(0,0,960,768);
 if(t>=duration){k=choice+'idle';t=0}
 paint(c,k,t,480,342,[.99,.97,1.05,1.07][choice])}}
 requestAnimationFrame(step)
}
names.forEach((n,i)=>{let img='<img alt="" src="play/sym'+i+'.webp">';tab('cast',img+n,()=>choose(i,action));$('icons').insertAdjacentHTML('beforeend','<figure>'+img+'<figcaption>'+n+'</figcaption></figure>')});
labels.forEach((a,j)=>tab('acts',a,()=>choose(choice,j)))
function motion(){ $('motion').textContent=playing?'Pause':'Play';$('pause').textContent=still?'Play clips':'Pause clips'}
$('motion').onclick=()=>{playing=!playing;motion()};motion()
fetch('play/states.json').then(r=>r.json()).then(data=>{meta=data;cover();choose(0,1);requestAnimationFrame(step)})
new IntersectionObserver(([e])=>onscreen=e.isIntersecting).observe($('perform'))
$('scale').onclick=()=>{let tiny=$('icons').classList.toggle('tiny');$('scale').textContent=tiny?'Enlarge symbols':'See at 48 px'}
const samples=[
 [4,'Heal','#ff577a','A round silhouette keeps the heart distinct from the angular shield.'],
 [5,'Guard','#55c4ff','The gold edge separates the shield from the dark reels.'],
 [6,'Freeze','#a0faff','The gaps between the branches keep the snowflake readable at small sizes.'],
 [0,'Attack','#c684ff','I kept the crown and jaw oversized so the King still reads inside the frame.']
];
function icon117(i){return i===6?'media/snow.webp':'play/sym'+i+'.webp'}
function preview117(n){
 const [id,name,tint,note]=samples[n],board=$('sample117');
 board.style.setProperty('--tint',tint);board.innerHTML=[1,6,2,id,3,id,5,0,4].map((k,i)=>'<div class="'+([3,5].includes(i)?'chosen':'')+'"><img alt="" src="'+icon117(k)+'"></div>').join('');
 board.setAttribute('aria-label',name+' pair on the centre row');$('why117').textContent=note;mark('tools117',n)
}
samples.forEach(([id,title],n)=>tab('tools117','<img alt="" src="'+icon117(id)+'">'+title,()=>preview117(n)));preview117(0);
const seen=new Set(),sync=()=>seen.forEach(v=>{if(still||document.hidden)v.pause();else v.play().catch(()=>{})});
const observer=new IntersectionObserver(entries=>{for(let e of entries){let v=e.target.firstElementChild;if(e.intersectionRatio>.28)seen.add(v);else{seen.delete(v);v.pause()}}sync()},{threshold:[0,.3]});
document.querySelectorAll('.focus').forEach(d=>observer.observe(d));
$('pause').onclick=()=>{still=!still;sync();motion()};document.addEventListener('visibilitychange',sync)
reduce.onchange=()=>{still=reduce.matches;playing=!still;motion();sync()}
let movie=$('movie');
const symbolCuts=[
 [0,'Gorilla King',13.9,'I framed the jaw with broken rock so the King’s punch feels heavy before it lands.'],
 [1,'Little Devil',25.25,'I swept the flames around his cheeks to keep the grin visible.'],
 [2,'Lucy',41.9,'I kept Lucy’s white hair against deep purple so her profile stands out beside the King.'],
 [3,'Wind Monkey',56.2,'The curl of the wind echoes his beard and hints at the circular shuffle.'],
 [4,'Heal',20.55,'Little Devil already owns red. I added a white cross so the heart reads as healing at a glance.'],
 [5,'Guard',10.5,'A gold rim keeps the blue shield separate from the dark board.'],
 [6,'Freeze',32.9,'I spaced the branches apart so the snowflake stays open even while it spins.']
];
symbolCuts.forEach(([id,name,time,note],index)=>{
 tab('chapters','<img loading="lazy" alt="" src="'+icon117(id)+'">'+name,()=>{
  mark('chapters',index);
  $('symbolNote').textContent=note;
  movie.currentTime=time;
  movie.play().catch(()=>{});
  if(innerWidth<=760)movie.scrollIntoView({block:'center',behavior:'instant'});
 });
 $('chapters').lastElementChild.setAttribute('aria-controls','movie symbolNote')
});
if(location.hash==='#powers')$('studio').scrollIntoView()
// Reproduce Status115.shout114 in isolation from the board.
const atlas=new Image(),shouts=[...document.querySelectorAll('.shout')];
function ease(a,b,v){let t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
function stamp(canvas,row,f){
 const c=canvas.getContext('2d'),stop=[75,47,47,36][row];
 c.clearRect(0,0,1024,300);
 if(f>=stop)return;
 let rise=ease(0,6,f),end=ease(stop-8,stop,f),snap=2**(-(((f-6)*.32)**2)),span=[677,565,601,565][row],w=span*1.18,h=w/6,z=(.65+.35*rise+.095*snap)*(1-.26*end);
 c.save();c.globalAlpha=ease(0,2,f)*(1-end);c.translate(512,150+22*(1-rise)-17*end);c.transform(z,-.036*z,0,z*(1-.1*snap),0,0);
 c.drawImage(atlas,0,row*atlas.height/4,atlas.width,atlas.height/4,-w/2,-h/2,w,h);
 let x=((f-5)/15-.5)*w,grad=c.createLinearGradient(x-w*.09,0,x+w*.09,0);
 grad.addColorStop(0,'#fff0');grad.addColorStop(.5,'#fff9');grad.addColorStop(1,'#fff0');c.globalCompositeOperation='source-atop';c.fillStyle=grad;c.fillRect(-w/2,-h/2,w,h);c.globalCompositeOperation='source-over';
 let flash=2**(-(((f-9)*.125)**2));
 for(let sign of [-1,1]){
 let edge=w*[.91,.8,.67,.8][row]/2;
 for(let [dx,y,r] of [[18+flash*10,-7,(14+9*flash)*(sign<0?1:.85)],[41,16,10+4*flash]]){
 c.save();c.translate(sign*(edge+dx),y);
 for(let j=0;j<2;j++){c.fillStyle=j?'white':['#ffc628','#bf7dff','#20edff','#ff60cd'][row];c.beginPath();c.moveTo(-r,0);c.quadraticCurveTo(0,0,0,-r);c.quadraticCurveTo(0,0,r,0);c.quadraticCurveTo(0,0,0,r);c.quadraticCurveTo(0,0,-r,0);c.fill();r*=.58}c.restore()
 }}
 c.restore()
}
let clock=0,stampTime=0;
function updateStamps(now){
 if(!still&&!document.hidden)clock+=Math.min(60,now-stampTime)*.06;
 stampTime=now;
 shouts.forEach((canvas,i)=>{let r=canvas.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)stamp(canvas,i,still?23:clock%[79,51,51,40][i])});
 requestAnimationFrame(updateStamps)
}
atlas.onload=()=>requestAnimationFrame(updateStamps);atlas.src='media/type-atlas.png'
const gallery120=$('art120');
if(gallery120?.showModal){
 document.querySelectorAll('#acting figure a').forEach(link=>link.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  const preview=gallery120.querySelector('img');
  preview.src=link.href;preview.alt=link.querySelector('img').alt;
  gallery120.showModal();seen.forEach(v=>v.pause())
 }));
 gallery120.addEventListener('click',e=>{if(e.target===gallery120||e.target.tagName==='IMG')gallery120.close()});
 gallery120.addEventListener('close',sync)
}

;(()=>{
 const clips=[...document.querySelectorAll('.fx-stage video')], visible=new Set();
 let paused=reduce.matches,solo=false,slow=false;
 function refresh(){
  $('fxPause').textContent=paused?'Play':'Pause';
  clips.forEach(v=>{
   v.playbackRate=slow?.5:1;
   if(!paused&&visible.has(v))v.play().catch(()=>{});
   else v.pause();
  });
 }
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target);
  refresh();
 },{threshold:0});
 clips.forEach((v,i)=>{
  observer.observe(v);
  v.onloadedmetadata=()=>{v.playbackRate=slow?.5:1};
  v.closest('article').querySelector('button').onclick=()=>{
   document.querySelectorAll('#chapters button')[i].click();
   movie.scrollIntoView({block:'center',behavior:'instant'});
  };
 });
 $('fxPause').onclick=()=>{paused=!paused;refresh()};
 $('fxSlow').onclick=e=>{slow=!slow;e.currentTarget.setAttribute('aria-pressed',slow);refresh()};
 $('fxLayer').onclick=e=>{
  solo=!solo;e.currentTarget.setAttribute('aria-pressed',solo);
  clips.forEach((v,i)=>{
   v.poster='media/power-'+i+(solo?'-solo':'')+'.jpg';
   v.src='media/power-'+i+'-'+(solo?0:1)+'.mp4';
  });
  refresh();
 };
 reduce.addEventListener('change',()=>{paused=reduce.matches;refresh()});
 refresh();
})();
