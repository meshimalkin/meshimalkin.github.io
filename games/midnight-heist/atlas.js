// Map rendering from App/Gallery-v21 with the portfolio camera replacing level navigation.
(()=>{
let topArt,bottomArt,rider
const cleared=false,returning=-10
const canvas=document.querySelector('#routeView'),c=canvas.getContext('2d'),W=1060,H=W*9/16,limit=2402-H,$=s=>document.querySelector(s),sin=Math.sin;
const coords=[[433,116],[516,422],[699,600],[555,872],[282,985],[438,1130],[742,1220],[575,1390],[282,1495],[550,1600],[780,1710],[335,1840],[533,1956]];
function grad(a,b,d,e,...colors){let g=c.createLinearGradient(a,b,d,e);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
function path(d,col,width=0){let p=new Path2D(d);if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke(p)}else{c.fillStyle=col;c.fill(p)}}
function oval(x,y,a,b,col,stroke,w=1,r=0){c.beginPath();c.ellipse(x,y,a,b,r,0,Math.PI*2);c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
function sprite(x,y,w,h,r,dx=x,dy=y){c.save();c.translate(dx,dy);c.scale(1060/1672,1060/1672);c.beginPath();c.roundRect(0,0,w,h,r);c.clip();c.drawImage(ui,-x,-y);c.restore()}
// Sample the route by distance so the braid stays evenly spaced through bends.
const cables=new Map();
function rope(d,dynamic=false){
 let cached=cables.get(d);
 if(!cached){
  const p=document.createElementNS('http://www.w3.org/2000/svg','path');
  p.setAttribute('d',d);
  const n=p.getTotalLength(), count=dynamic?47:Math.round(n/7.6);
  let grooves=new Path2D(),shine=new Path2D();
  for(let j=0;j<count;j++){
   const s=(j+.5)*n/count,m=p.getPointAtLength(s),b=p.getPointAtLength(s+1);
   let a=Math.atan2(b.y-m.y,b.x-m.x),u=Math.cos(a),v=Math.sin(a);
   for(let [line,h] of [[grooves,0],[shine,1.2]]){
    line.moveTo(m.x+u*(h+2.9)+3.2*v,m.y+v*(h+2.9)-3.2*u);
    line.quadraticCurveTo(m.x+u*(h-1),m.y+v*(h-1),m.x+u*(h-2.9)-3.2*v,m.y+v*(h-2.9)+3.2*u);
   }
  }
  cached=[new Path2D(d),grooves,shine];if(!dynamic)cables.set(d,cached)
 }
 const [line,grooves,shine]=cached;
 for(const [width,ox,oy,tone] of [[11,0,1.5,'#03042170'],[8.6,0,0,'#080819'],[6.8,0,0,'#33304c'],[5,.45,-.42,'#716c85'],[3,.72,-.7,'#a29cb0'],[1.35,.85,-.9,'#d9d7e9']]){
  c.save();c.translate(ox,oy);c.lineWidth=width;c.strokeStyle=tone;c.stroke(line);c.restore()
 }
 c.lineWidth=1.35;c.strokeStyle='#110c25b5';c.stroke(grooves);c.lineWidth=.78;c.strokeStyle='#fcf7ff77';c.stroke(shine)
}
function finishedPin(n,r,t){
 const metal=grad(-14,-26,14,27,'#975629','#f1bc6c','#fff2bd','#b97638','#6c391d','#d69a54','#ffe4a0','#95542b');
 c.shadowColor='#000920aa';c.shadowBlur=9;c.shadowOffsetY=5;
 oval(0,0,r,r,metal,'#080e29',2);
 c.shadowBlur=c.shadowOffsetY=0;
 oval(0,0,26.8,26.8,'#603613','#ffdd99',.8);
 oval(0,0,25.3,25.3,grad(-11,-24,10,24,'#bd7b3f','#e7ae64','#f9d58e','#e8b467','#c88742'),'#9b5d27',.6);
 c.save();c.beginPath();c.arc(0,0,25,0,2*Math.PI);c.clip();
 const dx=(t%4.4-.55)*116;
 if(Math.abs(dx)<53){c.fillStyle=grad(dx-14,-6,dx+14,6,'#fff6d500','#fff4c85c','#fff6d500');c.fillRect(-26,-26,52,52)}
 c.restore();
 c.save();for(let j=0;j<12;j++){c.rotate(Math.PI/6);path(j%3?'M0 -24V-22.3':'M0 -24.5V-20.9','#73401d99',j%3?.8:1.35)}c.restore();
 c.textAlign='center';c.font='italic 1000 36px Arial, sans-serif';
 c.fillStyle='#fff0b5';c.fillText(n,-.6,13);c.fillStyle='#111a35';c.fillText(n,-.6,11.9);
}

function node(n,x,z,t){c.save();c.translate(x,z);let gold=n==1||(cleared&&n==2),live=n==(cleared?3:2),r=gold?30:live?48:44;
const phase=t-returning;
if(n===2&&cleared&&phase<1.1){
 const a=Math.min(1,phase/.75),b=1+.55*Math.exp(-5*a)*Math.cos(a*9);
 c.scale(b,b);
 for(let i=0;i<10;i++){let d=i*Math.PI/5;flare(Math.cos(d)*(35+a*43),sin(d)*(35+a*43),8*sin(a*Math.PI),'#ffe7a1')}
}
if(n===3&&cleared&&phase<1.4){
 const a=Math.min(1,Math.max(0,(phase-.45)/.75));
 c.save();c.globalAlpha=sin(a*Math.PI);oval(0,0,45+35*a,45+35*a,'transparent','#34ffff',3*(1-a));c.restore();
}
if(gold){finishedPin(n,r,t);c.restore();return}
if(live){
 const k=1+.025*sin(t*3);c.scale(k,k);c.shadowColor='#00efff';c.shadowBlur=24+7*sin(t*3)
}
else{c.shadowColor='#000920';c.shadowBlur=10;c.shadowOffsetY=6}
oval(0,0,r,r,grad(0,-r,0,r,...(live?['#fff','#00f5ff','#00a9fa']:['#c6e2ff','#6888b9','#405889'])),'#060e25',2);
c.shadowBlur=c.shadowOffsetY=0;oval(0,0,r-(live?8:5),r-(live?8:5),grad(0,-r,0,r,...(live?['#00508a','#02112d','#002b59']:['#25416a','#102447','#182e54'])),live?'#00ffff':'#051231',2);
c.textAlign='center';c.font='italic 1000 '+(n>9?43:53)+'px Arial, sans-serif';c.lineWidth=3;c.strokeStyle='#04091c';
let cx=0,baseline=r*.39;
if(live){
 c.textAlign='left';
 const m=c.measureText(String(n));
 cx=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2;
 baseline=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
}
c.strokeText(n,cx,baseline);c.fillStyle='#fff7e7';c.fillText(n,cx,baseline);c.restore()}
// Two independent damped chains. Pre-roll one periodic steady state for identical
// poses at the same timestamp in the live map and offline export.
const freq=2*Math.PI*30/88,period=2*Math.PI/freq,frames=360;
function angle(q){return .105*sin(q)+.013*sin(2*q-.3)}
function simulate(length){
 const links=Array.from({length:4},()=>({a:0,v:0})),dt=period/frames,cycle=[];
 for(let i=-frames*6;i<frames;i++){
   const q=i*freq*dt;
   let drive=angle(q)*3.3+.038*sin(2*q-.9);
   for(let j=0;j<4;j++){
     const link=links[j],omega=(9.5-j*.9)/length;
     link.v+=dt*(omega*omega*(drive-link.a)-1.24*omega*link.v);
     link.a+=link.v*dt;
     drive=link.a;
   }
   if(i>=0)cycle.push(links.map(l=>l.a))
 }
 return t=>{
   const f=(t%period)*frames/period,i=Math.floor(f)%frames;
   return cycle[i].map((a,j)=>a+(cycle[(i+1)%frames][j]-a)*(f%1))
 }
}
const short=simulate(1.1),long=simulate(1.65);
// Both edges and the fold of each tail use the same continuous twist field.
// Rest outlines use shared tangents on either side of each cubic join.
function sampleCurve(d){
 const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);
 const n=p.getTotalLength(),m=Math.ceil(n/4);
 return Array.from({length:m+1},(_,i)=>{const {x,y}=p.getPointAtLength(n*i/m);return [x,y]})
}
const silks=[
 ['M560 583C445 637 399 538 305 487C136 395 6 631 178 688',
 'M178 688C118 590 222 551 328 613C424 669 498 678 560 621',
 'M565 612C463 693 383 574 270 554C190 540 124 610 178 688C154 568 239 572 321 622Q493 730 565 612'],
 ['M572 610C483 705 401 614 295 641C113 687 121 842 257 889C391 935 355 1010 298 999',
 'M298 999C396 1077 493 920 387 843C284 768 356 710 431 726Q512 745 574 637',
 'M555 637C463 779 357 621 283 754Q232 841 362 918C257 798 381 698 436 728Q507 742 555 637']
].map(t=>t.map(sampleCurve));
function scarf(t,a){
 for(let i=0;i<2;i++){
  const chain=(i?long:short)(t),originX=551,originY=615;
  const guide=Array.from({length:601},(_,n)=>{
   const r=Math.min(1,n/490),s=r*3,j=Math.min(2,Math.floor(s)),f=s-j;
   const mix=(1-Math.cos(f*Math.PI))*.5;
   const bend=chain[j]*(1-mix)+chain[j+1]*mix;
   const theta=(.63+.32*r)*(.32*bend+.68*chain[2]-a)+.052*r*r*sin(2*freq*t-2*r-i);
   return [Math.cos(theta),sin(theta)]
  });
  function place([x,y]){
   const u=x-originX,v=y-originY,len=Math.hypot(u,v),k=Math.floor(len),f=len-k;
   const [C,S]=guide[k],[D,T]=guide[k+1],cs=C+(D-C)*f,sn=S+(T-S)*f;
   return [originX+u*cs-v*sn,originY+u*sn+v*cs]
  }
  const [upper,lower,fold]=silks[i].map(pts=>pts.map(place));
  function stroke(pts){const line=new Path2D;for(const [x,y] of pts)line.lineTo(x,y);return line}
  const band=stroke([...upper,...lower]);band.closePath();
  const [u,v]=place([218,i?762:545]),g=c.createRadialGradient(u,v,6,u,v,350);
  ['#258eff','#1048ff','#002ac8','#060d68','#050831'].forEach((s,i)=>g.addColorStop(i/4,s));
  path(band,'#070429',15);path(band,g);
  c.save();c.clip(band);path(stroke(fold),'#02064266');
  const edge=stroke(upper);
  path(edge,'#9367ff99',37);path(edge,grad(u-105,v,u+239,v,'#ffbb50','#fff4d9','#849bff','#335bff00'),17);c.restore()
 }
}
// Pivot through the first pin. The line enters the top glove and leaves
// between the two boots. Painted cable ends are excluded from the body layer.
const riderMask=new Path2D('M0 0H825V322H1254V1254H1180L963 960L931 939L925 950L898 1003V1254H455V790L523 694Q544 654 571 644Q508 636 472 604Q395 623 359 535L347 459L295 431H0Z');
// Local contours follow the two eye sockets. The idle loop has two swings.
function blink(t){
 const phase=t%(2*period),elapsed=phase-1.37;
 if(elapsed<0||elapsed>.205)return;
 const ease=x=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,x)));
 const closed=elapsed<.092?ease(elapsed/.077):1-ease((elapsed-.092)/.113);
 for(const [x,y,rx,ry,rot] of [[611,532,92,76,-.54],[748,451,50,83,-.12]]){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(rx,ry);
  c.beginPath();c.ellipse(0,0,1,1,0,0,Math.PI*2);c.clip();
  const slit=closed>.72?0:1.25*(1-closed)**2,h=.04;
  const lid=grad(0,-1,0,1,'#101333','#07091d','#040619');
  path('M-1 -1H1V'+(h-slit)+' Q0 '+(.37-slit)+' -1 '+(h-slit)+'Z',lid);
  path('M-1 1H1V'+(h+slit)+' Q0 '+(.37+slit)+' -1 '+(h+slit)+'Z',lid);
  if(closed>.72){c.globalAlpha=.65+.35*(closed-.72)/.28;c.shadowBlur=4;c.shadowColor='#0dfbff';path('M-.74 .1Q0 .4 .74 .1','#40f8ff',.11)}
  c.restore()
 }
}

function routeIndex(){return cleared?1:0}
function swing(t){
 const segment=routeIndex();
 if(segment===2)rope('M516 422C560 520 630 594 699 600');
 const a=angle(freq*t)*.77-(segment===2?-.105:cleared?.43:0),k=segment===2?.172:cleared?.16:.196,cs=Math.cos(a),sn=sin(a);
 const [x,z]=coords[segment],anchorX=977,anchorY=-108;
 function pt(u,v){u-=anchorX;v-=anchorY;return [x+k*(u*cs-v*sn),z+k*(u*sn+v*cs)]}
 const d='M'+[x,z]+'L'+pt(854,374)+'C'+[pt(789,630),pt(812,808),pt(922,935)]+'C'+[pt(1032,1062),...(segment===2?[603,850,555,872]:cleared?[636,600,699,600]:[473,380,516,422])];
 rope(d,true);
 c.save();c.translate(x,z);c.rotate(a);c.scale(k,k);c.translate(-anchorX,-anchorY);
 scarf(t,angle(freq*t)*.77);c.clip(riderMask);c.drawImage(rider,0,0);blink(t);c.restore()
}
// Material pass for the map. Pigment and pools of light are in paper coordinates.
// Snapshot the ink response once, leaving all the moving foreground layers untouched.
let litPlan,gilt;
function preparePlan(){
 const layer=()=>{const el=document.createElement('canvas');el.width=W;el.height=2402;return el};
 litPlan=layer();gilt=layer();
 const pen=litPlan.getContext('2d'),metal=gilt.getContext('2d');
 pen.drawImage(topArt,0,0,W,2,0,0,W,56);pen.drawImage(topArt,0,55);
 // Offset the transition around the dome so the two clock faces never overlap.
 const wing=layer(),wc=wing.getContext('2d');
 wc.drawImage(bottomArt,0,918);
 wc.globalCompositeOperation='destination-in';
 const seam=wc.createLinearGradient(520,1002,524,1036);
 seam.addColorStop(0,'transparent');seam.addColorStop(1,'black');
 wc.fillStyle=seam;wc.fillRect(0,918,W,1484);
 pen.drawImage(wing,0,0);
 try{pen.getImageData(0,0,1,1)}catch(e){if(e.name==='SecurityError')return;throw e}
 const data=pen.getImageData(0,930,W,1472),shine=metal.createImageData(W,1472),p=data.data,l=shine.data;
 function step(a,b,t){const n=Math.min(1,Math.max(0,(t-a)/(b-a)));return n*n*(3-2*n)}
 for(let y=12;y<1484;y++)for(let x=0;x<W;x++){
  const i=((y-12)*W+x)*4,R=p[i],G=p[i+1],B=p[i+2],ink=step(24,214,R);
  const dist=(u,v,w,h=w)=>((x-u)/w)**2+((y-v)/h)**2;
  const wash=(u,v,w,h)=>Math.exp(-dist(u,v,w,h));
  const spot=(u,v,r,fade)=>1-step(1,(1+fade/r)**2,dist(u,v,r));
  if(y<630){
   const works=step(55,120,y)*(1-step(542,565,y))*Math.max(
    spot(813,360,247,28),spot(611,536,112,10),spot(764,554,49,10),
    spot(975,484,55,14),wash(976,268,14,270),wash(98,205,62,92));
   const pool=wash(758,363,360,228)+.64*wash(586,514,144,85)+.54*wash(99,207,62,87);
   const gleam=.5+.5*Math.cos(.023*x+.014*y+.6*Math.sin(y*.034));
   const mix=works*ink;
   p[i]=R+(255-R)*mix+29*pool;
   p[i+1]=G+(124+ink*44+gleam*48-G)*mix+7*pool;
   p[i+2]=B+(25+gleam*67+ink*24-B)*mix-7*pool;
   l[i]=255;l[i+1]=217;l[i+2]=104;l[i+3]=Math.round(mix*182);
  }
  if(y>550){
   const safe=spot(758,705,83,20),sketch=wash(778,856,81,49);
   const rim=wash(530,1195,406,308),glass=wash(530,1202,230,176);
   const ring=Math.exp(-((Math.sqrt(dist(528,1228,308)) - 1)**2)*95);
   const reflection=wash(527,1444,390,50);
   const red=.29*safe+.37*sketch+.18*wash(240,676,274,93)+.85*rim+.48*reflection;
   const pink=Math.min(.92,.69*safe+sketch+.53*ring+.48*glass+.35*reflection);
   const paper=1-ink;
   p[i]=R+(255-R)*ink*pink+paper*(68*red+56*glass+14*ring);
   p[i+1]=G-ink*pink*80-paper*(11*red+9*glass);
   p[i+2]=B+pink*ink*(189-B)+paper*(16*red+22*glass);
  }
 }
 pen.putImageData(data,0,930);metal.putImageData(shine,0,930)
}
function lightMap(t,scroll){
 if(!litPlan)preparePlan();
 c.drawImage(litPlan,0,0);c.fillStyle='#0012422b';c.fillRect(0,0,W,2402);
 c.save();c.globalCompositeOperation='screen';
 if(scroll>340&&scroll<1490){
  // The brass catches light as the viewer descends past the clock.
  c.globalAlpha=.09+.24*Math.exp(-(((scroll-998)/123)**2))+.04*Math.sin(t*2);
  c.drawImage(gilt,0,0)
 }
 if(scroll>1320){
  c.globalAlpha=(.13+.04*Math.sin(t*2.4))*Math.min(1,(scroll-1320)/350);
  const glow=c.createRadialGradient(525,2102,24,525,2102,302);
  glow.addColorStop(0,'#ff8fc4');glow.addColorStop(.5,'#ff3089');glow.addColorStop(1,'#ff187100');
  c.fillStyle=glow;c.fillRect(210,1790,630,612)
 }
 c.restore()
}

function draw(t,scroll){
c.setTransform(canvas.width/W,0,0,canvas.width/W,0,0);c.lineCap='round';c.lineJoin='round';
c.save();c.translate(0,-scroll);
lightMap(t,scroll);if(cleared)rope("M433 116Q403 335 516 422");
let d='M469 -25L433 116';rope(d);
d='M699 600';
if(!cleared)rope('M516 422C560 520 630 594 699 600');
if(routeIndex()!==2)rope('M699 600C718 718 658 818 555 872');
d='M555 872';for(let i=4;i<13;i++){let [x,z]=coords[i],[u,v]=coords[i-1],[l,m]=coords[i-2],[h,k]=coords[i+1]||[x,z+120];d+='C'+[i===4?457:u+(x-l)/6,i===4?926:v+(z-m)/6,x-(h-u)/6,z-(k-v)/6,x,z].join(' ')}
rope(d);
if(scroll<960)swing(t);if(cleared&&scroll<500){label('REPLAY',429,430,16,'#ffe8ac')}
coords.forEach(([x,z],i)=>{if(z>scroll-92&&z<scroll+H+56)node(i+1,x,z,t)});
if(scroll>1350)for(let [x,z,i] of [[400,2078,0],[611,2048,1.9],[533,2206,3.8],[664,2101,4.7]]){let r=Math.pow(Math.max(0,sin(t*2+i)),9);if(r>.01){c.save();c.translate(x,z);c.scale(r,r);c.shadowBlur=16;c.shadowColor='#ffb5f1';path('M0 -33Q1 -2 24 0Q2 2 0 33Q-1 2 -24 0Q-2 -2 0 -33','#fff');c.restore()}}
 c.restore()
}
const depth=$('#depth'),tour=$('#tour'),overview=$('#overview canvas'),windowBox=$('#overview i')
const buttons=[...document.querySelectorAll('#routes button')]
const maps=[
 ['Level selection','Gold marks a cleared floor. Cyan marks the next job. Follow the rope to the vault.'],
 ['03 · Level concept','I staggered the portraits on opposite walls so the player has to watch both sides.'],
 ['04 · Level concept','The planets hang at different heights. The gaps between them set the rhythm of the descent.']
]
const images=['plan-entry','plan-vault','plan-rider','Portraits','Observatory'].map(name=>{const img=new Image;img.src='media/'+name+'.png';return img})
let ready=false,index=0,active=false,running=false,clock=0,last=0,raf=0
const still=matchMedia('(prefers-reduced-motion: reduce)')
function show(){
 if(!ready)return
 const f=depth.value/1000;depth.style.setProperty("--fill",f*100+"%")
 if(index===0)draw(clock,limit*f)
 else{
  const image=images[index+2],h=image.width*9/16
  c.setTransform(1,0,0,1,0,0)
  c.drawImage(image,0,f*(image.height-h),image.width,h,0,0,canvas.width,canvas.height)
 }
 const layer=index?images[index+2]:litPlan
 const portion=layer.width*9/16/layer.height
 windowBox.style.height=portion*100+'%'
 windowBox.style.top=(1-portion)*f*100+'%'
 $('#distance').value=Math.round(f*100)+'%'
}
function stop(){running=false;tour.textContent='▶';tour.setAttribute('aria-label','Preview descent')}
function update(ms){
 raf=0
 if(!ready||!active||document.hidden||document.querySelector('dialog').open)return
 if(ms-last>=1000/12){
  const dt=Math.min(.125,(ms-last)/1000);last=ms
  if(!still.matches)clock+=dt
  if(running){depth.value=+depth.value+dt*65;if(+depth.value>=1000)stop()}
  show()
 }
 if(running||(!index&&!still.matches))start()
}
function start(){if(!raf)raf=requestAnimationFrame(update)}
function choose(i){
 stop();index=i;depth.value=0
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 $('#mapType').textContent=maps[i][0];$('#mapDetail').textContent=maps[i][1]
 if(!ready)return
 show()
 const layer=index?images[index+2]:litPlan
 overview.width=238;overview.height=Math.round(238*layer.height/layer.width)
 const mini=overview.getContext('2d')
 mini.drawImage(layer,0,0,overview.width,overview.height)
 if(index===0){
  mini.save()
  mini.scale(overview.width/W,overview.height/layer.height)
  mini.beginPath()
  for(const [x,y] of coords)mini.lineTo(x,y)
  mini.strokeStyle='#020b21';mini.lineWidth=17;mini.stroke()
  mini.strokeStyle='#c3d9ed';mini.lineWidth=6;mini.stroke()
  coords.forEach(([x,y],n)=>{
   mini.beginPath();mini.arc(x,y,n===1?30:20,0,Math.PI*2)
   mini.fillStyle=n===0?'#ffd68a':n===1?'#53ecee':'#daeaff'
   mini.strokeStyle='#011230';mini.lineWidth=7;mini.fill();mini.stroke()
  })
  mini.restore()
 }
 start()
}
buttons.forEach((b,i)=>b.onclick=()=>choose(i))
tour.onclick=()=>{if(running)return stop();if(+depth.value>=1000)depth.value=0;running=true;tour.textContent='Ⅱ';tour.setAttribute('aria-label','Pause descent');start()}
depth.oninput=()=>{stop();show()}
const rail=$('#overview')
function locate(e){
 const r=rail.getBoundingClientRect(),h=windowBox.offsetHeight
 stop();depth.value=(e.clientY-r.top-h/2)*1000/(r.height-h);show()
}
rail.onpointerdown=e=>{rail.setPointerCapture(e.pointerId);locate(e)}
rail.onpointermove=e=>{if(rail.hasPointerCapture(e.pointerId))locate(e)}
new IntersectionObserver(([entry])=>{active=entry.isIntersecting;start()}).observe(canvas)
document.addEventListener('visibilitychange',start)
$('dialog').addEventListener('close',start)
still.addEventListener('change',start)
Promise.all(images.map(img=>img.decode())).then(()=>{[topArt,bottomArt,rider]=images;ready=true;choose(index)})
})()
