(()=>{
const $=id=>document.getElementById(id),screen=$('screen'),stage=$('stage'),film=$('film'),game=$('gameFrame'),start=$('start'),back=$('back'),load=$('load'),full=$('expand'),status=$('status'),meter=load.querySelector('progress'),message=load.querySelector('span')
let instance,busy=false,epoch=0
const urls=[],hold=$('holdRun')
let paused=false
function pauseRun(on){
 paused=on
 hold.textContent=on?'Resume':'Pause'
 send('PauseCase',on||document.hidden?'1':'0')
 if(!on)screen.focus({preventScroll:true})
}
hold.onclick=()=>pauseRun(!paused)
function script(src){return new Promise((resolve,reject)=>{let e=document.createElement('script');e.onload=()=>{e.remove();resolve()};e.onerror=()=>reject(new Error(src));e.src=src;document.head.append(e)})}
async function localFiles(token){
 let done=0,config={}
 for(const [key,count,mime] of [['framework',1,'text/javascript'],['code',3,'application/wasm'],['data',15,'application/octet-stream']]){
  const parts=[]
  window.caseChunk=encoded=>{const raw=atob(encoded),buf=new Uint8Array(raw.length);for(let i=0;i<buf.length;i++)buf[i]=raw.charCodeAt(i);parts.push(buf)}
  for(let i=0;i<count;i++){
   if(token!==epoch)throw Error('closed')
   await script('game/offline/'+key+i+'.js');meter.value=++done/38
  }
  delete window.caseChunk
  const stream=new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))
  const blob=new Blob([await new Response(stream).arrayBuffer()],{type:mime})
  const path=URL.createObjectURL(blob);urls.push(path);config[key+'Url']=path
 }
 return config
}
function focusGame(){stage.scrollIntoView({block:'center',behavior:'instant'});screen.focus({preventScroll:true})}
function send(method,value=''){if(instance)instance.SendMessage('Museum | Gameplay',method,value)}
const cues=$('runCues'), slowRun=$('runSlow')
cues.querySelectorAll('[data-cue]').forEach(button=>button.onclick=()=>{
 film.currentTime=Number(button.dataset.cue)
 film.play().catch(()=>{})
})
film.addEventListener('ratechange',()=>slowRun.setAttribute('aria-pressed',String(film.playbackRate===.5)))
slowRun.onclick=()=>{
 film.playbackRate=film.playbackRate===.5?1:.5
 film.play().catch(()=>{})
}
function controls(playing){game.hidden=!playing;film.hidden=playing;$('runCues').hidden=playing;if(playing)film.pause();back.hidden=!playing;hold.hidden=!playing||!instance;full.hidden=!playing||!game.requestFullscreen;status.textContent=playing?'Unity WebGL  /  Best on desktop':'Gameplay · 20s'}
async function play(){
 if(busy)return
 document.querySelectorAll('video').forEach(v=>v.pause());controls(true);focusGame()
 if(instance){pauseRun(false);send('ReplayCase');return}
 busy=true;meter.hidden=false;start.disabled=true;load.hidden=false;meter.value=0;message.textContent='Opening the museum'
 let token=++epoch
 try{
  if(!window.createUnityInstance)await script('game/Build/game.loader.js')
  const local=location.protocol==='file:'
  const paths=local?await localFiles(token):{dataUrl:'game/Build/game.data.unityweb',frameworkUrl:'game/Build/game.framework.js.unityweb',codeUrl:'game/Build/game.wasm.unityweb'}
  if(epoch!==token)return
  instance=await createUnityInstance(screen,{...paths,companyName:'Midnight Heist',productName:'Midnight Heist',productVersion:'0.1.0',streamingAssetsUrl:'game/StreamingAssets',devicePixelRatio:Math.min(1.5,devicePixelRatio),showBanner:(t,type)=>{console.warn(t);if(type==='error')message.textContent='Unable to start WebGL. Watch the run instead.'}},p=>meter.value=local?.5+p*.5:p)
  load.hidden=true;start.textContent='Restart'
  if(game.hidden)send('PauseCase','1');else {hold.hidden=false;pauseRun(false);focusGame()}
 }catch(err){console.error(err);message.textContent='WebGL could not start. Try a recent desktop browser or watch the run.';meter.hidden=true}
 finally{busy=false;start.disabled=false;urls.splice(0).forEach(u=>URL.revokeObjectURL(u))}
}
start.onclick=play;$('jump').onclick=e=>{e.preventDefault();play()}
back.onclick=()=>{epoch++;send('PauseCase','1');controls(false);start.textContent=instance?'Play again':'Play the game';film.play().catch(()=>{})}
full.onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await game.requestFullscreen();screen.focus()}
screen.addEventListener('pointerdown',()=>screen.focus({preventScroll:true}))
screen.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault()})
document.addEventListener('visibilitychange',()=>{if(!game.hidden)send('PauseCase',paused||document.hidden?'1':'0')})
if(new URLSearchParams(location.search).get('play')==='1')play()
})()
