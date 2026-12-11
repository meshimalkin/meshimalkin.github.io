import * as THREE from './vendor/three.module.min.js';
import { createNodeInterface } from './node-model.js';

const CARD_WIDTH = 2.98;
const CARD_HEIGHT = 1.06;
const CARD_DEPTH = .075;
const LOOK_HEIGHT = .09;
// Angles follow the visible arc from the selected file towards the next files.
const RING_SLOTS = [0, .91, Math.PI, -.91];
const BRIGHT_CARD = new THREE.Color(0x3f73ef);
const SIDE_CARD = new THREE.Color(0x254cc7);

function tabbedOutline(width, height, tab = 0, tabLeft = .08) {
  const left = -width / 2;
  const right = width / 2;
  const top = height / 2;
  const bottom = -top;
  const radius = .11;
  const start = left + width * tabLeft;
  const end = start + width * .24;
  const shape = new THREE.Shape();
  shape.moveTo(left + radius, bottom);
  shape.lineTo(right - radius, bottom);
  shape.quadraticCurveTo(right, bottom, right, bottom + radius);
  shape.lineTo(right, top - radius);
  shape.quadraticCurveTo(right, top, right - radius, top);
  if (tab) {
    shape.lineTo(end + radius, top);
    shape.quadraticCurveTo(end, top, end - .07, top + tab - .055);
    shape.quadraticCurveTo(end - radius, top + tab, end - .18, top + tab);
    shape.lineTo(start + radius, top + tab);
    shape.quadraticCurveTo(start, top + tab, start, top + tab - radius);
    shape.quadraticCurveTo(start, top, start - radius, top);
  }
  shape.lineTo(left + radius, top);
  shape.quadraticCurveTo(left, top, left, top - radius);
  shape.lineTo(left, bottom + radius);
  shape.quadraticCurveTo(left, bottom, left + radius, bottom);
  return shape;
}

function acrylic(shape, depth, surface, edge) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: .025,
    bevelThickness: .024,
    bevelSegments: 3,
    curveSegments: 8,
  });
  return new THREE.Mesh(geometry, [surface, edge]);
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const INTERFACE_VIEWS = [
  { screen: '../../node-editor/assets/animator-screen.jpg', ratio: 16 / 9, caption: 'Visual game-flow editor', layers: [[.831, .095, .164, .638, .21], [.27, .16, .31, .33, .12]] },
  { screen: '../../bazan/assets/screens/map-owner.jpg', ratio: 1.6, caption: 'Refinery operations map', layers: [[.01, .153, .245, .414, .19], [.803, .614, .189, .292, .25]] },
  { screen: './upstream-report.jpg', ratio: 549 / 497, caption: 'Pipeline health for artists', layers: [[.047, .093, .904, .265, .17], [.054, .453, .891, .235, .23]] },
  { screen: '../../infome/img/k-hire.jpg', ratio: 1400 / 913, caption: 'Hiring and onboarding', layers: [[.222, .298, .767, .316, .21], [.222, .647, .753, .104, .25]] },
];

function cardPrint(article, index) {
  const view = INTERFACE_VIEWS[index];
  const texture = canvasTexture(960, 350, (ctx, width) => {
    const x = 274;
    const maxWidth = width - x - 48;
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#c9ddff';
    ctx.beginPath();
    ctx.arc(154, 172, 101, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 71px Arial';

    const title = article.querySelector('h2').textContent;
    const words = title.split(' ');
    const wraps = ctx.measureText(title).width > maxWidth;
    const firstLine = wraps ? words.slice(0, 2).join(' ') : title;
    ctx.fillText(firstLine, x, wraps ? 55 : 94, maxWidth);
    if (wraps) ctx.fillText(words.slice(2).join(' '), x, 133, maxWidth);
    ctx.fillStyle = '#eff5ff';
    ctx.font = '400 42px Arial';
    ctx.fillText(view.caption, x, wraps ? 231 : 189, maxWidth);
  });
  new THREE.ImageLoader().load(view.screen, (image) => {
    const ctx = texture.image.getContext('2d');
    const size = Math.min(image.width, image.height) * .77;
    ctx.save();
    ctx.beginPath();
    ctx.arc(154, 172, 94, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(image, (image.width - size) / 2, (image.height - size) / 2, size, size, 60, 78, 188, 188);
    ctx.restore();
    texture.needsUpdate = true;
  });
  return texture;
}

function interfacePanel(loader, view, maxWidth, maxHeight, rim, edge) {
  const width = Math.min(maxWidth, maxHeight * view.ratio);
  const height = width / view.ratio;
  const panel = acrylic(tabbedOutline(width + .07, height + .07), .035, rim, edge);
  const texture = loader.load(view.screen);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
  screen.position.z = .066;
  panel.add(screen);
  for (const [left, top, spanX, spanY, lift] of view.layers) {
    const w = width * spanX;
    const h = height * spanY;
    const inset = texture.clone();
    inset.offset.set(left, 1 - top - spanY);
    inset.repeat.set(spanX, spanY);
    const raised = acrylic(tabbedOutline(w + .045, h + .045), .045, rim, edge);
    const print = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: inset, toneMapped: false }),
    );
    print.position.z = .075;
    raised.add(print);
    raised.position.set((left + spanX / 2 - .5) * width, (.5 - top - spanY / 2) * height, lift);
    panel.add(raised);
  }
  return panel;
}

export function createGlassScene(frame, articles) {
  const canvas = frame.querySelector('.project-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 80);
  const environment = canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#687c9f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f2f7ff';
    ctx.fillRect(35, 32, 113, 52);
    ctx.fillRect(285, 45, 114, 21);
    ctx.fillStyle = '#c1dbff';
    ctx.fillRect(190, 106, 77, 92);
  });
  environment.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = environment;
  scene.environmentIntensity = 1.12;
  scene.add(new THREE.HemisphereLight(0xe9f4ff, 0x8aa2ca, 2));
  const key = new THREE.DirectionalLight(0xf3f8ff, 2.4);
  key.position.set(-4, 8, 5);
  scene.add(key);

  const paleEdge = new THREE.MeshPhysicalMaterial({
    color: 0x78a9da, roughness: .2, metalness: .1, clearcoat: 1,
  });
  const loader = new THREE.TextureLoader();
  const interfaceRim = new THREE.MeshPhysicalMaterial({
    color: 0xdcecff, roughness: .22, clearcoat: .85,
  });
  const orbit = new THREE.Group();
  orbit.rotation.x = .18;
  scene.add(orbit);

  const files = articles.map((article, index) => {
    const face = new THREE.MeshPhysicalMaterial({
      color: SIDE_CARD, roughness: .21, clearcoat: 1, clearcoatRoughness: .16,
      transparent: true, opacity: .93,
    });
    const panel = acrylic(tabbedOutline(CARD_WIDTH, CARD_HEIGHT), CARD_DEPTH, face, paleEdge);
    const print = new THREE.Mesh(
      new THREE.PlaneGeometry(CARD_WIDTH - .08, CARD_HEIGHT - .04),
      new THREE.MeshBasicMaterial({ map: cardPrint(article, index), transparent: true, toneMapped: false, depthWrite: false }),
    );
    print.position.z = CARD_DEPTH + .034;
    panel.add(print);
    orbit.add(panel);

    const view = INTERFACE_VIEWS[index];
    const screen = index === 0
      ? createNodeInterface({ acrylic, tabbedOutline, canvasTexture, edge: paleEdge })
      : interfacePanel(loader, view, 7.32, 4.16, interfaceRim, paleEdge);
    screen.rotation.set(-.07, .23, -.09);
    screen.visible = false;
    scene.add(screen);
    return { panel, face, screen, azimuth: RING_SLOTS[index] };
  });

  // Empty sleeves make the rear arc visible without adding project entries.
  const sleeveMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x315dc6, roughness: .27, clearcoat: .86, metalness: .1,
    transparent: true, opacity: .72,
  });
  const sleeves = [-2.44, -1.66, 1.66, 2.44].map((azimuth) => {
    const panel = acrylic(tabbedOutline(1.72, .97), .075, sleeveMaterial, paleEdge);
    orbit.add(panel);
    return { panel, azimuth };
  });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouseLook = matchMedia('(hover: hover) and (pointer: fine)');
  const target = new THREE.Vector3(0, LOOK_HEIGHT, 0);
  const pointer = new THREE.Vector2();
  const angle = new THREE.Vector2();
  const startPosition = new THREE.Vector3();
  const destination = new THREE.Vector3();
  let active = 0;
  let screenReveal = 0;
  let opening = 0;
  let running = false;
  let animation;
  let lastTime;
  let narrow = false;
  let distance = 13.3;

  const ray = new THREE.Raycaster();
  const clickPoint = new THREE.Vector2();
  const cardIndexes = new Map(files.map((file, index) => [file.panel, index]));
  const cardObjects = [...cardIndexes.keys()];
  let press;

  function cardAt(event) {
    const bounds = canvas.getBoundingClientRect();
    clickPoint.set(
      (event.clientX - bounds.left) / bounds.width * 2 - 1,
      1 - (event.clientY - bounds.top) / bounds.height * 2,
    );
    ray.setFromCamera(clickPoint, camera);
    const [hit] = ray.intersectObjects(cardObjects, false);
    const [screenHit] = ray.intersectObject(files[active].screen, true);
    return hit && (!screenHit || hit.distance < screenHit.distance) ? cardIndexes.get(hit.object) : undefined;
  }

  canvas.addEventListener('pointermove', (event) => {
    if (!running || opening < .9) return;
    canvas.style.cursor = cardAt(event) === undefined ? '' : 'pointer';
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.isPrimary && event.button === 0) press = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointercancel', () => { press = undefined; });
  canvas.addEventListener('click', (event) => {
    const down = press;
    press = undefined;
    if (!down || !running || opening < .9 || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 8) return;
    const index = cardAt(event);
    if (index !== undefined) window.location.assign(articles[index].querySelector('a').href);
  });

  function resize() {
    const { clientWidth: width, clientHeight: height } = frame;
    if (!width || !height) return;
    camera.aspect = width / height;
    narrow = camera.aspect < .96;
    const widthForRing = narrow ? 15.4 : 17.2;
    distance = Math.max(13.3, widthForRing / camera.aspect);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function resetPointer() {
    pointer.set(0, 0);
  }

  frame.addEventListener('pointermove', (event) => {
    if (reduced.matches || !mouseLook.matches || event.pointerType !== 'mouse') return;
    const bounds = frame.getBoundingClientRect();
    pointer.set(
      THREE.MathUtils.clamp((event.clientX - bounds.left) / bounds.width * 2 - 1, -1, 1),
      THREE.MathUtils.clamp((event.clientY - bounds.top) / bounds.height * 2 - 1, -1, 1),
    );
  });
  frame.addEventListener('pointerleave', resetPointer);
  reduced.addEventListener('change', resetPointer);
  new ResizeObserver(resize).observe(frame);
  resize();

  function draw(time) {
    const dt = lastTime === undefined ? 1 / 60 : Math.min((time - lastTime) / 1000, .05);
    lastTime = time;
    const follow = reduced.matches ? 1 : 1 - Math.exp(-dt * 9);
    opening = THREE.MathUtils.lerp(opening, 1, reduced.matches ? 1 : 1 - Math.exp(-dt * 4.5));
    angle.lerp(pointer, follow);

    const yaw = -.025 + angle.x * .21;
    const pitch = .05 - angle.y * .21;
    camera.position.set(
      distance * Math.cos(pitch) * Math.sin(yaw),
      LOOK_HEIGHT + distance * Math.sin(pitch),
      distance * Math.cos(pitch) * Math.cos(yaw),
    );
    camera.lookAt(target);

    screenReveal = THREE.MathUtils.lerp(screenReveal, 1, reduced.matches ? 1 : 1 - Math.exp(-dt * 7));
    const activeScreen = files[active].screen;
    activeScreen.position.set(
      -.04,
      THREE.MathUtils.lerp(-1.25, -.06, opening) - (1 - screenReveal) * .19,
      -.92,
    );
    activeScreen.scale.setScalar(opening * (.94 + .06 * screenReveal));

    const radiusX = narrow ? 2.78 : 3.40;
    const radiusZ = narrow ? 2.03 : 2.48;
    orbit.position.set(0, .1, (narrow ? 1.71 : 2.07) - radiusZ);
    for (const { panel, azimuth } of sleeves) {
      const sin = Math.sin(azimuth);
      const cos = Math.cos(azimuth);
      panel.position.set((radiusX + .15) * sin * opening, -1.35 * (1 - opening), radiusZ * cos * opening);
      panel.rotation.y = Math.atan2(radiusZ * sin, radiusX * cos);
      panel.scale.setScalar(opening);
    }
    for (const [index, file] of files.entries()) {
      const slot = (index - active + files.length) % files.length;
      const targetAngle = RING_SLOTS[slot];
      const turn = Math.atan2(Math.sin(targetAngle - file.azimuth), Math.cos(targetAngle - file.azimuth));
      file.azimuth += turn * follow;
      const { panel, face } = file;
      const cos = Math.cos(file.azimuth);
      const sin = Math.sin(file.azimuth);
      startPosition.set(.30, -1.48 + index * .10, -.37 + index * .22);
      destination.set(
        radiusX * sin,
        0,
        radiusZ * cos,
      );
      panel.position.copy(startPosition.lerp(destination, opening));
      // Follow the ellipse normal so the cards turn edge-on at its sides.
      const outward = Math.atan2(radiusZ * sin, radiusX * cos);
      panel.rotation.set(0, outward * opening, 0);
      panel.scale.setScalar(.91 + .09 * Math.max(0, cos));
      face.color.lerp(slot === 0 ? BRIGHT_CARD : SIDE_CARD, follow);
    }
    renderer.render(scene, camera);
    if (running) animation = requestAnimationFrame(draw);
  }

  return {
    select(index) {
      files[active].screen.visible = false;
      active = index;
      screenReveal = 0;
      files[active].screen.visible = true;
    },
    open() {
      if (running) return;
      opening = 0;
      screenReveal = 0;
      lastTime = undefined;
      files.forEach((file, index) => {
        file.azimuth = RING_SLOTS[(index - active + files.length) % files.length];
      });
      running = true;
      resize();
      animation = requestAnimationFrame(draw);
    },
    close() {
      running = false;
      cancelAnimationFrame(animation);
      resetPointer();
    },
  };
}
