import * as THREE from './vendor/three.module.min.js';

const CARD_WIDTH = 4.65;
const CARD_HEIGHT = 2.94;
const CARD_DEPTH = .075;
const FOLDER_WIDTH = 5.12;
const FOLDER_HINGE = -2.16;
const LOOK_HEIGHT = -.16;
const ACCENTS = ['#375dc1', '#237eb8', '#23856e', '#ab608b'];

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
  { screen: '../../node-editor/assets/animator-screen.jpg', detail: '../../node-editor/assets/your-changes.png', ratio: 16 / 9, detailRatio: 1.72 },
  { screen: '../../bazan/assets/screens/map-owner.jpg', detail: '../../bazan/assets/screens/request-check.jpg', ratio: 1.6, detailRatio: 1.6 },
  { screen: './upstream-report.jpg', detail: './upstream-menu.jpg', ratio: 549 / 497, detailRatio: 226 / 322 },
  { screen: '../../infome/img/k-hire.jpg', detail: '../../infome/img/k-welc.jpg', ratio: 1400 / 913, detailRatio: 1400 / 580 },
];

function cardPrint(article, index) {
  return canvasTexture(1280, 804, (ctx, width) => {
    const x = 74;
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#132442';
    ctx.font = '700 66px Georgia';
    ctx.fillText(article.querySelector('h2').textContent, x, 53, width - 286);
    ctx.fillStyle = ACCENTS[index];
    ctx.font = '600 28px Arial';
    ctx.textAlign = 'right';
    ctx.fillText('0' + (index + 1) + ' / 04', width - x, 70);
  });
}

function interfacePanel(loader, path, ratio, maxWidth, maxHeight, rim, edge) {
  const width = Math.min(maxWidth, maxHeight * ratio);
  const height = width / ratio;
  const panel = acrylic(tabbedOutline(width + .07, height + .07), .035, rim, edge);
  const texture = loader.load(path);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
  screen.position.z = .066;
  panel.add(screen);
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

  const blueEdge = new THREE.MeshPhysicalMaterial({
    color: 0x3f77bb, roughness: .16, metalness: .22, clearcoat: 1,
  });
  const paleEdge = new THREE.MeshPhysicalMaterial({
    color: 0x78a9da, roughness: .2, metalness: .1, clearcoat: 1,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xa2ccf2, roughness: .21, transmission: .66, thickness: .19,
    ior: 1.46, attenuationColor: new THREE.Color(0x7eb0e7), attenuationDistance: 1.8,
    clearcoat: 1, side: THREE.DoubleSide,
  });
  const folder = new THREE.Group();
  folder.position.set(.32, FOLDER_HINGE, -.16);
  scene.add(folder);

  const back = acrylic(tabbedOutline(FOLDER_WIDTH, 1.55, .28, .11), .085, glass, blueEdge);
  back.position.set(0, .76, -.54);
  back.rotation.x = -.20;
  folder.add(back);

  const base = new THREE.Mesh(new THREE.BoxGeometry(FOLDER_WIDTH, .12, 1.18), blueEdge);
  base.position.z = .03;
  folder.add(base);

  const frontPivot = new THREE.Group();
  frontPivot.position.set(0, .035, .57);
  folder.add(frontPivot);
  const front = acrylic(tabbedOutline(FOLDER_WIDTH, 1.1), .075, glass, blueEdge);
  front.position.y = .55;
  frontPivot.add(front);

  // Folded side panels join the front flap to the upright back.
  const fold = new THREE.Shape();
  fold.moveTo(-.65, .04);
  fold.lineTo(.55, .04);
  fold.lineTo(.47, .88);
  fold.quadraticCurveTo(.03, .56, -.43, .46);
  fold.lineTo(-1.11, .69);
  fold.closePath();
  const side = acrylic(fold, .05, glass, paleEdge);
  side.rotation.y = Math.PI / 2;
  side.position.x = FOLDER_WIDTH / 2 - .065;
  folder.add(side);
  const oppositeSide = side.clone();
  oppositeSide.position.x = -FOLDER_WIDTH / 2 + .015;
  folder.add(oppositeSide);

  const shadowMap = canvasTexture(128, 128, (ctx) => {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, '#29497568');
    gradient.addColorStop(.48, '#29497536');
    gradient.addColorStop(1, '#29497500');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), new THREE.MeshBasicMaterial({
    map: shadowMap, transparent: true, depthWrite: false, toneMapped: false,
  }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, FOLDER_HINGE - .09, -.15);
  scene.add(shadow);

  const loader = new THREE.TextureLoader();
  const interfaceRim = new THREE.MeshPhysicalMaterial({
    color: 0xdcecff, roughness: .22, clearcoat: .85,
  });
  const faces = articles.map((article, index) => {
    const material = new THREE.MeshPhysicalMaterial({
      color: index === 0 ? 0xe4f0ff : 0xd5e8fc,
      roughness: .35, clearcoat: .58, clearcoatRoughness: .24,
    });
    const panel = acrylic(tabbedOutline(CARD_WIDTH, CARD_HEIGHT, .23, .08 + index * .15), CARD_DEPTH, material, paleEdge);
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(CARD_WIDTH - .14, CARD_HEIGHT - .12),
      new THREE.MeshBasicMaterial({ map: cardPrint(article, index), transparent: true, toneMapped: false, depthWrite: false }),
    );
    label.position.z = CARD_DEPTH + .034;
    panel.add(label);
    const view = INTERFACE_VIEWS[index];
    const screen = interfacePanel(loader, view.screen, view.ratio, 3.85, 1.82, interfaceRim, paleEdge);
    screen.position.set(view.ratio < 1.2 ? -.53 : -.25, -.19, .13);
    panel.add(screen);

    const detail = interfacePanel(loader, view.detail, view.detailRatio, 1.63, 1.06, interfaceRim, blueEdge);
    detail.position.set(1.23, -.57, .44);
    detail.rotation.set(-.065, -.19, .026);
    panel.add(detail);

    scene.add(panel);
    return { panel, detail };
  });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouseLook = matchMedia('(hover: hover) and (pointer: fine)');
  const target = new THREE.Vector3(0, LOOK_HEIGHT, 0);
  const pointer = new THREE.Vector2();
  const angle = new THREE.Vector2();
  const positions = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const startPosition = new THREE.Vector3();
  const destination = new THREE.Vector3();
  let active = 0;
  let opening = 0;
  let running = false;
  let animation;
  let lastTime;
  let narrow = false;
  let distance = 10.6;

  function resize() {
    const { clientWidth: width, clientHeight: height } = frame;
    if (!width || !height) return;
    camera.aspect = width / height;
    narrow = camera.aspect < .96;
    distance = narrow ? Math.max(10.6, 8.4 / camera.aspect) : 10.6;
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

    const yaw = .12 + angle.x * .48;
    const pitch = .13 - angle.y * .38;
    camera.position.set(
      distance * Math.cos(pitch) * Math.sin(yaw),
      LOOK_HEIGHT + distance * Math.sin(pitch),
      distance * Math.cos(pitch) * Math.cos(yaw),
    );
    camera.lookAt(target);
    frontPivot.rotation.x = THREE.MathUtils.lerp(.16, .92, opening);

    positions[0].set(narrow ? .23 : .7, .55, .79);
    positions[1].set(narrow ? -.65 : -1.05, .30, -.22);
    positions[2].set(narrow ? -1.02 : -1.92, .08, -.85);
    positions[3].set(narrow ? -1.34 : -2.55, -.12, -1.36);
    for (const [index, { panel: face, detail }] of faces.entries()) {
      const depth = (index - active + faces.length) % faces.length;
      detail.scale.setScalar(THREE.MathUtils.lerp(detail.scale.x, depth === 0 ? opening : .001, follow));
      startPosition.set(.30, -.74 - index * .026, -.42 + index * .27);
      destination.copy(startPosition).lerp(positions[depth], opening);
      face.position.lerp(destination, follow);
      face.rotation.x = THREE.MathUtils.lerp(face.rotation.x, depth === 0 ? .04 : -.14 - depth * .02, follow);
      face.rotation.y = THREE.MathUtils.lerp(face.rotation.y, depth === 0 ? .06 : -.12 - depth * .058, follow);
      face.rotation.z = THREE.MathUtils.lerp(face.rotation.z, depth === 0 ? .012 : .045 * depth, follow);
    }
    renderer.render(scene, camera);
    if (running) animation = requestAnimationFrame(draw);
  }

  return {
    select(index) { active = index; },
    open() {
      if (running) return;
      opening = 0;
      lastTime = undefined;
      faces.forEach(({ panel: face, detail }, index) => {
        detail.scale.setScalar(.001);
        face.position.set(.30, -.74 - index * .026, -.42 + index * .27);
        face.rotation.set(-.18, 0, 0);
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
