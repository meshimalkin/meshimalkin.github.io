import {turntable} from './turntable.js?v=cycles1'
import {orbitMaterials,crystalGlints} from './orbit.js?v=edge1'
import * as T from './three.module.min.js'
import {slab,gem} from './glass.js?v=corner3'
import {makeDiamond} from './diamond.js'
const $=sel=>document.querySelector(sel)
const load=async (id,suffix="Shape")=>{
 const raw=await (await fetch(new URL(id+suffix+'.json?v=cycles1',import.meta.url))).json()
 const g=new T.BufferGeometry()
 for(const [key,prop,n] of [['vertices','position',3],['normals','normal',3],['light','transmission',1],['blue','spectrum',1]]){
  if(raw[key]?.length)g.setAttribute(prop,new T.Float32BufferAttribute(raw[key],n))
 }
 g.userData.ior=raw.ior;g.userData.inner=raw.inner;g.userData.tones=raw.tones;g.setIndex(raw.indices)
 return g
}
function studio(host){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,40)
 const eye={value:new T.Vector3()}
 const blank=new T.DataTexture(new Uint8Array(16),2,2)
 blank.needsUpdate=true
 const shared={eye,players:{value:[new T.Vector3(6,0,6),new T.Vector3(-6,0,-6)]},mirror:{value:blank}}
 const tiles=[0,1,2].map(owner=>{const m=slab(shared,.442);m.uniforms.owner.value=owner;return m})
 const cubes=[false,true].map(warm=>gem(eye,warm))
 let render=()=>{}
 const canvas=renderer.domElement
 host.append(canvas)
 function draw(angle,pitch,width,height){
  const w=host.clientWidth,h=host.clientHeight
  if(!w||!h)return
  const aspect=w/h
  const half=Math.max(height,width/aspect)/2
  cam.top=half;cam.bottom=-half;cam.right=half*aspect;cam.left=-cam.right
  const dir=eye.value.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch))
  cam.position.copy(dir).multiplyScalar(7);cam.lookAt(0,0,0);cam.updateProjectionMatrix()
  renderer.render(scene,cam)
 }
 const resize=new ResizeObserver(()=>{
  renderer.setPixelRatio(Math.min(2,devicePixelRatio))
  renderer.setSize(host.clientWidth,host.clientHeight,false)
  render()
 })
 resize.observe(host)
 return {scene,tiles,cubes,draw,canvas,renderer,bind(fn){render=fn;fn()}}
}
function board([tile,cube,jewel]){
 const host=$('#ruleBoard'),s=studio(host)
 const target=makeDiamond('#ffffff').gem;target.geometry=jewel
 const cells=[]
 for(let i=0;i<9;i++){
  const t=new T.Mesh(tile,s.tiles[0])
  t.position.set((i%3-1)*1.036,0,(Math.floor(i/3)-1)*1.036)
  s.scene.add(t);cells.push(t)
 }
 const objects=s.cubes.map(m=>new T.Mesh(cube,m))
 s.scene.add(target,...objects)
 target.scale.setScalar(.82);target.position.y=.65
 const rim=new T.LineBasicMaterial({color:0xffffff})
 for(let n=0;n<4;n++){
  const edge=new T.Mesh(new T.BoxGeometry(.53,.022,.026),rim)
  const pivot=new T.Group();edge.position.set(0,.015,.405);pivot.add(edge)
  pivot.rotation.y=n*Math.PI/2;s.scene.add(pivot)
 }
 const pulse=(t)=>t<=0||t>=1?0:Math.sin(Math.PI*t)**2
 const ease=t=>t*t*(3-2*t)
 const clamp=t=>Math.max(0,Math.min(1,t))
 const effect=new T.Group();s.scene.add(effect)
 const arc=new T.Mesh(new T.RingGeometry(.95,1,64),new T.MeshBasicMaterial({color:0x96fbff,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}))
 arc.rotation.x=-Math.PI/2;effect.add(arc)
 const shade=new T.Mesh(new T.CircleGeometry(.29,32),new T.MeshBasicMaterial({color:0x00104c,transparent:true,depthWrite:false}))
 shade.rotation.x=-Math.PI/2;effect.add(shade)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d'),glow=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [x,c] of [[0,'#ffffff'],[.18,'#a6f6ff'],[.5,'#297dff77'],[1,'#1440ff00']])glow.addColorStop(x,c)
 ctx.fillStyle=glow;ctx.fillRect(0,0,128,128)
 const tex=new T.CanvasTexture(canvas)
 const sparks=Array.from({length:24},()=>{
  const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  effect.add(sprite);return sprite
 })
 function reset(){
  effect.visible=false;target.scale.setScalar(.82);target.position.y=.65;rim.color.set(0xffffff)
  objects[0].scale.setScalar(1)
 }
 let step=0,frame=0
 function render(){
  target.quaternion.setFromEuler(new T.Euler(-.75,.785,0,'YXZ'))
  s.draw(.785,.75,4.85,3.92)
 }
 function paint(next,animate){
  cancelAnimationFrame(frame)
  const hops=next===1&&animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  step=next;reset()
  const p=next===0?2:next===1?1:8,r=next===2?3:6
  objects[0].position.copy(cells[p].position);objects[1].position.copy(cells[r].position)
  objects.forEach(o=>o.position.y=.245)
  function finish(){
   const owners=[[0,0,1,1,0,1,2,1,0],[0,1,1,1,0,1,2,1,0],[2,2,2,2,0,2,0,2,1]][next]
   cells.forEach((t,i)=>t.material=s.tiles[owners[i]])
   target.material.uniforms.tint.value.set(['#ffffff','#08aaff','#ff7308'][next])
   render()
  }
  if(!hops)return finish()
  cells.forEach((cell,i)=>cell.material=s.tiles[[0,0,1,1,0,1,2,1,0][i]])
  target.material.uniforms.tint.value.set(0xffffff)
  effect.visible=true
  const start=performance.now()
  function hop(now){
   const ms=now-start,u=clamp((ms-96)/340),land=(ms-436)/448
   const h=1-.166*pulse(ms/124)+.138*pulse((ms-80)/165)+.064*pulse((ms-320)/115)-.18*pulse((ms-431)/136)+.048*pulse((ms-525)/155)
   const w=1/Math.sqrt(h)
   const x=1.036*(1-ease(u)),y=.237*h+.61*4*u*(1-u)
   objects[0].scale.set(w,h,w);objects[0].position.set(x,y,-1.036)
   shade.position.set(x,.014,-1.036);shade.material.opacity=(1-.8*4*u*(1-u))*.52*(1-clamp(land*3))
   shade.scale.setScalar(.94-.33*4*u*(1-u))
   const v=clamp(land)
   if(land>=0){
    cells[1].material=s.tiles[1]
    target.material.uniforms.tint.value.set(0xffffff).lerp(new T.Color('#08aaff'),ease(clamp(land*2.3)))
    target.scale.setScalar(.82+.105*pulse(land*1.45));target.position.y=.65+.115*pulse(land*1.2)
    rim.color.set(0xffffff).lerp(new T.Color(0x52faff),pulse(land))
   }
   arc.position.set(0,.024,-1.036);arc.scale.setScalar(.16+.52*(1-(1-v)**3));arc.material.opacity=pulse(v*1.25)
   sparks.forEach((sp,j)=>{
    const a=j*2.39996,q=clamp((ms-436-j%4*14)/365)
    if(j<8){
     const t=clamp(u-j*.024)
     sp.position.set(1.036*(1-ease(t)),.15+.60*4*t*(1-t),-1.036)
     sp.scale.setScalar(.35-j*.024);sp.material.opacity=.56*pulse(u)
    }else if(j===8){
     sp.position.set(0,.30,-1.036);sp.scale.setScalar(1.21);sp.material.opacity=.9*pulse(v*3.2)
    }else{
     const r=.16+.52*q
     sp.position.set(Math.cos(a)*r,.06+4*q*(1-q)*(.20+.085*(j%4)),Math.sin(a)*r-1.036)
     sp.scale.setScalar(.095+.066*pulse(q));sp.material.opacity=pulse(q)
    }
   })
   if(ms<900){render();frame=requestAnimationFrame(hop)}else{reset();finish()}
  }
  frame=requestAnimationFrame(hop)
 }
 s.bind(render);paint(0)
 const steps=[...document.querySelectorAll('.rule-step')]
 steps.forEach((button,i)=>button.onclick=()=>{
  steps.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
  $('#state').textContent=button.dataset.state;paint(i,true)
 })
 host.classList.add('ready')
}
function lightDemo(geo){
 const host=$('#lightDemo'),s=studio(host)
 const piece=new T.Mesh(geo[0],s.tiles[0]);piece.position.y=.221;s.scene.add(piece)
 // Share the tile material and camera with the power interaction.
 const preview=s.renderer, shot=new T.OrthographicCamera(-.76,.76,.59,-.59,.01,40)
 shot.position.set(1,.95,1);shot.lookAt(0,0,0)
 s.tiles[0].uniforms.eye.value.copy(shot.position).normalize()
 preview.setSize(512,398,false)
 for(const i of [0,1]){
  piece.material=s.tiles[i];preview.render(s.scene,shot)
  document.querySelector('#powers').style.setProperty(i?'--claimed':'--bare','url('+s.canvas.toDataURL()+')')
 }
 const pawn=new T.Mesh(geo[1],s.cubes[0])
 piece.visible=false;s.scene.add(pawn)
 shot.zoom=1.48;shot.updateProjectionMatrix();preview.render(s.scene,shot)
 document.querySelector('#powers').style.setProperty('--pawn','url('+s.canvas.toDataURL()+')')
 s.scene.remove(pawn);piece.visible=true
 const lines=new T.Group();s.scene.add(lines)
 for(let j=0;j<4;j++){
  const line=new T.Mesh(new T.BoxGeometry(.68,.014,.029),new T.MeshBasicMaterial({color:0xd2ffff}))
  const group=new T.Group();group.rotation.y=j*Math.PI/2;group.add(line)
  line.position.set(0,.23,.396);lines.add(group)
 }
 const tabs=[...document.querySelectorAll('[data-light]')]
 const draw=()=>s.draw(Math.PI/4,.59,1.83,1.42)
 s.bind(draw)
 tabs.forEach((b,i)=>b.onclick=()=>{
  tabs.forEach(k=>k.setAttribute('aria-pressed',String(k===b)))
  piece.material=s.tiles[[0,0,1,2][i]]
  lines.visible=i===1
  $('#lightNote').textContent=b.dataset.light
  draw()
 })
 tabs[0].click();host.classList.add('ready')
}
function models(geo){
 const host=$('#mesh'),s=studio(host)
 const diamond=makeDiamond("#ffffff").gem;diamond.geometry=geo[2]
 const models=[new T.Mesh(geo[0],s.tiles[0]),new T.Mesh(geo[1],s.cubes[0]),diamond]
 orbitMaterials(s.tiles[0],s.cubes[0],diamond,geo)
 const widths=[1.82,1.04,1.75]
 const lit=models.map(m=>m.material)
 const solid=new T.MeshBasicMaterial({color:0x182d68,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})
 const wires=models.map((m,i)=>{
  const line=new T.LineSegments(new T.EdgesGeometry(geo[i],i===2?.25:2),new T.LineBasicMaterial({color:'#b3eeff'}))
  m.add(line);s.scene.add(m);return line
 })
 models[0].position.y=.221
 let index=0,angle=0,wire=false
 const bar=$('#angle')
 const glints=crystalGlints(diamond)
 const show=turntable(host,render)
 const play=$('#spin')
 let playing=false
 function stop(){
  playing=false
  play.textContent='Spin'
  play.setAttribute('aria-pressed','false')
 }
 play.onclick=()=>{
  if(playing)return stop()
  playing=true;last=performance.now()
  play.textContent='Pause';play.setAttribute('aria-pressed','true');resume()
 }
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let inView=false, request=0, origin=performance.now(),last=0
 function animate(now){
  request=0
  if(!inView||!playing||document.hidden)return
  if(now-last>=33){
   angle=((angle+Math.min(now-last,65)*.06+540)%360)-180
   last=now;render()
  }
  request=requestAnimationFrame(animate)

 }
 function resume(){
  if(!request)request=requestAnimationFrame(animate)
 }
 new IntersectionObserver(([e])=>{
  inView=e.isIntersecting
  if(inView){origin=performance.now();resume()}
 }).observe(host)
 document.addEventListener('visibilitychange',resume)
 reduce.addEventListener('change',()=>{render();resume()})
 const core=new T.BufferGeometry()
 core.setAttribute('position',new T.Float32BufferAttribute(geo[2].userData.inner,3))
 const coreEdges=new T.LineSegments(new T.EdgesGeometry(core,.1),new T.LineBasicMaterial({color:0x60d5ff,transparent:true,opacity:.49,depthTest:false,depthWrite:false}))
 diamond.add(coreEdges)
 const trace=new T.LineSegments(new T.EdgesGeometry(geo[2],3),new T.LineBasicMaterial({color:0xf4faff,transparent:true,opacity:.01,depthWrite:false}))
 diamond.add(trace)
 function render(){
  models.forEach((m,i)=>{m.visible=i===index;m.material=wire?solid:lit[i];})
  wires.forEach(w=>w.visible=wire)
  const phase=reduce.matches?0:((performance.now()-origin)%6000)*Math.PI/3000
  lit[2].uniforms.phase.value=phase
  glints(phase,!wire&&index===2)
  coreEdges.visible=wire;trace.visible=!wire;bar.value=angle;bar.setAttribute("aria-valuetext",Math.round(angle)+" degrees")
  const captured=show(index===2&&!wire,angle)
  host.classList.toggle('captured',captured)
  if(captured)return
  s.draw((angle+(index===2?0:45))*Math.PI/180,index===2?.15:.72,widths[index],widths[index]*.9)
 }
 s.bind(render)
 const buttons=[...document.querySelectorAll('[data-model]')]
 buttons.forEach((b,i)=>b.onclick=()=>{
  buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===b)))
  stop();index=i;angle=0;origin=performance.now();resume()
  $('#meshNote').textContent=b.dataset.model
  $('#meshCount').textContent=['Beveled rim','Inner reflections','Blender · Cycles'][i]
  render()
 })
 $('#wire').onclick=e=>{wire=!wire;resume();e.currentTarget.setAttribute('aria-pressed',String(wire));render()}
 bar.oninput=()=>{stop();angle=Number(bar.value);render()}
 let start=null
 s.canvas.onpointerdown=e=>{stop();start=[e.clientX,angle];s.canvas.setPointerCapture(e.pointerId)}
 s.canvas.onpointermove=e=>{if(start){angle=((start[1]+(e.clientX-start[0])*300/host.clientWidth)%360+540)%360-180;render()}}
 s.canvas.onlostpointercapture=()=>start=null
 buttons[({tile:0,cube:1,diamond:2})[new URLSearchParams(location.search).get('model')]??2].click();host.classList.add('ready')
}
try{
 if(document.querySelector('dialog.game[open]'))await new Promise(done=>document.querySelector('dialog').addEventListener('close',done,{once:true}))
 const shapes=await Promise.all(['Slab','Crystal','Jewel'].map(id=>load(id)))
 board(shapes);lightDemo(shapes);models(await Promise.all(["Slab","Crystal","Jewel"].map(id=>load(id,"360"))))
}catch(err){
 console.warn('Static artwork mode',err)
 document.body.classList.add('static-art')
}
