// Forward a tap as a single mouse press outside Unity's WebAssembly touch callback.
for (const type of ['touchstart','touchmove','touchend','touchcancel']) {
 window.addEventListener(type,e=>{
   if(e.target!==game)return;
   e.stopImmediatePropagation();
   if(e.cancelable)e.preventDefault();
   if(type!=='touchstart'||e.touches.length!==1||!veil.hidden)return;
   const {clientX,clientY}=e.changedTouches[0];
   game.focus();
   const send=(name,buttons)=>game.dispatchEvent(new MouseEvent(name,{bubbles:true,cancelable:true,view:window,clientX,clientY,button:0,buttons}));
   send('mousemove',0);send('mousedown',1);setTimeout(()=>send('mouseup',0),85);
 },{capture:true,passive:false});
}
'use strict';
const game=document.querySelector('#game'),veil=document.querySelector('#veil'),label=document.querySelector('#status'),meter=document.querySelector('progress');
function show(title,p){veil.hidden=false;meter.value=p;label.textContent=title+' '+Math.round(p*100)+'%'}
function fail(e){console.error(e);veil.hidden=false;label.textContent="The game couldn’t load. Check your connection and WebGL 2 support.";document.querySelector('#retry').hidden=false}
document.querySelector('#retry').onclick=()=>location.reload();
document.querySelector('#wide').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(document.body.requestFullscreen)document.body.requestFullscreen()};
if(!document.body.requestFullscreen)document.querySelector('#wide').hidden=true;
const RD=window.RD={ready:false,frames:new Map(),groups:new Map(),pending:new Map(),loaded:new Set()};
async function fetchData(path){
 for(let attempt=0;attempt<3;attempt++){
  try{const res=await fetch(path,{cache:'force-cache'});if(!res.ok)throw Error(path+' '+res.status);return await res.arrayBuffer()}
  catch(e){if(attempt===2)throw e;await new Promise(r=>setTimeout(r,760))}
 }
}
async function unpack(path,bytes,g){
 const buf=await fetchData(path);
 if(buf.byteLength!==bytes)throw Error('Incomplete pack '+path);
 const view=new DataView(buf),names=RD.groups.get(g),decoder=new TextDecoder();
 let jobs=[];
 for(let at=0;at<buf.byteLength;){
  const len=view.getUint32(at,true),n=view.getUint32(at+4,true);at+=8;
  const key=decoder.decode(new Uint8Array(buf,at,len));at+=len;
  const img=new Image();img.decoding='async';img.src=URL.createObjectURL(new Blob([new Uint8Array(buf,at,n)],{type:'image/webp'}));at+=n;
  names.push(key);RD.frames.set(key,img);jobs.push(new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error(key))}))
 }
 await Promise.all(jobs);
}
async function prepare(tags,title){
 const tasks=[];
 for(const g of tags)if(!RD.loaded.has(g)){RD.groups.set(g,[]);for(const [name,size] of RD.packs[g])tasks.push([name,size,g])}
 let size=tasks.reduce((a,t)=>a+t[1],0),done=0;
 if(!size)return;
 if(title!=="Loading the roster…")show(title,0);
 async function worker(){
  while(tasks.length){let t=tasks.shift();await unpack(...t);done+=t[1];if(title!=="Loading the roster…")show(title,done/size)}
 }
 await Promise.all(Array.from({length:Math.min(tasks.length, navigator.connection?.saveData?2:6)},worker));
 tags.forEach(k=>RD.loaded.add(k))
}
RD.request=async(a,b)=>{
 try{
 RD.ready=false;let tags=[a,b].map(i=>'kdlm'[i]);
 for(let g of RD.loaded)if(g!=='base'&&!tags.includes(g)){
  for(const key of RD.groups.get(g)){URL.revokeObjectURL(RD.frames.get(key).src);RD.frames.delete(key)}
  RD.loaded.delete(g);RD.groups.delete(g)
 }
 veil.classList.add('small');await prepare(tags,'Loading fighters…');
 RD.ready=true;veil.hidden=true;game.focus()
 }catch(e){fail(e)}
}
async function start(){
 const roster=(async()=>{const manifest=await (await fetch('manifest.json')).json();Object.assign(RD,manifest);
 await prepare(['base'],'Loading the roster…');
 RD.ready=true;})();
 const config={preRun:[function(module){module.addRunDependency("roster");roster.then(()=>module.removeRunDependency("roster"))}],dataUrl:'Build/Royal.data.unityweb?v=115',frameworkUrl:'Build/Royal.framework.js.unityweb?v=115',codeUrl:'Build/Royal.wasm.unityweb?v=115',streamingAssetsUrl:'StreamingAssets',companyName:'Meshi Malkin',productName:'Royal Duel',productVersion:'115',cacheControl:url=>url.endsWith('?v=115')?'immutable':'must-revalidate',devicePixelRatio:Math.min(2,devicePixelRatio,941/game.clientWidth),autoSyncPersistentDataPath:true};
 const unity=createUnityInstance(game,config,p=>show('Loading Unity…',p));await Promise.all([unity,roster]);veil.hidden=true;game.focus()
}
start().catch(fail)
game.addEventListener('webglcontextlost',()=>fail('WebGL context lost'));
