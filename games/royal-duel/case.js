const $=id=>document.getElementById(id),names=['Gorilla King','Little Devil','Lucy','Wind Monkey'],colors=['#8433ea','#e73248','#ba2bde','#018f94'],actions=['idle','atk','hit','heal','block','win','lose'],labels=['Idle','Attack','Hit','Heal','Blocked','Win','Loss'];
const bios=[
['His chin leads, the shoulders follow and the crown catches up last. I kept his head large through the punch so the fist could come forward without shrinking the King.','Shield breaker','The punch shatters a shield and still deals half damage. A blocked pair takes 175 HP.','Gorilla-King-Model'],
['The throne stays put. The trident lifts before the charge arrives, then snaps out of his lap. His smirk comes back before the next spin.','Slow burn','The hit leaves two embers. Each of the next two rolls costs the rival 25 HP unless a shield stops the burn.','Prince-attack-v3'],
['She casts with an open hand. Her hair follows the turn, while her spirit waits for a glance before answering with a wink.','Possession','On the roll after a hit, three different symbols can still make a pair. If Lucy lands in the middle, her spirit takes the right tile.','lucy-sheet'],
['The fan is both a weapon and a hiding place. Keeping the grip fixed lets the eyes, beard and ribbon do the acting.','Gale combo','A pair shuffles all nine tiles. Pulling a third monkey in from another row adds 90 damage.','wind-sheet']];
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
 let ctx=$('cover').getContext('2d');
 await Promise.all(names.map((n,i)=>image(i+'idle').decode()));
 for(let i=0;i<4;i++){
 let x=i%2*560,y=Math.floor(i/2)*540;ctx.save();ctx.translate(x+278,y+267);
 ctx.beginPath();ctx.roundRect(-266,-255,532,510,58);let g=ctx.createLinearGradient(0,-255,0,255);g.addColorStop(0,['#126bff','#ff695f','#952ce7','#0a93d2'][i]);g.addColorStop(1,['#62ffff','#ffda5b','#ff90ee','#58fff0'][i]);ctx.fillStyle=g;ctx.fill();ctx.lineWidth=13;ctx.strokeStyle='#18072c';ctx.stroke();ctx.clip();
 paint(ctx,i+'idle',0,0,[7,-16,-33,-37][i],[1.03,1.16,1.14,1.14][i],i>=2);ctx.restore()}
}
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
const stories=[
['king-heal','A heart tap','The King brings his fist to his chest. His crown follows the lift, then settles.'],
['spirit','A shared recovery','Lucy glances at the spirit. It winks back, then laughs twice.'],
['haunt-Monkey','A narrow escape','One eye peeks over the fan. He ducks, waits, then looks again.'],
['haunt-Devil','A moment of disbelief','Little Devil holds the wide-eyed stare long enough for the hit to register.']];
for(let [file,title,body] of stories)$('scenarios').insertAdjacentHTML('beforeend','<figure><div class="focus"><video muted loop playsinline preload="none" poster="media/'+file+((file==='spirit'||file==='king-heal')?'.png':'.jpg')+'" src="media/'+file+'.mp4" aria-label="'+title+'"></video></div><h3>'+title+'</h3><p>'+body+'</p></figure>')
const notes=[[$('headline').textContent,$('caption').textContent],['Lead with the trident.','Little Devil lifts the fork before his symbol reaches him. The flame lands first, then the King reacts.'],['Count the cost.','The divider moves with the score. Watch the King drop from 1,000 to 650. A shield stops the next burn tick.'],['Whose turn is it?','The player presses SPIN. On the rival’s turn the reels move without another button press.']];
[...$('zoom').querySelectorAll('[data-view]')].forEach((b,i)=>b.onclick=()=>{mark('zoom',i);$('crop').className='focus '+b.dataset.view;[$('headline').textContent,$('caption').textContent]=notes[i]})
document.querySelector('#scenarios figure:nth-child(2) video').poster='media/spirit.png'
const seen=new Set(),sync=()=>seen.forEach(v=>{if(still||document.hidden)v.pause();else v.play().catch(()=>{})});
$('pauseReel').onclick=()=>{let v=$('crop').firstElementChild;if(v.paused){v.play();$('pauseReel').textContent='Pause'}else{v.pause();$('pauseReel').textContent='Play'}}
$('crop').firstElementChild.onplay=()=>$('pauseReel').textContent='Pause'
$('crop').firstElementChild.onpause=()=>$('pauseReel').textContent='Play'
const observer=new IntersectionObserver(entries=>{for(let e of entries){let v=e.target.firstElementChild;if(e.intersectionRatio>.28)seen.add(v);else{seen.delete(v);v.pause()}}sync()},{threshold:[0,.3]});
document.querySelectorAll('.focus').forEach(d=>observer.observe(d));
$('pause').onclick=()=>{still=!still;sync();motion()};document.addEventListener('visibilitychange',sync)
reduce.onchange=()=>{still=reduce.matches;playing=!still;motion();sync()}
let movie=$('movie');
let sections=[[0,'Fighters'],[12,'Shatter'],[23,'Burn'],[35,'Possess'],[48,'Shuffle'],[65,'Last spin'],[71,'Pins']];
sections.forEach(([t,n])=>tab('chapters',n,()=>{movie.currentTime=t;movie.play();if(innerWidth<=760)movie.scrollIntoView({block:'center'})}));
movie.ontimeupdate=()=>mark('chapters',sections.findLastIndex(a=>a[0]<=movie.currentTime))
if(location.hash==='#powers')$('studio').scrollIntoView()
