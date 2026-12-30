'use strict';
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d'),names=['Gorilla King','Little Devil','Lucy','Wind Monkey'],tint=['#a555ff','#ff385b','#e744fa','#16e8d0','#ff3860','#10b9ff','#87fbff'],powers=['SHIELD BREAKER','SLOW BURN','POSSESSION','GALE COMBO'],desc=[['Crack a shield and deal','half the damage through it.'],['Burn for 25 extra damage','on each of the next two rolls.'],['On the next miss with Lucy','in the centre, claim a pair.'],['Shuffle a third monkey into','a pair for 90 bonus damage.']];
const art={},sounds={},clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),pick=n=>Math.floor(Math.random()*n);
let muted=false,clock=0,start=0,scene='loading',hero=0,rival=1,turn=0,ids,life,guard,streak,fire,haunt,won,roll,grid,save={stars:0,wins:0,pins:0},buttons=[],meta,last=0;
try{Object.assign(save,JSON.parse(localStorage.getItem('duel-v1')))}catch{}
function store(){try{localStorage.setItem('duel-v1',JSON.stringify(save))}catch{}}
function load(k){if(!art[k]){let im=art[k]=new Image;im.src=k+'.webp'}return art[k]}
function sound(k){if(muted)return;let a=sounds[k]??=new Audio(k+'.wav');a.volume=.37;a.currentTime=0;a.play().catch(()=>{})}
function go(s){scene=s;start=clock;buttons=[]}
function zone(x,y,w,h,f){buttons.push([x,y,w,h,f])}
function text(str,x,y,size,col='white',edge=7){c.font='italic 1000 '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=edge;c.strokeStyle='#1e072f';if(edge)c.strokeText(str,x,y);c.fillStyle=col;c.fillText(str,x,y)}
function grad(y,h,a,b){let g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function box(x,y,w,h,r,bg,line='#17072d',lw=8){c.beginPath();c.roundRect(x,y,w,h,r);if(bg){c.fillStyle=bg;c.fill()}if(lw){c.lineWidth=lw;c.strokeStyle=line;c.stroke()}}
function btn(title,x,y,w,h,f,colour='#00dcff'){box(x,y+9,w,h,35,'#160638');box(x,y,w,h,35,grad(y,h,colour,'#1752ce'),'#c6fbff',6);text(title,x+w/2,y+h/2,h*.47);zone(x,y,w,h,f)}
function sprite(k,x,y,w,h){let im=load(k);if(im.naturalWidth)c.drawImage(im,x,y,w,h)}
function sheet(k,n,x,y,w,cols=2){let im=load(k);if(!im.naturalWidth)return;let q=im.width/cols;c.drawImage(im,n%cols*q,Math.floor(n/cols)*q,q,q,x-w/2,y-w/2,w,w)}
function icon(id,x,y,w){if(id!==6)return sprite('sym'+id,x-w/2,y-w/2,w,w);c.save();c.translate(x,y);c.scale(w/200,w/200);c.lineCap='round';for(let j=0;j<6;j++){c.rotate(Math.PI/3);for(let l of [25,14,5]){c.strokeStyle=l===25?'#144681':l===14?'#4cefff':'white';c.lineWidth=l;c.beginPath();c.moveTo(0,0);c.lineTo(0,-81);c.moveTo(-22,-66);c.lineTo(0,-45);c.lineTo(22,-66);c.stroke()}}c.restore()}
function fork(f){
 const b=f-36;
 return f<17?[54,54,54,52,52,51,51,49,49,46,46,43,43,0,0][Math.floor(f*15/17)]:f<23?0:f<26?23:f<29?26:f<31?29:b<13?31:b<19?40:b<25?43:b<30?46:b<35?49:b<41?51:b<48?52:54
}
function actor(id,side,act,t){
 let key=id+act,im=load(key);
 if(!im.naturalWidth){key=id+'idle';im=load(key);if(!im.naturalWidth)return}
 let [dur,seq]=meta[key],f=['idle','win','lose'].includes(act)?t%dur:Math.min(t,dur-1);
 let r=seq.findLast(a=>a[0]<=f)||seq[0];c.save();if(side!==+(id===1||id===2)){c.translate(941,0);c.scale(-1,1)}
 c.drawImage(im,...r.slice(1));c.restore()
}
function bg(){box(0,0,941,1672,0,grad(0,1672,'#251266','#080627'),null,0);for(let j=0;j<55;j++)text('✦',(j*137)%941,(j*251)%1672,10+6*Math.sin(clock/24+j),'#8662dd',0)}
function menu(){
 bg();text('CHOOSE YOUR FIGHTER',470,119,69);text('★ '+save.stars,180,242,52,'#ffdf32');btn('PIN SHOP',542,190,315,96,()=>go('shop'));
 for(let i=0;i<4;i++){let x=62+i%2*421,y=353+Math.floor(i/2)*505,on=hero===i,lock=i===3&&!save.wins;
 c.save();if(on)c.translate(0,-5*Math.sin(clock/13));box(x,y,393,459,46,grad(y,459,tint[i],'#241550'),on?'#ffdf48':'#6c62bd',on?13:6);icon(i,x+196,y+161,274);text(names[i],x+196,y+325,47);if(save.pins&1<<i)sheet('pins',i,x+335,y+54,102);
 zone(x,y,393,459,()=>{if(!lock){hero=i;sound('Tap')}else go('locked')});
 if(on)btn('PLAY',x+56,y+359,281,89,()=>go('profile'),'#ffee32');
 else text(lock?'WIN TO UNLOCK':'SELECT',x+196,y+403,lock?33:40,lock?'#ffe47b':'#b6efff');c.restore()}
 btn('HOW TO PLAY',174,1420,593,118,()=>go('help'));text('ROYAL DUEL',470,1614,40,'#9582d7',0)
}
function panel(){
 bg();btn('‹ BACK',43,43,244,90,()=>go('menu'));
 if(scene==='shop'){text('ROYAL PINS',470,235,84,'#ffd735');text('★ '+save.stars,470,342,58);
 names.forEach((n,i)=>{let x=77+i%2*410,y=427+Math.floor(i/2)*475,owned=save.pins&1<<i;
 box(x,y,365,424,40,'#201153',tint[i]);sheet('pins',i,x+182,y+145,230);text(n,x+182,y+292,40);btn(owned?'OWNED':'3 ★',x+57,y+330,250,75,()=>{if(!owned&&save.stars>=3){save.pins|=1<<i;save.stars-=3;store();sound('Star')}})});text('Win a duel to earn three stars.',470,1487,43);return}
 if(scene==='help'||scene==='locked'){text(scene==='help'?'HOW TO PLAY':'WIN TO UNLOCK',470,260,79,'#ffdd43');
 ['Match two or three in the middle row.','Portraits attack for the fighter shown,','even on the other player’s spin.','Pairs hit for 350. Triples hit for 500.','♥  Heal 150 or fully recover.','Shield blocks for 2 or 4 rival spins.','Ice gives 1 or 3 extra spins.','First to zero health loses.','Win once to unlock Wind Monkey.'].forEach((s,i)=>text(s,470,425+i*108,41));btn('GOT IT',200,1450,541,111,()=>go('menu'));return}
 text(names[hero],470,276,85);icon(hero,470,608,503);sheet('pins',hero,470,916,182);text(powers[hero],470,1097,66,'#ffdb39');desc[hero].forEach((s,i)=>text(s,470,1211+i*65,49));btn('FIGHT',177,1426,587,141,drawRival)
}
function drawRival(){rival=(hero+1+pick(3))%4;ids=[hero,rival];for(const k of Object.keys(art))if(/^[0-3]/.test(k)&&!ids.includes(+k[0])&&!k.endsWith('idle'))delete art[k];for(const i of ids)for(const a of ['atk','hit','win','lose','heal','block'])load(i+a);go('vs');sound('Roll')}
function versus(t){bg();let r=t<68?(hero+1+Math.floor(t/6)%3)%4:rival;
 [hero,r].forEach((id,i)=>{let y=408+858*i;box(0,y-420,941,836,10,grad(y-420,840,tint[id],'#240c4b'));icon(id,470,y,475+Math.min(64,t));text(names[id],470,y+(i?326:-326),77)});
 text('VS',470,841,220+20*Math.sin(t/9),'#ffcf00',22);if(t>=131)begin()}
function board(a){return Array.from({length:9},(_,i)=>(a[i%3]+Math.floor(i/3)+4)%5)}
function begin(){life=[1000,1000];guard=[0,0];turn=streak=0;fire=null;haunt=-1;grid=board([0,2,1]);go('ready')}
function spin(line=[pick(5),pick(5),pick(5)]){
 if(scene!=='ready')return;
 let [a,b,d]=line,change=haunt===b&&a!==b&&a!==d&&b!==d;haunt=-1
 let raw=board(line);if(change)d=b;
 let triple=a===b&&b===d,sym=a===b||a===d?a:b===d?b:-1,who=sym===0||sym===1?sym:turn,other=1-who,id=ids[who];
 if(streak&&who!==turn)sym=-1;
 let attack=sym===0||sym===1,blocked=(attack||sym===4)&&guard[other]>0,smash=blocked&&attack&&id===0;
 if(smash)blocked=false;
 let value=blocked?0:attack?(triple?500:350)/(smash?2:1):sym===2?Math.min(1000-life[who],triple?1000:150):sym===3?(triple?4:2):sym===4?(triple?3:1):0;
 let final=raw.slice();if(change)final[5]=b;
 let combo=false;
 if(attack&&id===2&&!blocked)final.fill(who,3,6);if(attack&&id===3&&!blocked){let from=[0,1,2,6,7,8].find(j=>final[j]===who);combo=!triple&&from!=null;let perm=[6,5,0,8,3,4,1,2,7];for(let i=3;i<6;i++)if(final[perm[i]]!==who){let j=[0,1,2,6,7,8].find(j=>final[perm[j]]===who);if(j!=null)[perm[i],perm[j]]=[perm[j],perm[i]]}final=perm.map(i=>final[i])}
 let tense=[0,1].some(i=>(a===i||b===i)&&life[1-i]<=(a===b?500:350)&&(!guard[1-i]||!ids[i]));
 let lead=139+(tense?32:0),hit=lead+(attack?[72,36,100,80][id]:32)
 roll={raw,final,sym,who,other,id,change,attack,blocked,smash,value,combo,lead,hit,stops:[45,65,90+(tense?32:0)],paid:false,before:life.slice(),bonus:[],end:sym<0?lead+36:hit+(blocked?215:145)}
 go('spin');sound('Roll')
}
function apply(r){
 let {attack,who,other,id,value,blocked,smash,change,sym}=r;
 if(smash)guard[other]=0;
 if(attack&&!blocked){life[other]=Math.max(0,life[other]-value);if(id===1)fire=[other,2];if(id===2&&!change)haunt=who}
 if(sym===2)life[who]+=value;
 if(sym===3)guard[who]=Math.max(value,guard[who]);
 r.after=life.slice();r.paid=true;sound(blocked?'Guard':smash?'Glass':attack?['Stone','Fire','Ghost','Wind'][id]:sym===3?'Guard':'Star')
}
function after(r){
 r.done=true;if(life.includes(0))return;
 function hurt(i,n){life[i]=Math.max(0,life[i]-n);r.bonus.push([i,n])}
 if(r.combo)hurt(r.other,90);
 if(fire&&!(r.attack&&r.id===1&&!r.blocked)){
 if(!guard[fire[0]]&&!life.includes(0))hurt(fire[0],25);if(--fire[1]<=0)fire=null}
}
function finish(){
 grid=roll.final;if(life.includes(0)){won=life[1]===0;go('result');sound(won?'Star':'Stone');return}
 if(guard[1-turn])guard[1-turn]--;
 if(streak)streak--;
 if(roll.sym===4&&!roll.blocked)streak=Math.max(streak,roll.value);
 if(!streak)turn=1-turn;go('ready')
}
function battle(t){
 let active=scene==='spin',r=active?roll:null,result=scene==='result',f=r?t-r.lead:-999,h=r?t-r.hit:-999;
 if(r){
 r.stops.forEach((n,i)=>{if(t>=n&&!r['s'+i]){sound('Stop');r['s'+i]=1}});
 if(f>=-33&&!r.ring&&r.sym>=0){sound('Match');r.ring=true}
 if(h>=0&&!r.paid)apply(r);
 if(h>=46&&!r.done)after(r)
 }
 c.fillStyle='#10082c';c.fillRect(0,0,941,1672);
 let divider=493-turn*8
 for(let side of [0,1]){
 let id=ids[side],left=!side,own=r&&r.who===side,impact=r&&r.other===side&&r.attack&&!r.blocked&&h>=0;
 c.save();c.beginPath();c.moveTo(side*941,0);c.lineTo(divider,0);c.lineTo(divider-74,551);c.lineTo(side*941,551);c.clip();
 c.fillStyle=grad(0,548,['#006bf9','#ff5a62','#6310b6','#007dda'][id],['#26fbff','#ffcb59','#fa80e1','#25eed6'][id]);c.fillRect(0,0,941,551)
 c.fillStyle='#32054b22';for(let i=0;i<23;i++){c.beginPath();c.arc(i*45,181,19,0,7);c.fill()}c.fillRect(0,191,941,28);
 let state='idle',local=clock;
 if(result){state=(won===left)?'win':'lose';local=t}
 else if(own&&r.attack&&f>=0){let delay=id===1?12:0;state=h>=delay&&r.blocked?'block':'atk';local=state==='block'?h-delay:f}
 else if(own&&r.sym===2&&f>=0){state='heal';local=f}
 else if(impact){state='hit';local=h}
 if(state==='atk'&&id===1)local=fork(f);
 if(state==='atk'&&id===1&&h>=56){state='idle';local=h-56}
 if(state==='atk'&&id>=2)local=f*(id===3?.78:.64)
 if(local>=meta[id+state][0]&&!['idle','lose','win'].includes(state)){state='idle';local=clock}
 let ice=!result&&((streak&&side!==turn)||(r&&r.sym===4&&!r.blocked&&!own&&h>=0));
 if(!result&&life[side]<250&&!impact)c.translate(0,Math.sin(clock/7)*5);if(impact)c.translate(14*Math.sin(h*1.7)*Math.max(0,1-h/24),0);
 if(ice)c.translate(3*Math.sin(clock*.7),0);
 if(turn===side&&!result){c.translate(left?244:710,545);c.scale(1.034,1.034);c.translate(left?-244:-710,-545)}
 actor(id,side,state,local);
 if(side!==turn&&!result){c.fillStyle='#10032d38';c.fillRect(-30,-30,1000,650)}
 if(ice){c.fillStyle='#6ff8ff70';c.fillRect(-20,0,990,600);icon(6,side?840:70,80,97)}
 c.restore()
 if(!result){
 let x=side?726:191,y=491
 if(guard[side]){c.save();c.shadowColor='#48efff';c.shadowBlur=23;box(side?493:12,13,436,519,74,'#00c9ff1a','#92f8ff',10);c.restore();text('GUARD '+guard[side],x,y,46,'#89ffff')}
 if(fire&&fire[0]===side)text('BURN '+fire[1],x,64,43,'#ffcb3c')
 if(haunt===side)text('POSSESS',x,68,43,'#ffaafe')
 }}
 c.fillStyle='#fff1dc';c.beginPath();c.moveTo(divider-8,0);c.lineTo(divider+8,0);c.lineTo(divider-66,548);c.lineTo(divider-82,548);c.fill();
 let hp=life.map((n,i)=>r&&r.paid?Math.round(r.before[i]+(r.after[i]-r.before[i])*clamp(h/24)+(n-r.after[i])*clamp((h-46)/14)):n)
 let split=clamp(941*hp[0]/Math.max(1,hp[0]+hp[1]),196,745)
 for(let i of [0,1]){
 let x=i?split:0,w=i?941-split:split
 box(x+5,554,w-10,114,14,grad(554,114,tint[ids[i]],'#441166'),'#fff4cd',8)
 text('♥ '+hp[i],x+w/2,611,Math.min(74,w/4.25),hp[i]<=250?'#ffe271':'white')
 if(i===turn&&!result)text('▲',x+w/2,666,48,'#ffdd18')
 }
 box(14,691,913,658,43,'#24103c','#ffedd3',12)
 c.save();c.beginPath();c.roundRect(22,699,897,642,36);c.clip()
 let stop=r&&t>=r.stops[2],show=stop&&f<20
 for(let j=0;j<3;j++){
 let x=165+j*305,moving=r&&t<r.stops[j],p=moving?t/r.stops[j]:1,u=(1-p)**1.55*(9+j*3),offset=(u%1)*218;
 if(j===1){c.fillStyle='#1b0632';c.fillRect(317,692,306,660)}
 for(let k=0;k<(moving?4:3);k++){
 let idx=k*3+j,num=moving?(r.raw[j]+k+Math.floor(u))%5:r?(f>24?r.final:r.raw)[idx]:grid[idx],id=num<2?ids[num]:num+2;
 let y=803+218*k-offset+(r&&!moving?10*Math.sin((t-r.stops[j])*.37)*clamp(1-(t-r.stops[j])/13):0);
 let win=stop&&r.sym>=0&&k===1&&(num===r.sym||r.change&&j===2)
 c.save();if((show&&r.sym>=0&&!win)||(streak&&num===1-turn))c.globalAlpha=.45
 if(win&&f<48){c.shadowColor=tint[id];c.shadowBlur=24;box(x-105,y-103,210,206,38,tint[id]+'48',tint[id],13);c.shadowBlur=0;box(x-100,y-98,200,196,33,null,'white',4);text('✦',x-99+198*clamp((f+43)/36),y-93,45,'#fff',0)}
 if(r&&r.id===3&&r.attack&&!r.blocked&&f>0&&f<48){let a=f/48*Math.PI*2;c.translate(470,1020);c.rotate(a);c.scale(1-.5*Math.sin(a/2),1-.5*Math.sin(a/2));c.translate(-470,-1020)}
 icon(id,x,y,win&&f<20?191+10*Math.sin(t*.25):183);
 if(streak&&num===1-turn)icon(6,x+55,y+48,71);
 c.restore()
 }}
 c.restore();
 if(r&&r.sym>=0){
 let x=r.who?704:218,xx=941-x,col=tint[r.attack?r.id:r.sym+2];
 if(f>=-21&&f<=12){let a=clamp((f+21)/33);for(let j=0;j<3;j++)if(r.raw[j+3]===r.sym||r.change&&j===2){let sx=165+j*305;c.save();c.shadowColor=col;c.shadowBlur=34;icon(r.attack?r.id:r.sym+2,sx+(x-sx)*a,1021-665*a,126-a*64);c.restore()}}
 if(r.attack&&h<0&&h>-(r.id===1?13:36)){let p=1+h/(r.id===1?13:36);c.save();c.shadowColor=col;c.shadowBlur=42;if(r.id<2)sheet('spells',r.id===1?5:1,x+(xx-x)*p,383,214,4);else sheet('pins',r.id,x+(xx-x)*p,383,215);c.restore()}
 if(h>=0&&h<45&&r.attack){if(r.id<2)sheet('burst',Math.min(3,Math.floor(h/11))+(r.id===1?4:0),xx,362,480,4);else for(let j=0;j<7;j++){let a=j*.898+h*.065;text('✦',xx+Math.cos(a)*(80+h*4),290+Math.sin(a)*(80+h*3),68-h,tint[r.id])}}
 if(h>=0&&h<82){
 let label=r.blocked?'BLOCK!':r.attack?(r.smash?'SHATTER ':'')+'−'+r.value:r.sym===2?'+'+r.value:r.sym===3?'GUARD':'FREEZE!'
 text(label,r.attack||r.sym===4?xx:x,430-h,65,'#fff6a2',10)}
 if(h>46)for(let [i,n] of r.bonus)text((n===90?'COMBO ':'BURN ')+'−'+n,i?711:215,313-(h-46),53,'#ffd83e')
 }
 let press=active&&!turn&&t<13,play=scene==='ready'&&!turn;
 c.save();if(!play&&!press)c.globalAlpha=.78;sprite('spin',0,1355+(press?14:0),941,317);c.restore()
 if(play)zone(100,1351,741,321,()=>spin())
 if(!result&&!play&&!press){
 box(272,1417,398,148,73,grad(1417,148,'#176ad1','#152555'),'#42daff',6)
 text(turn?'RIVAL TURN':streak?'EXTRA SPIN':'YOUR TURN',471,1490,48,'#fffbdf',6)
 }
 if(play&&streak)text('EXTRA SPIN × '+streak,470,1344,48,'#97faff')
 if(r&&r.attack&&!r.blocked&&r.id===2&&h>-5&&h<72){for(let j=0;j<5;j++){let a=j*Math.PI*.4+h*.057;let px=(r.other?711:224)+145*Math.cos(a),py=235+149*Math.sin(a);c.save();c.globalAlpha=clamp((72-h)/15);c.shadowBlur=23;c.shadowColor='#ff81fe';sprite('spirit',px-42,py-42,84,84);c.restore()}}
 if(result){box(0,682,941,990,0,'#0d0336dc',null,0);text(won?'VICTORY!':'DEFEAT',470,911,143,won?'#ffe239':'#e4dfff',20);text(won?'★ ★ ★':'💔',470,1100+10*Math.sin(t/12),128,'#ffcc00');btn(won?'➜':'↻',225,1370,491,162,()=>won?go('reward'):begin())}
 if(r&&t>r.end)finish();else if(scene==='ready'&&turn&&t>40)spin()
}
function reward(t){
 bg();text('★ '+(save.stars+(scene==='collect'?clamp(Math.floor((t-20)/14),0,3):0)),470,156,78,'#ffdf34');icon(hero,470,594,536);text('VICTORY!',470,932,125,'#ffcb32',15);
 for(let i=0;i<3;i++){let p=scene==='collect'?clamp((t-i*14)/34):0;text('★',470+(i-1)*225*(1-p),1165-1000*p,150-112*p,'#ffe432')}
 if(scene==='reward')btn('COLLECT',176,1397,589,135,()=>{go('collect');sound('Star')})
 else{if(t>67)text(save.wins?'THREE STARS!':'WIND MONKEY UNLOCKED!',470,1427,58,'#62ffff');if(t>141){save.wins++;save.stars+=3;store();go('menu')}}
}
function loop(n){clock+=Math.min(4,(n-last)*.06);last=n;let t=clock-start;buttons=[];
 if(scene==='menu')menu();else if(scene==='vs')versus(t);else if(['ready','spin','result'].includes(scene))battle(t);else if(['reward','collect'].includes(scene))reward(t);else panel();
 requestAnimationFrame(loop)}
function press(x,y){for(let [a,b,w,h,f] of buttons.slice().reverse())if(x>=a&&x<=a+w&&y>=b&&y<=b+h){sound('Tap');f();return}}
canvas.onpointerup=e=>{let b=canvas.getBoundingClientRect();press((e.clientX-b.left)/b.width*941,(e.clientY-b.top)/b.height*1672)}
document.querySelector('#sound').onclick=e=>{muted=!muted;e.target.textContent=muted?'Sound off':'Sound on'}
function home(){if(scene==='collect'||scene==='reward'||(scene==='result'&&won)){save.wins++;save.stars+=3;store()}if(scene!=='loading')go('menu')}
document.querySelector('#leave').onclick=home;
onkeydown=e=>{if(e.repeat||scene==='loading')return;if(e.key==='Escape')home();if(scene==='menu'&&/^[1-4]$/.test(e.key))press(185+421*((+e.key-1)%2),450+(+e.key>2?505:0));if(e.code==='Space'){e.preventDefault();if(scene==='menu')go('profile');else if(scene==='profile')drawRival();else if(scene==='ready'&&!turn)spin();else press(470,1440)}}
async function init(){meta=await(await fetch('states.json')).json();await Promise.all(['sym0','sym1','sym2','sym3','sym4','sym5','spin','pins'].map(k=>load(k).decode()));for(let k of ['0idle','1idle','2idle','3idle','spells','burst','spirit'])load(k);document.querySelector('#msg').remove();go('menu');requestAnimationFrame(loop)}
init().catch(()=>document.querySelector('#msg').textContent='Could not load the arena. Reload to retry.')
