const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const modal=$('dialog'),stage=$('#stage'),player=$('#player');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

function visible(v){let r=v.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight}
function openStage(play,film='Trailer60'){
 modal.classList.toggle("game",play);player.pause();window.pauseTheatres?.();stage.replaceChildren();
 const el=document.createElement(play?'iframe':'video');
 el.title=play?'Crystal Duel — Journey & Free Play':film==='CrystalDuel-Reel'?'Crystal Duel — 22 second reel':film==='Lock-Pop'?'Lock pickup at half speed':film==='solo/AllSlow'?'All four power pickups':film==='Victory'?'Citadel — full duel':'Crystal Duel trailer';
 el.src=play?'play/index.html?v=quiet3':'media/'+film+'.mp4?v=finalcut4';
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
all('[data-match]').forEach(b=>b.onclick=()=>openStage(false,'Victory'));
if(!calm && new URLSearchParams(location.search).get('play')!=='1')$("#orbit").play().catch(()=>{});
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
 frame.alt=alt;frame.src='media/'+steps[i].dataset.screen+'.'+(steps[i].dataset.ext || 'png')+'?v=finalcut4';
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

{
 const clip=document.querySelector('#crossingClip');
 let watched=false;
 const pause=()=>clip.pause();
 clip.addEventListener('play',()=>{watched=true});
 new IntersectionObserver(([item])=>{
  if(item.intersectionRatio<.5){pause();return}
  if(item.intersectionRatio>=.75&&!watched&&!calm&&!modal.open&&!document.hidden)
   clip.play().catch(()=>{});
 },{threshold:[0,.5,.75]}).observe(clip);
 new MutationObserver(()=>{if(modal.open)pause()}).observe(modal,{attributes:true,attributeFilter:['open']});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
}
