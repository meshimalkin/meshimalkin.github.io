import * as THREE from './prototypes/glass-projects/vendor/three.module.min.js';

const IMAGE_WIDTH = 414;
const IMAGE_HEIGHT = 362;
const PIXELS_PER_UNIT = 100;

function point(x, y) {
  return [(x - IMAGE_WIDTH / 2) / PIXELS_PER_UNIT, (IMAGE_HEIGHT / 2 - y) / PIXELS_PER_UNIT];
}

function artworkShapes() {
  const vessel = new THREE.Shape();
  vessel.moveTo(...point(51, 49));
  vessel.lineTo(...point(203, 49));
  vessel.quadraticCurveTo(...point(215, 49), ...point(216, 60));
  vessel.lineTo(...point(216, 285));
  vessel.quadraticCurveTo(...point(215, 301), ...point(199, 301));
  vessel.lineTo(...point(55, 301));
  vessel.quadraticCurveTo(...point(41, 301), ...point(41, 284));
  vessel.lineTo(...point(42, 93));
  vessel.quadraticCurveTo(...point(43, 78), ...point(36, 68));
  vessel.quadraticCurveTo(...point(28, 49), ...point(51, 49));

  const flask = new THREE.Shape();
  flask.moveTo(...point(275, 131));
  flask.lineTo(...point(324, 131));
  flask.lineTo(...point(325, 225));
  flask.quadraticCurveTo(...point(325, 232), ...point(332, 237));
  flask.lineTo(...point(402, 291));
  flask.quadraticCurveTo(...point(409, 300), ...point(398, 300));
  flask.lineTo(...point(202, 300));
  flask.quadraticCurveTo(...point(193, 296), ...point(204, 287));
  flask.lineTo(...point(269, 238));
  flask.quadraticCurveTo(...point(275, 233), ...point(275, 224));
  flask.closePath();
  return [vessel, flask];
}

function paintedSolid(shape, watercolor, side, depth) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelThickness: .014, bevelSize: .012, bevelSegments: 3, curveSegments: 16,
  });
  const positions = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const edgeColors = new Float32Array(positions.count * 3);
  const pale = new THREE.Color(0xb8e0f7);
  const blue = new THREE.Color(0x285aaf);
  const sample = new THREE.Color();
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);
    uv.setXY(i, positions.getX(i) * PIXELS_PER_UNIT / IMAGE_WIDTH + .5, y * PIXELS_PER_UNIT / IMAGE_HEIGHT + .5);
    sample.copy(blue).lerp(pale, THREE.MathUtils.smoothstep(y, -1.23, .85));
    sample.toArray(edgeColors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(edgeColors, 3));
  return new THREE.Mesh(geometry, [watercolor, side]);
}

export async function mountWatercolor(figure, reduceMotion) {
  const image = figure.querySelector('img');
  const texture = await new THREE.TextureLoader().loadAsync(image.src);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const canvas = document.createElement('canvas');
  canvas.className = 'hero-watercolor-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0xffffff, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, .1, 30);
  camera.position.z = 8;
  const painted = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  const side = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .57, metalness: .04 });
  const model = new THREE.Group();
  const [vessel, flask] = artworkShapes();
  const left = paintedSolid(vessel, painted, side, .23);
  const right = paintedSolid(flask, painted, side, .16);
  right.position.z = -.04;
  model.add(left, right);
  scene.add(model, new THREE.HemisphereLight(0xf3f9ff, 0x698eb8, 1.75));
  const key = new THREE.DirectionalLight(0xfbfdff, 1.3);
  key.position.set(-2, 5, 4);
  scene.add(key);

  figure.append(canvas);
  figure.classList.add('is-modeled');
  const cover = figure.closest('.intro-cover');
  const pointer = new THREE.Vector2();
  let pending = 0;

  function draw() {
    pending = 0;
    if (reduceMotion.matches) {
      model.rotation.set(0, 0, 0);
    } else {
      model.rotation.x += (pointer.y - model.rotation.x) * .18;
      model.rotation.y += (pointer.x - model.rotation.y) * .18;
    }
    renderer.render(scene, camera);
    if (!reduceMotion.matches && Math.hypot(model.rotation.x - pointer.y, model.rotation.y - pointer.x) > .001) schedule();
  }

  function schedule() {
    if (!pending) pending = requestAnimationFrame(draw);
  }

  function resize() {
    const { width, height } = figure.getBoundingClientRect();
    if (!width || !height) return;
    const aspect = width / height;
    const vertical = Math.max(IMAGE_HEIGHT, IMAGE_WIDTH / aspect) / PIXELS_PER_UNIT;
    camera.top = vertical / 2;
    camera.bottom = -vertical / 2;
    camera.right = vertical * aspect / 2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    schedule();
  }

  cover.addEventListener('pointermove', (event) => {
    if (reduceMotion.matches || event.pointerType !== 'mouse') return;
    const bounds = figure.getBoundingClientRect();
    pointer.set(
      THREE.MathUtils.clamp((event.clientX - bounds.left) / bounds.width - .5, -.5, .5) * .62,
      THREE.MathUtils.clamp((event.clientY - bounds.top) / bounds.height - .5, -.5, .5) * -.35,
    );
    schedule();
  });
  cover.addEventListener('pointerleave', () => { pointer.set(0, 0); schedule(); });
  reduceMotion.addEventListener('change', () => { pointer.set(0, 0); schedule(); });
  canvas.addEventListener('webglcontextlost', () => {
    figure.classList.remove('is-modeled');
    canvas.hidden = true;
  });
  new ResizeObserver(resize).observe(figure);
  resize();
}
