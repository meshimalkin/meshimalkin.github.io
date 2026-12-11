import * as THREE from './vendor/three.module.min.js';

// A composed view of Chest Rush using the labels and blocks from the portfolio playground.
export function createNodeInterface({ acrylic, tabbedOutline, canvasTexture, edge }) {
  const model = new THREE.Group();
  const colors = {
    shell: 0x161b28,
    canvas: 0x252a36,
    sidebar: 0x1c2130,
    line: 0x3a4356,
    field: 0x323b4e,
    text: '#f5f7ff',
    muted: '#aebad0',
  };
  const materials = new Map();

  function material(color) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    return materials.get(color);
  }

  function box(parent, width, height, depth, color, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material(color));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function label(parent, text, x, y, z, width, { color = colors.text, weight = 600 } = {}) {
    const texture = canvasTexture(640, 92, (ctx) => {
      ctx.fillStyle = color;
      ctx.textBaseline = 'middle';
      ctx.font = weight + ' 58px Arial';
      ctx.fillText(text, 10, 46, 620);
    });
    const height = width * 92 / 640;
    const line = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({
      map: texture, transparent: true, depthWrite: false, toneMapped: false,
    }));
    line.position.set(x + width / 2, y, z);
    parent.add(line);
  }

  const shell = acrylic(tabbedOutline(7.18, 5.85), .1, material(colors.shell), edge);
  shell.position.y = -.915;
  model.add(shell);
  box(model, 6.97, .40, .105, 0x262d3e, 0, 1.71, .16);
  label(model, 'Node Editor', -3.36, 1.71, .222, 1.27);
  label(model, 'Flows / Chest Rush / Chest tapped', -2.18, 1.71, .225, 2.45, { color: colors.muted });
  box(model, .87, .24, .06, 0x2c563b, 2.95, 1.71, .251);
  label(model, '▶  Play', 2.61, 1.71, .292, .68);

  box(model, 4.22, 2.70, .07, colors.canvas, -.02, .072, .17);
  box(model, 1.28, 2.70, .15, colors.sidebar, -2.78, .072, .23);
  box(model, 1.31, 2.70, .15, colors.sidebar, 2.77, .072, .25);

  label(model, 'Machine moments', -3.30, 1.17, .318, 1.09);
  const moments = ['Room opens', 'Chest tapped', 'Reward collected', 'Back to map'];
  moments.forEach((text, index) => {
    if (index === 1) box(model, 1.14, .20, .05, 0x40506a, -2.78, .89 - index * .245, .322);
    label(model, '•  ' + text, -3.28, .89 - index * .245, .359, 1.04, { color: index === 1 ? colors.text : colors.muted });
  });
  label(model, 'Add a step', -3.30, -.27, .321, 1.13);
  ['3D entity', 'Sound', 'Wait', 'Coin effect'].forEach((text, index) => {
    label(model, '+  ' + text, -3.28, -.49 - index * .16, .322, .93, { color: colors.muted });
  });

  label(model, 'Animator', 2.22, 1.20, .349, .69);
  label(model, '3D Entity', 2.22, .89, .349, .71, { color: '#8fb1ff' });
  label(model, 'chest', 2.22, .63, .349, .83);
  ['Entity   chest', 'State   open'].forEach((text, index) => {
    box(model, 1.08, .24, .055, colors.field, 2.77, .29 - index * .32, .35);
    label(model, text, 2.27, .29 - index * .32, .386, 1.01, { color: colors.muted });
  });
  box(model, 1.07, .014, .038, colors.line, 2.77, -.31, .35);
  label(model, 'Your changes', 2.22, -.53, .349, 1.02);
  label(model, 'Chest tapped', 2.24, -.80, .349, .94, { color: colors.muted });

  const graph = [
    { x: -1.40, y: .42, title: 'Chest tapped', kind: 'Machine moment', color: 0xff856d, z: .43 },
    { x: -.23, y: .76, title: 'chest', kind: '3D Entity · open', color: 0x78a4ff, z: .58 },
    { x: -.19, y: -.16, title: 'chest_open', kind: 'Sound', color: 0x74ded6, z: .45 },
    { x: 1.10, y: .62, title: 'Wait 0.3s', kind: 'Wait', color: 0xd9deec, z: .49 },
    { x: 1.19, y: -.34, title: 'Coin effect', kind: '2D Entity', color: 0x92e9a9, z: .54 },
  ];
  const nodeWidth = 1.04;
  for (const [from, to] of [[0, 1], [0, 2], [1, 3], [3, 4]]) {
    const source = graph[from];
    const target = graph[to];
    const a = new THREE.Vector3(source.x + nodeWidth / 2, source.y, source.z);
    const b = new THREE.Vector3(target.x - nodeWidth / 2, target.y, target.z);
    const span = Math.max(.20, (b.x - a.x) * .52);
    const curve = new THREE.CubicBezierCurve3(
      a, a.clone().add(new THREE.Vector3(span, 0, 0)),
      b.clone().add(new THREE.Vector3(-span, 0, 0)), b,
    );
    model.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, .014, 5), material(0x94a9d1)));
  }

  for (const node of graph) {
    const component = new THREE.Group();
    component.position.set(node.x, node.y, node.z);
    const body = acrylic(tabbedOutline(nodeWidth, .48), .09, material(0x333d54), edge);
    component.add(body);
    box(component, nodeWidth - .14, .08, .045, node.color, 0, .166, .112);
    label(component, node.title, -.44, .025, .139, .88);
    label(component, node.kind, -.43, -.12, .139, .86, { color: colors.muted, weight: 400 });
    model.add(component);
  }

  box(model, 6.91, 2.27, .12, 0x222839, 0, -2.57, .24);
  box(model, 6.78, .36, .055, 0x2d374c, 0, -1.67, .32);
  label(model, 'Timeline', -3.25, -1.67, .36, 1.06);
  label(model, 'Seconds  /  Frames', 1.98, -1.67, .36, 1.34, { color: colors.muted });
  const tracks = [
    ['chest', -2.12, -1.36, .95, 0x78a4ff],
    ['chest_open', -2.47, -.97, .83, 0x74ded6],
    ['Wait 0.3s', -2.82, -.41, .66, 0xd9deec],
    ['Coin effect', -3.17, .23, .96, 0x92e9a9],
  ];
  for (const [name, y, x, width, color] of tracks) {
    box(model, 6.62, .013, .04, 0x3a4356, 0, y - .17, .35);
    label(model, name, -3.23, y, .37, 1.10, { color: colors.muted });
    box(model, width, .095, .055, color, x, y, .38);
  }
  label(model, '24 fps', -3.23, -3.49, .36, .75, { color: colors.muted });
  return model;
}
