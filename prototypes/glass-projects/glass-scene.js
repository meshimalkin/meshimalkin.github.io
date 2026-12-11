import * as THREE from './vendor/three.module.min.js';

const CARD_WIDTH = 2.28;
const CARD_HEIGHT = .88;
const CARD_DEPTH = .075;
const FOLDER_WIDTH = 5.12;
const FOLDER_HINGE = -2.16;
const LOOK_HEIGHT = -.16;
// Angles follow the visible arc from the selected file towards the next files.
const RING_SLOTS = [0, .96, 2.27, -.96];
const BRIGHT_CARD = new THREE.Color(0x254ec9);
const SIDE_CARD = new THREE.Color(0x3959a2);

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
  { screen: '../../node-editor/assets/animator-screen.jpg', ratio: 16 / 9, caption: 'Visual game-flow editor' },
  { screen: '../../bazan/assets/screens/map-owner.jpg', ratio: 1.6, caption: 'Refinery operations map' },
  { screen: './upstream-report.jpg', ratio: 549 / 497, caption: 'Pipeline health for artists' },
  { screen: '../../infome/img/k-hire.jpg', ratio: 1400 / 913, caption: 'Hiring and onboarding' },
];

function cardPrint(article, index) {
  return canvasTexture(850, 350, (ctx, width) => {
    const x = 56;
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#e2ecff';
    ctx.font = '600 34px Arial';
    ctx.fillText('0' + (index + 1), x, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 69px Arial';
    ctx.fillText(article.querySelector('h2').textContent, x, 115, width - 2 * x);
    ctx.fillStyle = '#e2ecff';
    ctx.font = '400 43px Arial';
    ctx.fillText(INTERFACE_VIEWS[index].caption, x, 207, width - 2 * x);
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
  const files = articles.map((article, index) => {
    const face = new THREE.MeshPhysicalMaterial({
      color: SIDE_CARD, roughness: .29, clearcoat: .82, clearcoatRoughness: .2,
    });
    const panel = acrylic(tabbedOutline(CARD_WIDTH, CARD_HEIGHT, .12, .10), CARD_DEPTH, face, paleEdge);
    const print = new THREE.Mesh(
      new THREE.PlaneGeometry(CARD_WIDTH - .08, CARD_HEIGHT - .04),
      new THREE.MeshBasicMaterial({ map: cardPrint(article, index), transparent: true, toneMapped: false, depthWrite: false }),
    );
    print.position.z = CARD_DEPTH + .034;
    panel.add(print);
    scene.add(panel);

    const view = INTERFACE_VIEWS[index];
    const screen = interfacePanel(loader, view.screen, view.ratio, 5.12, 2.93, interfaceRim, paleEdge);
    screen.rotation.set(-.035, -.16, .025);
    screen.visible = false;
    scene.add(screen);
    return { panel, face, screen, azimuth: RING_SLOTS[index] };
  });

  const carouselRim = new THREE.Mesh(
    new THREE.TorusGeometry(1, .012, 8, 96),
    new THREE.MeshPhysicalMaterial({ color: 0x5e8fe0, metalness: .16, roughness: .28, clearcoat: .9 }),
  );
  carouselRim.rotation.x = Math.PI / 2;
  carouselRim.position.set(0, -.36, .29);
  scene.add(carouselRim);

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
  let distance = 11.5;

  function resize() {
    const { clientWidth: width, clientHeight: height } = frame;
    if (!width || !height) return;
    camera.aspect = width / height;
    narrow = camera.aspect < .96;
    distance = narrow ? Math.max(11.5, 8.8 / camera.aspect) : 11.5;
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

    const yaw = .04 + angle.x * .34;
    const pitch = .12 - angle.y * .29;
    camera.position.set(
      distance * Math.cos(pitch) * Math.sin(yaw),
      LOOK_HEIGHT + distance * Math.sin(pitch),
      distance * Math.cos(pitch) * Math.cos(yaw),
    );
    camera.lookAt(target);
    frontPivot.rotation.x = THREE.MathUtils.lerp(.16, .92, opening);

    screenReveal = THREE.MathUtils.lerp(screenReveal, 1, reduced.matches ? 1 : 1 - Math.exp(-dt * 7));
    const activeScreen = files[active].screen;
    activeScreen.position.set(
      .06,
      THREE.MathUtils.lerp(-1.25, .91, opening) - (1 - screenReveal) * .19,
      -.44,
    );
    activeScreen.scale.setScalar(opening * (.94 + .06 * screenReveal));

    const radiusX = narrow ? 2.55 : 3.23;
    carouselRim.scale.set(radiusX * opening, 1.53 * opening, .72);
    carouselRim.position.y = THREE.MathUtils.lerp(-1.4, -.36, opening);
    for (const [index, file] of files.entries()) {
      const slot = (index - active + files.length) % files.length;
      const targetAngle = RING_SLOTS[slot];
      const turn = Math.atan2(Math.sin(targetAngle - file.azimuth), Math.cos(targetAngle - file.azimuth));
      file.azimuth += turn * follow;
      const { panel, face } = file;
      const cos = Math.cos(file.azimuth);
      startPosition.set(.30, -1.48 + index * .10, -.37 + index * .22);
      destination.set(
        radiusX * Math.sin(file.azimuth),
        -.38 + (1 - cos) * .15,
        1.53 * cos + .29,
      );
      panel.position.copy(startPosition.lerp(destination, opening));
      panel.rotation.set(.02, Math.sin(file.azimuth) * .66 * opening, 0);
      panel.scale.setScalar(.82 + .18 * Math.max(0, cos));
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
