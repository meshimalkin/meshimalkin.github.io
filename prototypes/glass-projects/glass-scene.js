import * as THREE from './vendor/three.module.min.js';
import { createNodeInterface } from './node-model.js';
import { createBazanInterface, createUpstreamInterface, createInfomeInterface } from './project-models.js';

const CARD_WIDTH = 3.72;
const CARD_HEIGHT = 1.43;
const CARD_DEPTH = .058;
const LOOK_HEIGHT = .09;
const PROJECT_STEP = Math.PI / 2;
const INTERFACE_MODELS = [createNodeInterface, createBazanInterface, createUpstreamInterface, createInfomeInterface];

// The front of the ellipse is compressed for legibility. This monotonic mapping
// gives every file and sleeve the same ordered path, even as the ring turns.
function orbitAngle(phase) {
  return phase - .73 * Math.sin(phase);
}
const BRIGHT_CARD = new THREE.Color(0xb2d7f7);
const SIDE_CARD = new THREE.Color(0x8cbee6);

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
  { screen: '../../node-editor/assets/animator-screen.jpg', caption: 'Visual game-flow editor' },
  { screen: '../../bazan/assets/screens/map-owner.jpg', caption: 'Refinery operations map' },
  { screen: './upstream-report.jpg', caption: 'Pipeline health for artists' },
  { screen: '../../infome/img/k-hire.jpg', caption: 'Hiring and onboarding' },
];

function cardPrint(article, index) {
  const view = INTERFACE_VIEWS[index];
  const texture = canvasTexture(960, 350, (ctx, width) => {
    const x = 274;
    const maxWidth = width - x - 48;
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#eaf6ff';
    ctx.beginPath();
    ctx.arc(154, 172, 101, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#13263f';
    ctx.font = '700 71px Arial';

    const title = article.querySelector('h2').textContent;
    const words = title.split(' ');
    const wraps = ctx.measureText(title).width > maxWidth;
    const firstLine = wraps ? words.slice(0, 2).join(' ') : title;
    ctx.fillText(firstLine, x, wraps ? 55 : 94, maxWidth);
    if (wraps) ctx.fillText(words.slice(2).join(' '), x, 133, maxWidth);
    ctx.fillStyle = '#284e71';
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

export function createGlassScene(frame, articles) {
  const canvas = frame.querySelector('.project-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.transmissionResolutionScale = .5;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 80);
  const environment = canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b7c9df';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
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
    color: 0x5897ce, roughness: .19, metalness: .09, clearcoat: 1,
  });
  const orbit = new THREE.Group();
  orbit.rotation.x = -.065;
  scene.add(orbit);

  const files = articles.map((article, index) => {
    const face = new THREE.MeshPhysicalMaterial({
      color: SIDE_CARD, roughness: .26, clearcoat: 1, clearcoatRoughness: .16,
      transmission: .23, thickness: .18, ior: 1.46,
      attenuationColor: new THREE.Color(0x87bdef), attenuationDistance: .72,
    });
    const panel = acrylic(tabbedOutline(CARD_WIDTH, CARD_HEIGHT), CARD_DEPTH, face, paleEdge);
    const print = new THREE.Mesh(
      new THREE.PlaneGeometry(CARD_WIDTH - .08, CARD_HEIGHT - .04),
      new THREE.MeshBasicMaterial({ map: cardPrint(article, index), transparent: true, toneMapped: false, depthWrite: false }),
    );
    print.position.z = CARD_DEPTH + .034;
    panel.add(print);
    orbit.add(panel);

    const screen = INTERFACE_MODELS[index]({ acrylic, tabbedOutline, canvasTexture, edge: paleEdge });
    screen.rotation.set(-.035, .26, -.145);
    screen.visible = false;
    scene.add(screen);
    return { panel, face, screen };
  });

  // Empty sleeves make the rear arc visible without adding project entries.
  const sleeveMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x83b8e7, roughness: .24, clearcoat: 1,
    transmission: .38, thickness: .16, ior: 1.46,
    attenuationColor: new THREE.Color(0x80b5e7), attenuationDistance: .74,
  });
  const sleeves = files.map(() => {
    const panel = acrylic(tabbedOutline(2.08, 1.24), .073, sleeveMaterial, paleEdge);
    orbit.add(panel);
    return panel;
  });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouseLook = matchMedia('(hover: hover) and (pointer: fine)');
  const target = new THREE.Vector3(0, LOOK_HEIGHT, 0);
  const pointer = new THREE.Vector2();
  const angle = new THREE.Vector2();
  const startPosition = new THREE.Vector3();
  const destination = new THREE.Vector3();
  let active = 0;
  let ringPhase = 0;
  let targetPhase = 0;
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
    const widthForRing = narrow ? 15.8 : 22.5;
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
      THREE.MathUtils.lerp(-1.25, narrow ? .30 : .36, opening) - (1 - screenReveal) * .19,
      -1.95,
    );
    const screenScale = narrow ? 1.15 : 1.24;
    const screenSize = screenScale * opening * (.96 + .04 * screenReveal);
    activeScreen.scale.set(screenSize * (narrow ? 1 : 1.07), screenSize * (narrow ? 1 : 1.06), screenSize);

    const radiusX = narrow ? 3.02 : 5.11;
    const radiusZ = narrow ? 2.36 : 3.48;
    orbit.position.set(0, narrow ? .18 : -.38, (narrow ? 1.71 : 2.07) - radiusZ);
    ringPhase = THREE.MathUtils.lerp(ringPhase, targetPhase, follow);
    for (const [index, panel] of sleeves.entries()) {
      const azimuth = orbitAngle(ringPhase + (index + .5) * PROJECT_STEP);
      const sin = Math.sin(azimuth);
      const cos = Math.cos(azimuth);
      const reveal = THREE.MathUtils.smoothstep(-cos, -.15, .50);
      panel.visible = reveal > .01;
      panel.position.set((radiusX + (narrow ? .16 : 1.05) * reveal) * sin * opening, -.39 * reveal - 1.35 * (1 - opening), (radiusZ * .97 * cos - .95 * reveal) * opening);
      panel.rotation.y = Math.atan2(radiusZ * sin, radiusX * cos);
      panel.scale.set(reveal * opening, opening, opening);
    }
    for (const [index, { panel, face }] of files.entries()) {
      const azimuth = orbitAngle(ringPhase + index * PROJECT_STEP);
      const cos = Math.cos(azimuth);
      const sin = Math.sin(azimuth);
      startPosition.set(.30, -1.48 + index * .10, -.37 + index * .22);
      destination.set(
        radiusX * sin,
        -.13 * (1 - cos),
        radiusZ * cos + .65 * Math.abs(sin) * THREE.MathUtils.smoothstep(cos, .12, .55),
      );
      panel.position.copy(startPosition.lerp(destination, opening));
      // Follow the ellipse normal so the cards turn edge-on at its sides.
      const outward = Math.atan2(radiusZ * sin, radiusX * cos);
      panel.rotation.set(0, outward * opening * (cos > 0 ? .72 : 1), -.175 * sin * opening);
      const scale = .91 + .09 * Math.max(0, cos);
      const turnFit = 1 - .18 * Math.sin(2 * ringPhase) ** 2;
      panel.scale.set(scale * turnFit * (narrow ? .67 : 1), scale * (narrow ? .76 : 1), scale);
      face.color.lerp(index === active ? BRIGHT_CARD : SIDE_CARD, follow);
    }
    renderer.render(scene, camera);
    if (running) animation = requestAnimationFrame(draw);
  }

  return {
    select(index) {
      files[active].screen.visible = false;
      const halfTurn = files.length / 2;
      const delta = ((index - active + files.length + halfTurn) % files.length) - halfTurn;
      targetPhase -= delta * PROJECT_STEP;
      active = index;
      screenReveal = 0;
      files[active].screen.visible = true;
    },
    open() {
      if (running) return;
      opening = 0;
      screenReveal = 0;
      lastTime = undefined;
      targetPhase = -active * PROJECT_STEP;
      ringPhase = targetPhase;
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
