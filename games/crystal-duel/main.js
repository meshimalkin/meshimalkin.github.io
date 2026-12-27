const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const modal=$('dialog'),stage=$('#stage'),player=$('#player');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

function visible(v){let r=v.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight}
function openStage(play,film='Trailer60'){
 modal.classList.toggle("game",play);player.pause();zoom.pause();stage.replaceChildren();
 const el=document.createElement(play?'iframe':'video');
 el.title=play?'First Light — playable level':film==='CrystalDuel-Reel'?'Crystal Duel — 19 second reel':film==='Lock-Pop'?'Lock pickup at half speed':film==='solo/AllSlow'?'All four power pickups':film==='Victory'?'Citadel — full duel':'Crystal Duel trailer';
 el.src=play?'play/index.html?v=corner3':'media/'+film+'.mp4?v=lastlight2';
 if(!play){el.controls=true;el.playsInline=true}
 stage.append(el);modal.showModal();if(!play)el.play().catch(()=>{});
}
all('[data-play]').forEach(b=>b.onclick=()=>openStage(true));
$('[data-powers]').onclick=()=>openStage(false,'solo/AllSlow');
all('[data-reel]').forEach(b=>b.onclick=()=>openStage(false,'CrystalDuel-Reel'));
all('[data-trailer]').forEach(b=>b.onclick=()=>openStage(false));
$('#close').onclick=()=>modal.close();
modal.onclose=()=>{if(modal.classList.contains("game")&&location.search.includes("play=1"))history.replaceState(null,"",location.pathname);stage.replaceChildren();};
const reward=$('#reward'), replay=$('#rewardPlay');
let started=false;
function playReward(){
 started=true;
 if(reward.ended)reward.currentTime=0;
 reward.play().catch(()=>{replay.textContent='Play jump'});
}
reward.onplay=()=>replay.textContent='Pause';
reward.onpause=()=>replay.textContent=reward.ended?'Replay jump':'Play jump';
reward.onended=()=>replay.textContent='Replay jump';
replay.onclick=()=>reward.paused?playReward():reward.pause();
new IntersectionObserver(([e])=>{
 if(!e.isIntersecting){reward.pause();return}
 if(e.intersectionRatio>=.85&&!started&&!calm&&!modal.open&&!document.hidden)playReward();
},{threshold:[0,.85]}).observe(reward);
const audioSwitch=$('#sound');
audioSwitch.onclick=()=>{player.muted=!player.muted};
player.onvolumechange=()=>audioSwitch.setAttribute('aria-pressed',String(!player.muted));
const beats=all('.beats>button'),seek=$('#seek');
function sync(){seek.value=player.currentTime;const current=beats.filter(b=>+b.dataset.time<=player.currentTime).pop();beats.forEach(b=>b.classList.toggle('on',b===current));$('#pp').textContent=player.paused?'Play':'Pause'}
beats.forEach(b=>b.onclick=()=>{player.currentTime=+b.dataset.time;player.play();if(innerWidth<701||!visible(player))player.scrollIntoView({block:'center',behavior:'instant'})});
seek.oninput=()=>{player.pause();player.currentTime=+seek.value};
$('#pp').onclick=()=>player.paused?player.play():player.pause();
$('#speed').onclick=()=>{player.playbackRate=player.playbackRate===1?.5:1;$('#speed').textContent=player.playbackRate+'×';$('#speed').setAttribute('aria-label','Playback speed '+player.playbackRate+'×')};
player.ontimeupdate=player.onpause=player.onplay=sync;sync();
new IntersectionObserver(([e])=>{if(!e.isIntersecting)player.pause()}).observe(player);
const zoom=$('#detailFilm'),showPose=$('#showPose'),rate=$('#rate');
all('[data-match]').forEach(b=>b.onclick=()=>openStage(false,'Victory'));
const moments=[
 ['Pickup','A lock that clicks into place','I let the lock hang for a beat before it follows a violet arc down to its button. A single hexagonal pulse marks the catch.','Approach','Lift','Receive'],
 ['Arrows','One path, two streaks','Two cyan lines trace the same arc. I kept the arrows upright so they read as a pair even at the fastest point of the flight.','Leave the tile','Twin trails','Double ready'],
 ['Shield','A heavier landing','The shield dips deeper and rises a little less. It holds its weight through the descent, then presses into a low ring of light.','Anticipation','Descent','Impact'],
 ['Frost','A flurry on contact','The snowflake lifts higher than the shield. Six small flakes spread around the rim on impact.','Lift','Drift','Frost ring'],
 ['Double','Two beats, one turn','A small dip gives the first jump weight. I kept the landing short so the cube can spring straight into the next jump.','Wind up','Take off','Jump again'],
 ['Capture','Follow the diamond','The last side turns blue. I kept the flight path straight so the eye can follow the diamond all the way to the score.','Close the gap','Lift','Score'],
 ['Victory','Give the winner the stage','Blue takes two quick hops and flips. Orange stays still. After the count, light splits along the glass rim and reaches both crystals on Next.','First hop','Flip','Count up'],
 ['Glass','Follow a facet','The diamond drifts slowly. Its highlights move at a different pace, catching one face at a time.','Edge light','Reflection','Glint'],
 ['Idle','A breath before the jump','The cube stretches slightly while it waits. A brighter edge on the next tile shows where it can land.','Rest','Breathe in','Release'],
];
let speed=1, momentTag='';
function setStudySpeed(){
 const nativeSlow=speed===.5&&['Pickup','Arrows','Shield','Frost'].includes(momentTag);
 const file=['Pickup','Arrows','Shield','Frost'].includes(momentTag)?'solo/'+momentTag+(nativeSlow?'Slow':''):momentTag==='Victory'?'champion':'studies/'+momentTag;
 const src='media/'+file+'.mp4?v=lastlight2';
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
 $('#studySelect').value=String(n);
 stills();momentTag=tag;setStudySpeed();
 zoom.setAttribute('aria-label',title);
 $('#counter').textContent='Study '+String(n+1).padStart(2,'0')+'   /   '+(tag==='Pickup'?'Lock':tag);
 $('#intent').textContent=title;$('#why').textContent=copy;
 all('.choices button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
 $('#poses').replaceChildren();$('#markers').replaceChildren();
 labels.forEach((text,i)=>{
  const fig=document.createElement('figure'),img=new Image(),cap=document.createElement('figcaption'),b=document.createElement('button');
  img.alt=tag+' — '+text;img.src='media/'+(['Pickup','Arrows','Shield','Frost'].includes(tag)?'solo':'poses')+'/'+tag+i+'.jpg?v=lastlight2';
  cap.textContent='0'+(i+1)+'   /   '+text;b.textContent=text;b.onclick=()=>choosePose(i);
  fig.append(img,cap);$('#poses').append(fig);$('#markers').append(b);
 });
 choosePose(0);
}
moments.forEach(([tag],i)=>{const b=document.createElement('button');b.textContent=({Pickup:'Lock',Arrows:'Double pickup',Frost:'Snow',Double:'Double jump',Snow:'Snow trail'})[tag]||tag;b.onclick=()=>selectMoment(i);$('.choices').append(b)});
const picker=$('#studySelect');
all('.choices button').forEach((b,i)=>picker.add(new Option(({1:'Double',4:'Two hops',6:'Win'})[i]||b.textContent,i)));
picker.onchange=()=>selectMoment(Number(picker.value));
selectMoment(4);
rate.onclick=()=>{speed=speed===1?.5:1;setStudySpeed();rate.setAttribute('aria-pressed',speed===.5)};
showPose.onclick=()=>{
 if(!zoom.hidden){stills();return}
 $('#poses').hidden=true;$('#markers').hidden=true;zoom.hidden=false;zoom.currentTime=0;
 setStudySpeed();zoom.play().catch(stills);showPose.textContent='Show poses';
};
zoom.onended=()=>{stills();if(momentTag==='Capture')choosePose(2)};
new IntersectionObserver(([e])=>{if(!e.isIntersecting&&!zoom.hidden)stills()}).observe($('#lens'));
const scenes=all('.cinema video'), sceneControl=$('#run-scenes');
const smallScreen=matchMedia('(max-width:660px)');
let queue=-1;
function sceneLabel(){
 const playing=scenes.some(v=>!v.paused);
 sceneControl.textContent=playing?(smallScreen.matches?'Pause sequence':'Pause all'):
   queue>=0?'Resume sequence':'Play all three';
}
function focusScene(v){
 v.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
}
function runScene(i){
 queue=i;
 const v=scenes[i];
 focusScene(v);
 if(v.ended)v.currentTime=0;
 v.play().catch(sceneLabel);
}
sceneControl.onclick=()=>{
 if(scenes.some(v=>!v.paused)){scenes.forEach(v=>v.pause());return}
 if(smallScreen.matches){
  if(queue<0)scenes.forEach(v=>{v.currentTime=0;v.preload='auto'});
  runScene(Math.max(queue,0));
 }else{
  $('.cinema').scrollIntoView({block:'center',behavior:'instant'});
  if(queue<0)scenes.forEach(v=>v.currentTime=0);
  queue=0;
  scenes.forEach(v=>{if(!v.ended)v.play().catch(sceneLabel)});
 }
};
smallScreen.addEventListener('change',()=>{
 queue=-1;scenes.forEach(v=>v.pause());sceneLabel();
});
if(!calm && new URLSearchParams(location.search).get('play')!=='1')$("#orbit").play().catch(()=>{});
scenes.forEach((v,i)=>{
 const b=document.createElement('button');
 b.className='replayScene';
 const label=()=>{b.textContent=v.ended?'Replay':v.paused?'Play':'Pause';sceneLabel()};
 label();
 v.parentNode.querySelector('figcaption').append(b);
 b.setAttribute('aria-label','Play or pause '+v.getAttribute('aria-label'));
 for(const name of ['play','pause','seeked'])v.addEventListener(name,label);
 v.onended=()=>{
  if(smallScreen.matches&&queue===i&&i+1<scenes.length)runScene(i+1);
  else if(smallScreen.matches||scenes.every(el=>el.ended))queue=-1;
  label();
 };
 b.onclick=v.onclick=()=>{
  if(!v.paused){v.pause();return}
  if(smallScreen.matches){
   scenes.forEach(el=>{if(el!==v)el.pause()});
   if(queue!==i)queue=-1;
   focusScene(v);
  }
  v.play().catch(label);
 };
});
// Stop a sequence the viewer has left instead of scrolling them back.
const sceneVisibility=new IntersectionObserver(entries=>{
 if(!smallScreen.matches)return;
 for(const e of entries)if(!e.isIntersecting&&!e.target.paused)e.target.pause();
});
scenes.forEach(v=>sceneVisibility.observe(v));
const walkthrough=[
 [18,56,28,'A lit tile beside the blue cube shows the first jump.','A destination tap lets the player choose a route without a directional pad.'],
 [65,87,28,'Snow is available with one charge.','I keep the shape upright along the arc so the eye can recognize it at both ends.'],
 [65,87,28,'The Snow counter shows three protected jumps remaining.','Jumps are a more useful clock here than seconds. The player can take time to think.'],
 [50,63,80,'The final diamond count is one for Blue and zero for Orange.','The powers disappear at the finish, leaving only the result and the next action.']
];
const steps=all('.steps button');
function uxStep(i){
 const [x,y,w,alt,note]=walkthrough[i];
 steps.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));
 const frame=$('#uxframe');
 frame.alt=alt;frame.src='media/'+steps[i].dataset.screen+'.png?v=arcfilms1';
 $('#uxspot').hidden=i===3;
 $('#uxspot').style.cssText='--x:'+x+'%;--y:'+y+'%;--w:'+w+'%';
 $('#uxcaption').textContent=matchMedia('(max-width:680px)').matches?steps[i].querySelector('p').textContent:note;
}
steps.forEach((b,i)=>b.onclick=()=>uxStep(i));
uxStep(0);
matchMedia('(max-width:680px)').addEventListener('change',()=>uxStep(steps.findIndex(b=>b.getAttribute('aria-pressed')==='true')));
if(!/\/games\/crystal-duel\//.test(location.pathname))all('.back-projects').forEach(a=>a.href='https://meshimalkin.github.io/games/#crystal-duel');
$('#to-case').onclick=()=>modal.close();
if(new URLSearchParams(location.search).get('play')==='1')openStage(true);
