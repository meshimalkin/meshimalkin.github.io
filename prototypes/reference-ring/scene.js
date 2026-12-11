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

function rounded(w, h, r, segments = 1) {
  const x = -w / 2;
  const y = -h / 2;
  const path = new THREE.Shape();
  path.moveTo(x + r, y);
  for (let i = 1; i <= segments; i++) path.lineTo(x + r + (w - 2 * r) * i / segments, y);
  path.quadraticCurveTo(-x, y, -x, y + r);
  path.lineTo(-x, -y - r);
  path.quadraticCurveTo(-x, -y, -x - r, -y);
  for (let i = 1; i <= segments; i++) path.lineTo(-x - r - (w - 2 * r) * i / segments, -y);
  path.quadraticCurveTo(x, -y, x, -y - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  return path;
}

function plate(w, h, thickness, surface, edge, radius = .15, curve = 0) {
  const geometry = new THREE.ExtrudeGeometry(rounded(w, h, radius, curve ? 20 : 1), {
    depth: thickness, bevelSize: .035, bevelThickness: .035, bevelSegments: 3, curveSegments: 9,
  });
  if (curve) bend(geometry, curve);
  return new THREE.Mesh(geometry, [surface, edge]);
}

function bend(geometry, amount) {
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    positions.setZ(i, positions.getZ(i) - x * x * amount);
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
}

function print(w, h, draw, curve = 0) {
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = 780;
  textureCanvas.height = Math.ceil(780 * h / w);
  draw(textureCanvas.getContext('2d'), textureCanvas.width, textureCanvas.height);
  const map = new THREE.CanvasTexture(textureCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const geometry = new THREE.PlaneGeometry(w, h, curve ? 24 : 1, 1);
  if (curve) bend(geometry, curve);
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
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
  screen.position.set(-.12, -.68, -1.02);
  screen.scale.set(1.25, 1.13, 1);
  screen.rotation.set(.085, .23, -.137);
  const backing = plate(6.44, 7.2, .12, white, edge);
  backing.position.y = -.60;
  screen.add(backing);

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

  const metrics = [
    ['Total Sessions', '2,037', 0xf5f8ff],
    ['Total Users', '1,810', 0xf0edff],
    ['Interactions per Session', '2.68', 0xedf8f6],
    ['Average Scoring Quality', 'High', 0xe2f5f0],
  ];
  metrics.forEach(([label, value, tint], index) => {
    block(-2.22 + index * 1.48, 1.82, 1.34, .86, .21, (ctx, w, h) => {
      ctx.fillStyle = '#405b8f'; ctx.font = '500 55px Arial'; ctx.fillText(label, 44, 118, w - 88);
      ctx.fillStyle = value === 'High' ? '#13665d' : '#152958';
      ctx.font = '700 173px Arial'; ctx.fillText(value, 44, h - 100, w - 88);
    }, new THREE.MeshBasicMaterial({ color: tint }));
  });

  block(0, .29, 5.82, 1.36, .18, (ctx) => {
    ctx.fillStyle = '#233c73'; ctx.font = '700 31px Arial'; ctx.fillText('Average Topic Score', 31, 49);
    const points = [[30, 147], [146, 120], [266, 137], [388, 79], [508, 101], [622, 62], [742, 76]];
    ctx.beginPath();
    for (const [index, [x, y]] of points.entries()) index ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    ctx.strokeStyle = '#7899f9'; ctx.lineWidth = 6; ctx.stroke();
  });

  block(-1.94, -1.81, 1.86, 2.63, .22, (ctx) => {
    ctx.fillStyle = '#253f78'; ctx.font = '700 54px Arial'; ctx.fillText('Average Topic Score', 45, 115, 688);
    ctx.fillStyle = '#52719a'; ctx.font = '500 39px Arial'; ctx.fillText('Topic quality', 45, 925, 685);
  }, white);

  // Extruded sectors leave a true opening through the chart.
  const donut = new THREE.Group();
  donut.position.set(-1.94, -1.84, .40);
  let start = Math.PI / 2;
  for (const [portion, color] of [[.36, 0x71d2d0], [.27, 0xa8a3ff], [.21, 0xffce9c], [.16, 0xe3ebfa]]) {
    const end = start + portion * Math.PI * 2;
    const arc = new THREE.Shape();
    arc.absarc(0, 0, .64, start + .025, end - .025, false);
    arc.absarc(0, 0, .42, end - .025, start + .025, true);
    arc.closePath();
    const geometry = new THREE.ExtrudeGeometry(arc, {
      depth: .075, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 18,
    });
    donut.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color })));
    start = end;
  }
  const donutNumber = print(.62, .31, (ctx, w, h) => {
    ctx.fillStyle = '#1e3874'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 300px Arial'; ctx.fillText('3.2', w / 2, h / 2, w - 18);
  });
  donutNumber.position.z = .035;
  donut.add(donutNumber);
  screen.add(donut);

  function topicTable(x, heading, rows, accent) {
    block(x, -1.81, 1.86, 2.63, .20, (ctx, w) => {
      ctx.fillStyle = '#223b76'; ctx.font = '700 54px Arial'; ctx.fillText(heading, 45, 115, w - 90);
      ctx.fillStyle = '#6880a2'; ctx.font = '500 37px Arial'; ctx.fillText('Topic', 56, 213);
      ctx.textAlign = 'right'; ctx.fillText('Score', w - 56, 213); ctx.textAlign = 'left';
      rows.forEach(([name, score], index) => {
        const y = 283 + index * 143;
        ctx.fillStyle = index % 2 ? '#f4f7fe' : '#eaf0fb';
        ctx.fillRect(43, y - 36, w - 86, 108);
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.arc(78, y + 15, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#273e70'; ctx.font = '600 41px Arial'; ctx.fillText(name, 111, y + 29, 410);
        ctx.fillStyle = accent; ctx.textAlign = 'right'; ctx.fillText(score, w - 62, y + 29, 175); ctx.textAlign = 'left';
      });
    }, white);
  }
  topicTable(0, 'Top Ranking Topics', [['Operations', 'High'], ['Automotive', 'High'], ['MCP Servers', 'High']], '#17876d');
  topicTable(1.94, 'Bottom Ranking Topics', [['Operations', 'Low'], ['Automotive', 'Low'], ['MCP Servers', 'Low']], '#a94661');

  const ring = new THREE.Group();
  ring.position.set(0, -.72, -.36);
  ring.rotation.x = -.13;
  scene.add(ring);
  const names = [['Automotive', 'Agent'], ['MCP', 'Servers'], [], [], [], [], [], ['Operations', 'Agent']];
  const face = new THREE.MeshPhysicalMaterial({
    color: 0x3674f5, emissive: 0x1644bf, emissiveIntensity: .23, roughness: .22,
    metalness: .08, clearcoat: 1, transparent: true, opacity: .80,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x3d86f4, emissive: 0x163596, emissiveIntensity: .18, roughness: .27,
    metalness: .12, clearcoat: 1, transparent: true, opacity: .76,
  });
  const rims = new THREE.MeshPhysicalMaterial({ color: 0x76b8ff, metalness: .12, roughness: .21, clearcoat: 1 });
  const cards = names.map((name, index) => {
    const curvature = .072;
    const card = plate(name.length ? 2.67 : 2.38, 1.12, .09, name.length ? face : glass, rims, .15, curvature);
    if (name.length) {
      const ink = print(2.60, 1.07, (ctx) => {
        const badgeColors = { 0: '#ffab85', 1: '#172649', 7: '#8edeea' };
        ctx.fillStyle = badgeColors[index];
        ctx.beginPath(); ctx.arc(129, 160, 83, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = index === 0 ? '#183c6d' : '#f2fbff';
        ctx.fillStyle = ctx.strokeStyle;
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (index === 0) {
          ctx.beginPath();
          ctx.roundRect(70, 132, 118, 58, 16);
          ctx.moveTo(90, 132); ctx.lineTo(109, 104); ctx.lineTo(158, 104); ctx.lineTo(176, 132);
          ctx.stroke();
          for (const x of [92, 167]) {
            ctx.beginPath(); ctx.arc(x, 195, 13, 0, Math.PI * 2); ctx.fill();
          }
        } else if (index === 1) {
          for (const y of [116, 148, 180]) {
            ctx.beginPath(); ctx.roundRect(82, y, 93, 22, 8); ctx.stroke();
          }
        } else {
          ctx.beginPath();
          ctx.arc(129, 160, 48, 0, Math.PI * 2);
          ctx.moveTo(100, 164); ctx.lineTo(122, 185); ctx.lineTo(159, 136);
          ctx.stroke();
        }
        ctx.fillStyle = '#ffffff'; ctx.font = '700 70px Arial';
        name.forEach((word, row) => ctx.fillText(word, 255, 143 + row * 78));
      }, curvature);
      ink.position.z = .135;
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
    camera.position.set(view.x * 4.4, -.45 - view.y * 4.9, 11.45);
    camera.lookAt(0, 0, 0);
    for (const [index, card] of cards.entries()) {
      const nominal = index * Math.PI / 4 + phase;
      const angle = nominal - .10 * Math.sin(nominal);
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      const radius = names[index].length ? 4.73 : 5.13;
      card.position.set(radius * sin, -.19 * (1 - cos), 3.02 * cos);
      card.rotation.set(0, Math.atan2(3.02 * sin, radius * cos), -.10 * sin);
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
