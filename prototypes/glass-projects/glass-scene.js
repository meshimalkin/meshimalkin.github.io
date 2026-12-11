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

function textLines(ctx, value, x, y, maxWidth, lineHeight) {
  let line = '';
  for (const word of value.split(' ')) {
    const test = line ? line + ' ' + word : word;
    if (line && ctx.measureText(test).width > maxWidth) {
      ctx.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, y);
  return y + lineHeight;
}

function cardPrint(article, index) {
  const title = article.querySelector('h2').textContent;
  const category = article.querySelector('.sheet-meta span').textContent;
  return canvasTexture(1280, 804, (ctx, width) => {
    const accent = ACCENTS[index];
    const x = 88;
    ctx.textBaseline = 'top';
    ctx.fillStyle = accent;
    ctx.font = '600 33px Arial';
    ctx.fillText(category.toUpperCase(), x, 76);
    ctx.textAlign = 'right';
    ctx.fillText('0' + (index + 1) + ' / 04', width - x, 76);
    ctx.textAlign = 'left';
    ctx.strokeStyle = '#809fc480';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 139);
    ctx.lineTo(width - x, 139);
    ctx.stroke();

    ctx.fillStyle = '#132442';
    ctx.font = '700 80px Georgia';
    let y = textLines(ctx, title, x, 174, width - 2 * x, 86) + 31;
    for (const field of article.querySelectorAll('dl div')) {
      ctx.fillStyle = accent;
      ctx.font = '700 29px Arial';
      ctx.fillText(field.querySelector('dt').textContent.toUpperCase(), x, y);
      y += 39;
      ctx.font = '400 39px Arial';
      ctx.fillStyle = '#132442';
      y = textLines(ctx, field.querySelector('dd').textContent.trim(), x, y, width - 2 * x, 45) + 22;
    }
  });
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
    scene.add(panel);
    return panel;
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
    for (const [index, face] of faces.entries()) {
      const depth = (index - active + faces.length) % faces.length;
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
      faces.forEach((face, index) => {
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
