// Each group owns its visible panel. The artwork stays independent of playback state.
document.querySelectorAll('[data-switch]').forEach(group => {
  const controls = group.querySelector('.switch-controls');
  const buttons = [...controls.querySelectorAll('[data-select]')];
  const panels = [...group.querySelectorAll('[data-panel]')];

  function select(value) {
    group.dataset.active = value;
    buttons.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.select === value));
    });
    panels.forEach(panel => {
      panel.hidden = panel.dataset.panel !== value;
    });
  }

  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-select]');
    if (button) select(button.dataset.select);
  });

  const selected = buttons.find(button => button.getAttribute('aria-pressed') === 'true');
  select(selected?.dataset.select ?? panels[0].dataset.panel);
  controls.hidden = false;
});


// Select nodes, wire their ports, then run the connected sequence.
const lab = document.querySelector('.chest-lab');
const labStatus = document.querySelector('#chest-instructions');
const playChest = document.querySelector('#play-chest');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const graph = lab.querySelector('.lab-graph');
let added = new Set(), links = new Set(), source = null, timers = [];
const port = name => lab.querySelector(`[data-port="${name}"]`);
function point(name) {
  const r = port(name).getBoundingClientRect(), g = graph.getBoundingClientRect();
  return {x:r.left+r.width/2-g.left,y:r.top+r.height/2-g.top};
}
function curve(a,b) { const bend = Math.max(24, Math.abs(b.x-a.x)*.5); return `M${a.x},${a.y} C${a.x+bend},${a.y} ${b.x-bend},${b.y} ${b.x},${b.y}`; }
function draw() {
  [['one','trigger-out','animation-in'],['two','animation-out','effect-in']].forEach(([id,a,b]) => {
    document.getElementById('cable-'+id).setAttribute('d',links.has(id)?curve(point(a),point(b)):'');
  });
}
function update(message) {
  const ready=links.size===2;
  lab.dataset.step=ready?'ready':'building';
  playChest.disabled=!ready;
  playChest.lastElementChild.textContent=ready?'Play connected flow':'Connect both nodes to play';
  labStatus.textContent=message || (!added.has('animation')?'1. Add Animation from the node library.':!links.has('one')?'2. Connect Chest tapped output to Chest input.':!added.has('effect')?'3. Add Effect from the node library.':!ready?'4. Connect Chest output to Coin burst input.':'Ready. Tap the chest to run your flow.');
  lab.querySelectorAll('.port').forEach(p=>p.classList.toggle('selected',p.dataset.port===source));
  draw();
}
lab.querySelectorAll('[data-add]').forEach(button=>button.addEventListener('click',()=>{
  const type=button.dataset.add; added.add(type);
  document.querySelector(type==='animation'?'#chest-destination':'#chest-effect').hidden=false;
  button.disabled=true; update();
}));
function connect(target) {
  if(!source) return;
  const id=source==='trigger-out'&&target==='animation-in'?'one':source==='animation-out'&&target==='effect-in'?'two':null;
  if(id) {links.add(id);source=null;update();}
  else update('Choose the input port of the next node. Outputs connect to inputs.');
}
lab.querySelectorAll('.port').forEach(button=>{
 button.addEventListener('click',()=>{if(button.dataset.port.endsWith('out')){source=button.dataset.port;update('Now select the input port of the next node.');}else connect(button.dataset.port);});
 button.addEventListener('pointerdown',event=>{if(button.dataset.port.endsWith('out')) {source=button.dataset.port;update('Drag to the input port of the next node, then release.');}});
});
document.addEventListener('pointermove',event=>{
 if(!source || !event.buttons) return;
 const g=graph.getBoundingClientRect();document.querySelector('#cable-draft').setAttribute('d',curve(point(source),{x:event.clientX-g.left,y:event.clientY-g.top}));
});
document.addEventListener('pointerup',event=>{
 document.querySelector('#cable-draft').setAttribute('d','');
 const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-port]');
 if(target?.dataset.port.endsWith('in')) connect(target.dataset.port);
});
playChest.addEventListener('click',()=>{
 if(links.size!==2) return;
 timers.forEach(clearTimeout);lab.dataset.step='running';lab.dataset.executing='trigger';playChest.disabled=true;
 labStatus.textContent='Running · Chest tapped';
 const later=(fn,ms)=>timers.push(setTimeout(fn,reducedMotion.matches?0:ms));
 later(()=>{lab.dataset.step='playing';lab.dataset.executing='animation';labStatus.textContent='Running · Open animation → wait for state end';},350);
 later(()=>{lab.dataset.step='complete';lab.dataset.executing='effect';labStatus.textContent='Complete · Animation finished, then Coin burst played.';playChest.disabled=false;playChest.lastElementChild.textContent='Replay flow';},1400);
});
document.querySelector('#reset-chest').addEventListener('click',()=>{
 timers.forEach(clearTimeout);added.clear();links.clear();source=null;delete lab.dataset.executing;
 document.querySelector('#chest-destination').hidden=true;document.querySelector('#chest-effect').hidden=true;
 lab.querySelectorAll('[data-add]').forEach(b=>b.disabled=false);update();
});
lab.hidden=false;update();new ResizeObserver(draw).observe(graph);

// Start each short sequence once, when its section enters the viewport.
if ('IntersectionObserver' in window) {
  const scenes = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      scenes.unobserve(entry.target);
    });
  }, { threshold: 0.22 });

  document.querySelectorAll('[data-reveal]').forEach(scene => scenes.observe(scene));
}

// Scrub the focal elements against the viewport position. Text and controls stay fixed.
const scrollScenes = [...document.querySelectorAll('[data-scroll-scene]')].map(element => {
  const path = element.querySelector('[data-wire]');
  return { element, path, tip: element.querySelector('.wire-tip'), length: path?.getTotalLength() };
});
let scrollFrame = 0;

function progressBetween(value, start, end) {
  return Math.max(0, Math.min(1, (value - start) / (end - start)));
}

function renderScrollScenes() {
  scrollFrame = 0;
  const animate = !reducedMotion.matches;
  document.documentElement.classList.toggle('scroll-motion', animate);
  if (!animate) { document.querySelector('.then-reveal')?.setAttribute('width', '1105'); document.querySelector('#review-wire rect')?.setAttribute('width','810'); document.querySelectorAll('[data-review]').forEach(b=>b.disabled=false); return; }

  const viewport = window.innerHeight;
  const pageY = document.scrollingElement.scrollTop;
  const hero = document.querySelector('.launch-hero');
  const heroBounds = hero.getBoundingClientRect();
  const intro = progressBetween(pageY, 0, Math.min(viewport * (window.innerWidth <= 600 ? .45 : .7), 600));
  [['symbol',0,.2],['title',.16,.4],['orbit',.3,.65],['system',.56,.92],['credit',.88,1]].forEach(([name,start,end])=>hero.style.setProperty('--intro-'+name,progressBetween(intro,start,end)));

  document.querySelectorAll('.result-proof, .result-next, .case-footer, .next-milestones > div').forEach(el=> {
    const p=progressBetween(el.getBoundingClientRect().top,viewport*.96,viewport*.72);
    el.style.setProperty('--reading-progress',p);
  });
  const measurements = scrollScenes.map(({ element }) => element.getBoundingClientRect());

  scrollScenes.forEach(({ element, path, tip, length }, index) => {
    const bounds = measurements[index];
    const opening = element.dataset.scrollScene === 'opening';
    if(element.dataset.scrollScene === 'review-art') {
      const p = progressBetween(bounds.top + bounds.height * .65,viewport*.95,viewport*.57);
      [['squares-left',0,.22],['squares-right',.08,.3],['node',.15,.4],['change',.3,.55],['wire',.45,.8],['approval',.75,1]].forEach(([name,a,b])=> {
        const v=progressBetween(p,a,b);
        element.style.setProperty('--'+name,v);
        if(name==='approval') element.querySelectorAll('[data-review]').forEach(b=>{b.disabled=v<.95;});
        if(name==='wire') element.querySelector('#review-wire rect').setAttribute('width',810*v);
      });
    }

    if(element.dataset.scrollScene === 'flow-wires') {
      const p = progressBetween(bounds.top+bounds.height*.5,viewport*.9,viewport*.5);
      element.style.setProperty('--wire-in',progressBetween(p,0,.5));
      element.style.setProperty('--wire-out',progressBetween(p,.5,1));
    }
    if (element.dataset.scrollScene === 'then-art') {
      // Anchor to the wire, not the top of the tall artwork.
      const wireY = bounds.top + bounds.height * .64;
      const p = progressBetween(wireY, viewport * .88, viewport * .62);
      element.querySelector('.then-reveal').setAttribute('width', String(1105 * p));
    }
    const anchorY = bounds.top + (['time-saving','results'].includes(element.dataset.scrollScene) ? Math.min(bounds.height * .35, 150) : 0);
    const travel = opening
      ? progressBetween(pageY, 0, Math.min(270, viewport * 0.37))
      : progressBetween(anchorY, viewport * 0.92, viewport * (element.dataset.scrollScene === 'then' ? 0.68 : 0.48));
    element.style.setProperty('--scene-progress', travel.toFixed(3));
    if(element.dataset.scrollScene==='results') {
      element.querySelector('.value-before').style.setProperty('--number-progress',progressBetween(travel,0,.4));
      element.querySelector('.value-after').style.setProperty('--number-progress',progressBetween(travel,.3,.8));
    }

    if (path) {
      const progress = progressBetween(travel, 0, opening ? .47 : .9);
      const point = path.getPointAtLength(length * progress);
      path.style.setProperty('--wire-offset', (1 - progress).toFixed(3));
      tip.setAttribute('cx', point.x);
      tip.setAttribute('cy', point.y);
      tip.style.opacity = progress > 0 && progress < 1 ? '1' : '0';
    }
  });
}

function scheduleScrollScenes() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(renderScrollScenes);
}

document.addEventListener('scroll', scheduleScrollScenes, { capture: true, passive: true });
window.addEventListener('resize', scheduleScrollScenes);
window.addEventListener('pageshow', scheduleScrollScenes);
reducedMotion.addEventListener('change', scheduleScrollScenes);
scheduleScrollScenes();

// Reveal approved artwork once; never loop decorative movement.
const frameObserver = new IntersectionObserver(entries => {
 entries.forEach(({target,isIntersecting}) => {
  if(isIntersecting) {target.classList.add('frame-entered');frameObserver.unobserve(target);}
 });
}, {threshold:.18});
document.querySelectorAll('.original-frame').forEach(frame=>frameObserver.observe(frame));

// Decisions belong to the artwork, not a second copy of the interface.
const reviewArt = document.querySelector('.review-art');
reviewArt.querySelectorAll('[data-review]').forEach(button => button.addEventListener('click',()=> {
 reviewArt.dataset.decision=button.dataset.review;
 reviewArt.querySelectorAll('[data-review]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 reviewArt.querySelector('.review-feedback').textContent=button.dataset.review==='approve'?'✓ Approved · Ready for the final commit.':'↶ Sent back · Revise the flow, then submit it again.';
 reviewArt.classList.remove('decision-feedback'); void reviewArt.offsetWidth; reviewArt.classList.add('decision-feedback');
}));
// Invite the next step without changing the user's selection.
document.querySelectorAll('.solution-explorer,.problem-explorer').forEach(group=>{
 let timer; let visible=false;
 const clear=()=>{clearTimeout(timer);group.querySelectorAll('.next-invitation').forEach(b=>b.classList.remove('next-invitation'));};
 const schedule=()=>{clear();if(!visible)return;const buttons=[...group.querySelectorAll('[data-select]')];const next=buttons[buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')+1];if(next)timer=setTimeout(()=>next.classList.add('next-invitation'),2400);};
 ['click','focusin','pointerenter'].forEach(event=>group.addEventListener(event,schedule));
 new IntersectionObserver(entries=>entries.forEach(e=>{visible=e.isIntersecting;visible?schedule():clear();}),{threshold:.25}).observe(group);
});
// Detailed artwork stays available at readable scale on touch screens.
const frameDialog=document.createElement('dialog');
frameDialog.className='frame-detail-dialog';
frameDialog.setAttribute('aria-label','Artwork detail');
frameDialog.innerHTML='<div class="frame-detail-toolbar"><span>Swipe to explore the detail</span><button type="button" class="frame-detail-close" aria-label="Close detail">×</button></div><div class="frame-detail-scroll"><img alt=""></div>';
document.body.append(frameDialog);
frameDialog.querySelector('button').addEventListener('click',()=>frameDialog.close());
document.querySelectorAll('.opening-sequence,.then-frame,.flow-wire-frame,.review-art').forEach(frame=>{
 const image=frame.querySelector('img,image');
 const source=image?.getAttribute('src')||image?.getAttribute('href');if(!source)return;
 const button=document.createElement('button');button.type='button';button.className='frame-detail-toggle';button.textContent='View detail ↗';
 button.addEventListener('click',()=>{const img=frameDialog.querySelector('img');img.src=source;img.alt=frame.getAttribute('aria-label')||image.getAttribute('alt')||'Node Editor visual detail';frameDialog.showModal();frameDialog.querySelector('.frame-detail-scroll').scrollLeft=0;});
 frame.insertAdjacentElement('afterend',button);
});
