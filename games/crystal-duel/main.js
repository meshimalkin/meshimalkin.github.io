const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const modal=$('dialog'),stage=$('#stage'),player=$('#player'),study=$('.study video');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let studyPaused=calm;
function visible(v){let r=v.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight}
function openStage(play,film='Trailer60'){
 modal.classList.toggle("game",play);player.pause();study.pause();zoom.pause();stage.replaceChildren();
 const el=document.createElement(play?'iframe':'video');
 el.title=play?'First Light — playable level':film==='CrystalDuel-Reel'?'Crystal Duel — 19 second reel':film==='Lock-Pop'?'Lock pickup at half speed':film==='Four-Powers'?'All four power pickups':film==='Victory'?'Citadel — full duel':'Crystal Duel trailer';
 el.src=play?'play/index.html':'media/'+film+'.mp4';
 if(!play){el.controls=true;el.playsInline=true}
 stage.append(el);modal.showModal();if(!play)el.play().catch(()=>{});
}
all('[data-play]').forEach(b=>b.onclick=()=>openStage(true));
$('[data-powers]').onclick=()=>openStage(false,'Four-Powers');
all('[data-reel]').forEach(b=>b.onclick=()=>openStage(false,'CrystalDuel-Reel'));
all('[data-trailer]').forEach(b=>b.onclick=()=>openStage(false));
$('#close').onclick=()=>modal.close();
modal.onclose=()=>{if(modal.classList.contains("game")&&location.search.includes("play=1"))history.replaceState(null,"",location.pathname);stage.replaceChildren();if(!studyPaused&&visible(study))study.play().catch(()=>{})};
const studies=[['Citadel-Glass-Detail',$('#note').textContent],['Citadel-Diamond-Detail','A bright edge alone made the diamond look hollow. I varied the blue inside each facet and left space between highlights.'],['Blue-Cube-and-Shield','The reference and the Blender test. The shield needed a thicker violet rim to separate it from the glass below.'],['Optics-Review','Reference, Cycles render and an early 2.5D experiment. The shield survived. I eventually removed Leap to keep each power distinct.']];
all('#studies button').forEach((b,i)=>b.onclick=()=>{all('#studies button').forEach(o=>o.setAttribute('aria-pressed',o===b));$('#detail').src='media/'+studies[i][0]+'.png';$('#detail').alt=b.textContent+' design comparison';$('#note').textContent=studies[i][1]});
const pause=$('.pause');
function pauseState(){pause.textContent=study.paused?'▶':'Ⅱ';pause.setAttribute('aria-label',study.paused?'Play glass study':'Pause glass study')}
study.onpause=study.onplay=pauseState;pauseState();
pause.onclick=()=>{studyPaused=!study.paused;if(studyPaused)study.pause();else study.play()};
new IntersectionObserver(([e])=>{if(e.isIntersecting&&!studyPaused&&!modal.open)study.play().catch(()=>{});else study.pause()}).observe(study);
const beats=all('.beats>button'),seek=$('#seek');
function sync(){seek.value=player.currentTime;const current=beats.filter(b=>+b.dataset.time<=player.currentTime).pop();beats.forEach(b=>b.classList.toggle('on',b===current));$('#pp').textContent=player.paused?'Play':'Pause'}
beats.forEach(b=>b.onclick=()=>{player.currentTime=+b.dataset.time;player.play();if(innerWidth<701||!visible(player))player.scrollIntoView({block:'center'})});
seek.oninput=()=>{player.pause();player.currentTime=+seek.value};
$('#pp').onclick=()=>player.paused?player.play():player.pause();
$('#speed').onclick=()=>{player.playbackRate=player.playbackRate===1?.5:1;$('#speed').textContent=player.playbackRate+'×'};
player.ontimeupdate=player.onpause=player.onplay=sync;sync();
new IntersectionObserver(([e])=>{if(!e.isIntersecting)player.pause()}).observe(player);
const zoom=$('#detailFilm'),showPose=$('#showPose'),rate=$('#rate');
all('[data-match]').forEach(b=>b.onclick=()=>openStage(false,'Victory'));
const moments=[
 ['Pickup','From tile to hand','The lock springs up, hangs for a beat, then trails violet light into the button. A single hexagonal pulse marks the catch.','Approach','Lift','Receive'],
 ['Arrows','One path, two streaks','Two cyan lines trace the same arc. I kept the arrows upright so they read as a pair even at the fastest point of the flight.','Leave the tile','Twin trails','Double ready'],
 ['Shield','A heavier landing','The shield dips deeper and rises a little less. It holds its weight through the descent, then presses into the blue socket.','Anticipation','Descent','Impact'],
 ['Frost','A flurry on contact','The snowflake lifts higher than the shield. Six small flakes spread around the rim as the counter changes.','Lift','Drift','Frost ring'],
 ['Double','Two beats, one turn','A small dip gives the first jump weight. I kept the landing short so the cube can spring straight into the next jump.','Wind up','Take off','Jump again'],
 ['Capture','Follow the diamond','The last side turns blue. I kept the flight path straight so the eye can follow the diamond all the way to the score.','Close the gap','Lift','Score'],
 ['Snow','Time on the ice','The snowflake counts down with each jump. A thin glint marks the tiles that Orange can no longer paint.','Ready','Freeze','Protected trail'],
 ['Victory','Give the winner the stage','Blue takes two quick hops and flips. Orange stays still. Each diamond lights up under Blue on its own beat.','First hop','Flip','Count up'],
 ['Hover','A quiet invitation','The shield rises a little above the glass. I kept the pool of light steady to show exactly which tile holds the power.','Rest','Rise','Settle'],
 ['Glass','Follow a facet','The diamond drifts slowly. Its highlights move at a different pace, catching one face at a time.','Edge light','Reflection','Glint'],
 ['Idle','A breath before the jump','The cube stretches slightly while it waits. A brighter edge on the next tile shows where it can land.','Rest','Breathe in','Release'],
 ['Markings','Keep the arrows grounded','A narrow highlight travels over the arrows. They stay flat on the surface so the player can read the direction of the path.','Paint','Catch light','Fade']
];
let speed=1, momentTag='';
function setStudySpeed(){
 const nativeSlow=speed===.5&&['Pickup','Arrows','Shield','Frost'].includes(momentTag);
 const file=nativeSlow?(momentTag==='Pickup'?'Lock-Pop':'studies/'+momentTag+'Slow'):momentTag==='Victory'?'champion':'studies/'+momentTag;
 const src='media/'+file+'.mp4';
 if(zoom.getAttribute('src')!==src){
  const playing=!zoom.hidden&&!zoom.paused;
  const progress=Number.isFinite(zoom.duration)?zoom.currentTime/zoom.duration:0;
  zoom.src=src;
  if(playing){
   zoom.onloadedmetadata=()=>{zoom.currentTime=progress*zoom.duration;zoom.onloadedmetadata=null};
   zoom.play().catch(stills)
  }else zoom.onloadedmetadata=null;
 }
 zoom.defaultPlaybackRate=zoom.playbackRate=nativeSlow?1:speed;
}
function stills(){
 zoom.pause();zoom.hidden=true;$('#poses').hidden=false;$('#markers').hidden=false;
 showPose.textContent='Play once';
}
function choosePose(k){
 all('#poses figure').forEach((el,i)=>el.classList.toggle('picked',i===k));
 all('#markers button').forEach((el,i)=>el.setAttribute('aria-pressed',i===k));
}
function selectMoment(n){
 const [tag,title,copy,...labels]=moments[n];
 stills();momentTag=tag;setStudySpeed();
 zoom.setAttribute('aria-label',title);
 $('#counter').textContent='Study '+String(n+1).padStart(2,'0')+'   /   '+(tag==='Pickup'?'Lock':tag);
 $('#intent').textContent=title;$('#why').textContent=copy;
 all('.choices button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
 $('#poses').replaceChildren();$('#markers').replaceChildren();
 labels.forEach((text,i)=>{
  const fig=document.createElement('figure'),img=new Image(),cap=document.createElement('figcaption'),b=document.createElement('button');
  img.alt=tag+' — '+text;img.src='media/poses/'+tag+i+'.jpg';
  cap.textContent='0'+(i+1)+'   /   '+text;b.textContent=text;b.onclick=()=>choosePose(i);
  fig.append(img,cap);$('#poses').append(fig);$('#markers').append(b);
 });
 choosePose(0);
}
moments.forEach(([tag],i)=>{const b=document.createElement('button');b.textContent=({Pickup:'Lock',Arrows:'Double',Frost:'Snow',Double:'Double jump',Snow:'Snow trail'})[tag]||tag;b.onclick=()=>selectMoment(i);$('.choices').append(b)});
selectMoment(0);
rate.onclick=()=>{speed=speed===1?.5:1;setStudySpeed();rate.setAttribute('aria-pressed',speed===.5)};
showPose.onclick=()=>{
 if(!zoom.hidden){stills();return}
 $('#poses').hidden=true;$('#markers').hidden=true;zoom.hidden=false;zoom.currentTime=0;
 setStudySpeed();zoom.play().catch(stills);showPose.textContent='Show poses';
};
zoom.onended=stills;
new IntersectionObserver(([e])=>{if(!e.isIntersecting&&!zoom.hidden)stills()}).observe($('#lens'));
const scenes=all('.cinema video'), sceneControl=$('#run-scenes');
function sceneLabel(){
 sceneControl.textContent=scenes.some(v=>!v.paused)?'Pause all':'Play all three';
}
scenes.forEach(v=>{v.onplay=v.onpause=v.onended=sceneLabel});
sceneControl.onclick=()=>{
 if(scenes.some(v=>!v.paused)){scenes.forEach(v=>v.pause());return}
 scenes.forEach(v=>{v.currentTime=0;v.play().catch(sceneLabel)});
 $('.cinema').scrollIntoView({block:'center',behavior:calm?'instant':'smooth'});
};

if(!calm && new URLSearchParams(location.search).get('play')!=='1')$("#orbit").play().catch(()=>{});

scenes.forEach(v=>{
 const b=document.createElement('button');
 b.className='replayScene';
 const label=()=>b.textContent=v.ended?'Replay':v.paused?'Play':'Pause';
 label();
 v.parentNode.querySelector('figcaption').append(b);
 b.setAttribute('aria-label','Play or pause '+v.getAttribute('aria-label'));
 for(const name of ['play','pause','ended'])v.addEventListener(name,label);
 b.onclick=v.onclick=()=>v.paused?v.play().catch(label):v.pause();
});
{
const pass=$('#lightpass'), toggle=$('#togglePass'), cues=all('#cues button');
const notes=['A quiet glint moves across the facets to keep the diamond alive between turns.',
'The light opens out from the point of contact. The sparks fade as the cube settles.',
'One bright trail carries the reward to its counter. A pulse marks its arrival.',
'The sparks spread into a wide arc above the winner. The pause after the burst gives the flip room.'];
let solo=-1, active=-1, running=false, visible=false, tick;
function updatePass(){
 const start=solo<0?0:solo*2;
 if(pass.currentTime>=(solo<0?7.99:start+1.99)||pass.ended){running=false;pass.pause();toggle.textContent='Replay';return}
 const n=Math.min(3,Math.floor(pass.currentTime/2));
 if(active!==n){
  active=n;pass.style.transform=n===0?"scale(1.95)":"scale(1.38)";
  $('#effectName').textContent='0'+(n+1)+' / '+cues[n+1].textContent;
  $('#effectNote').textContent=notes[n];
 }
 $('.passview progress').value=pass.currentTime-n*2;
 if(!pass.paused)tick=requestAnimationFrame(updatePass);
}
function syncPass(){
 if(visible&&running)pass.play().catch(()=>toggle.textContent='Play');
 else pass.pause();
}
pass.onplay=()=>{toggle.textContent='Pause';cancelAnimationFrame(tick);updatePass()};
pass.onpause=()=>{toggle.textContent=pass.ended||pass.currentTime>=(solo<0?7.98:solo*2+1.98)?"Replay":"Play";cancelAnimationFrame(tick)};
pass.onended=()=>{running=false;toggle.textContent="Replay"};
toggle.onclick=()=>{if(pass.ended||pass.currentTime>=(solo<0?7.98:solo*2+1.98))pass.currentTime=Math.max(0,solo*2);running=pass.paused;syncPass()};
cues.forEach((b,i)=>b.onclick=()=>{
 solo=i-1;cues.forEach(e=>e.setAttribute('aria-pressed',String(e===b)));
 pass.currentTime=Math.max(0,solo*2);running=true;syncPass();
});
new IntersectionObserver(([e])=>{visible=e.isIntersecting;syncPass()}).observe($('#vfx'));
}


const walkthrough=[
 [18,56,28,'A lit tile beside the blue cube shows the first jump.','The prompt and the light point to the same tile.'],
 [65,87,28,'Snow is available with one charge.','The button holds the same symbol that left the board.'],
 [65,87,28,'The Snow counter shows three protected jumps remaining.','The button now shows time left in jumps.'],
 [50,68,46,'The final diamond count is one for Blue and zero for Orange.','A larger podium shows who won. The count explains why.']
];
const steps=all('.steps button');
function uxStep(i){
 const [x,y,w,alt,note]=walkthrough[i];
 steps.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));
 const frame=$('#uxframe');
 frame.alt=alt;frame.src='media/'+steps[i].dataset.screen+'.png';
 $('#uxspot').style.cssText='--x:'+x+'%;--y:'+y+'%;--w:'+w+'%';
 $('#uxcaption').textContent=matchMedia('(max-width:680px)').matches?steps[i].querySelector('p').textContent:note;
}
steps.forEach((b,i)=>b.onclick=()=>uxStep(i));
uxStep(0);
matchMedia('(max-width:680px)').addEventListener('change',()=>uxStep(steps.findIndex(b=>b.getAttribute('aria-pressed')==='true')));
if(!/\/games\/crystal-duel\//.test(location.pathname))all('.back-projects').forEach(a=>a.href='https://meshimalkin.github.io/games/#crystal-duel');
$('#to-case').onclick=()=>modal.close();
if(new URLSearchParams(location.search).get('play')==='1')openStage(true);
