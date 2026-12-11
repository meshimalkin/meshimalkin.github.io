import * as THREE from '../glass-projects/vendor/three.module.min.js';

const stage = document.querySelector('.stage');
const canvas = stage.querySelector('canvas');
const reference = stage.querySelector('.reference');
const rotation = document.querySelector('.rotation');
let enabled = false;
let direction = 0;

for (const button of document.querySelectorAll('[data-view]')) {
  button.addEventListener('click', () => {
    const showingReference = button.dataset.view === 'reference';
    reference.hidden = !showingReference;
    rotation.hidden = showingReference || !enabled;
    for (const choice of document.querySelectorAll('[data-view]')) {
      choice.setAttribute('aria-pressed', String(choice === button));
    }
  });
}
for (const button of document.querySelectorAll('[data-turn]')) {
  button.addEventListener('click', () => { direction += Number(button.dataset.turn); });
}

function rounded(w, h, r) {
  const x = -w / 2;
  const y = -h / 2;
  const path = new THREE.Shape();
  path.moveTo(x + r, y);
  path.lineTo(-x - r, y);
  path.quadraticCurveTo(-x, y, -x, y + r);
  path.lineTo(-x, -y - r);
  path.quadraticCurveTo(-x, -y, -x - r, -y);
  path.lineTo(x + r, -y);
  path.quadraticCurveTo(x, -y, x, -y - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  return path;
}

function plate(w, h, thickness, surface, edge, radius = .15) {
  const geometry = new THREE.ExtrudeGeometry(rounded(w, h, radius), {
    depth: thickness, bevelSize: .035, bevelThickness: .035, bevelSegments: 3, curveSegments: 9,
  });
  return new THREE.Mesh(geometry, [surface, edge]);
}

function print(w, h, draw) {
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = 780;
  textureCanvas.height = Math.ceil(780 * h / w);
  draw(textureCanvas.getContext('2d'), textureCanvas.width, textureCanvas.height);
  const map = new THREE.CanvasTexture(textureCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, toneMapped: false,
  }));
}

function makeScene() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 60);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setClearColor(0, 0);
  scene.add(new THREE.HemisphereLight(0xe7f1ff, 0x3245a9, 2.15));
  for (const [color, intensity, position] of [[0xffffff, 2.4, [-4, 6, 4]], [0x7270ff, 3, [6, -2, -4]]]) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(...position);
    scene.add(light);
  }

  const white = new THREE.MeshBasicMaterial({ color: 0xf5f8ff });
  const pale = new THREE.MeshBasicMaterial({ color: 0xe8effc });
  const edge = new THREE.MeshPhysicalMaterial({ color: 0x8baada, metalness: .12, roughness: .24, clearcoat: 1 });
  const screen = new THREE.Group();
  scene.add(screen);
  screen.position.set(.04, -.53, -.88);
  screen.rotation.set(-.045, .23, -.137);
  screen.add(plate(6.44, 6.0, .12, white, edge));

  function block(x, y, w, h, depth, draw, material = pale) {
    const panel = plate(w, h, .10, material, edge, .09);
    panel.position.set(x, y, depth);
    if (draw) {
      const ink = print(w, h, draw);
      ink.position.z = .14;
      panel.add(ink);
    }
    screen.add(panel);
  }

  const title = print(5.96, .46, (ctx) => {
    ctx.fillStyle = '#172f66';
    ctx.font = '700 37px Arial';
    ctx.fillText('Agentforce Command Center', 12, 46);
  });
  title.position.set(0, 2.52, .17);
  screen.add(title);

  const metrics = [['Total Sessions', '2,037', 0xdbe7ff], ['Total Users', '1,810', 0xe8e1ff], ['Interactions per Session', '2.68', 0xe2f5f0]];
  metrics.forEach(([label, value, tint], index) => {
    block(-2.0 + index * 2, 1.72, 1.79, .95, .21, (ctx, w, h) => {
      ctx.fillStyle = '#405b8f'; ctx.font = '500 56px Arial'; ctx.fillText(label, 46, 113, w - 85);
      ctx.fillStyle = '#152958'; ctx.font = '700 165px Arial'; ctx.fillText(value, 45, h - 81);
    }, new THREE.MeshBasicMaterial({ color: tint }));
  });

  block(0, .32, 5.80, 1.65, .19, (ctx, w, h) => {
    ctx.fillStyle = '#233c73'; ctx.font = '700 30px Arial'; ctx.fillText('Average Topic Score', 31, 53);
    const points = [[30, 171], [146, 137], [266, 156], [388, 82], [508, 111], [622, 67], [742, 90]];
    ctx.beginPath();
    for (const [index, [x, y]] of points.entries()) index ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    ctx.strokeStyle = '#597cf6'; ctx.lineWidth = 7; ctx.stroke();
  });

  block(0, -1.48, 5.80, 1.68, .19, (ctx, w) => {
    ctx.fillStyle = '#223b76'; ctx.font = '700 32px Arial'; ctx.fillText('Top Ranking Topics', 31, 52);
    const rows = ['Operations', 'Automotive', 'MCP Servers'];
    rows.forEach((name, index) => {
      const y = 102 + 39 * index;
      ctx.fillStyle = '#c4d9ff'; ctx.fillRect(30, y - 21, w - 60, 30);
      ctx.fillStyle = '#213b71'; ctx.font = '600 23px Arial'; ctx.fillText(name, 54, y);
    });
  });

  const ring = new THREE.Group();
  ring.position.set(0, -.13, .14);
  ring.rotation.x = -.105;
  scene.add(ring);
  const names = [['Automotive', 'Agent'], ['MCP', 'Servers'], [], [], [], [], [], ['Operations', 'Agent']];
  const face = new THREE.MeshPhysicalMaterial({
    color: 0x1855e5, roughness: .24, metalness: .12, clearcoat: 1, transparent: true, opacity: .88,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x4e91f4, roughness: .27, metalness: .12, clearcoat: 1, transparent: true, opacity: .78,
  });
  const rims = new THREE.MeshPhysicalMaterial({ color: 0x66adff, metalness: .22, roughness: .25, clearcoat: 1 });
  const cards = names.map((name, index) => {
    const card = plate(name.length ? 2.65 : 2.18, 1.12, .11, name.length ? face : glass, rims);
    if (name.length) {
      const ink = print(2.60, 1.07, (ctx) => {
        const badgeColors = { 0: '#ffab85', 1: '#172649', 7: '#8edeea' };
        ctx.fillStyle = badgeColors[index];
        ctx.beginPath(); ctx.arc(129, 160, 83, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f2fbff'; ctx.lineWidth = 15;
        ctx.beginPath(); ctx.moveTo(93, 179); ctx.lineTo(126, 123); ctx.lineTo(168, 177); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.font = '700 70px Arial';
        name.forEach((word, row) => ctx.fillText(word, 255, 143 + row * 78));
      });
      ink.position.z = .153;
      card.add(ink);
    }
    ring.add(card);
    return card;
  });

  const gem = new THREE.MeshPhysicalMaterial({ color: 0x739bfb, roughness: .36, clearcoat: .75 });
  for (const [x, y, size] of [[3.25, 2.30, .42], [3.82, 2.69, .23]]) {
    const points = new THREE.Shape();
    points.moveTo(0, size);
    for (const [ax, ay, bx, by] of [[.09,.1,1,0],[.09,-.1,0,-1],[-.09,-.1,-1,0],[-.09,.1,0,1]]) {
      points.quadraticCurveTo(ax * size, ay * size, bx * size, by * size);
    }
    const star = new THREE.Mesh(new THREE.ExtrudeGeometry(points, {
      depth: .035, bevelSize: .045, bevelThickness: .045, bevelSegments: 4, curveSegments: 12,
    }), gem);
    star.position.set(x, y, -.4);
    scene.add(star);
  }

  const pointer = new THREE.Vector2();
  const view = new THREE.Vector2();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let phase = 0;
  let last = 0;
  let lastWheel = -Infinity;
  stage.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || reduced.matches) return;
    const rect = stage.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width - .5, (event.clientY - rect.top) / rect.height - .5);
  });
  stage.addEventListener('pointerleave', () => pointer.set(0, 0));
  stage.addEventListener('wheel', (event) => {
    if (!reference.hidden || event.ctrlKey) return;
    event.preventDefault();
    if (Math.abs(event.deltaY) < 8 || performance.now() - lastWheel < 430) return;
    direction += Math.sign(event.deltaY);
    lastWheel = performance.now();
  }, { passive: false });

  const resize = () => {
    const bounds = stage.getBoundingClientRect();
    camera.aspect = bounds.width / bounds.height;
    camera.updateProjectionMatrix();
    renderer.setSize(bounds.width, bounds.height, false);
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  function render(time) {
    requestAnimationFrame(render);
    if (!reference.hidden) return;
    const amount = reduced.matches ? 1 : 1 - Math.exp(-Math.min(.05, (time - last) / 1000) * 9);
    last = time;
    phase = THREE.MathUtils.lerp(phase, -direction * Math.PI / 4, amount);
    if (reduced.matches) view.set(0, 0);
    else view.lerp(pointer, amount);
    camera.position.set(view.x * 4.4, .42 - view.y * 4.9, 11.45);
    camera.lookAt(0, 0, 0);
    for (const [index, card] of cards.entries()) {
      const nominal = index * Math.PI / 4 + phase;
      const angle = nominal - .10 * Math.sin(nominal);
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      card.position.set(4.72 * sin, -.11 * (1 - cos), 2.47 * cos);
      card.rotation.set(0, Math.atan2(2.47 * sin, 4.72 * cos), -.10 * sin);
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(render);
}

try {
  makeScene();
  enabled = true;
} catch (error) {
  console.warn('Reference study WebGL fallback', error);
  stage.querySelector('.fallback').hidden = false;
  rotation.hidden = true;
}
