import * as THREE from './vendor/three.module.min.js';

function modelKit({ acrylic, tabbedOutline, canvasTexture, edge }) {
  const group = new THREE.Group();
  const materials = new Map();

  function material(color) {
    if (!materials.has(color)) {
      materials.set(color, new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    }
    return materials.get(color);
  }

  function slab(w, h, color, x, y, z = .15, depth = .085) {
    const item = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), material(color));
    item.position.set(x, y, z);
    group.add(item);
    return item;
  }

  function round(w, h, color, x, y, z = .15, depth = .07) {
    const item = acrylic(tabbedOutline(w, h), depth, material(color), edge);
    item.position.set(x, y, z);
    group.add(item);
    return item;
  }

  function label(value, x, y, width, options = {}) {
    const { size = .115, color = '#19334d', weight = 600, z = .36 } = options;
    const texture = canvasTexture(920, 116, (ctx) => {
      ctx.fillStyle = color;
      ctx.font = weight + ' 78px Arial';
      ctx.textBaseline = 'middle';
      ctx.fillText(value, 4, 58, 910);
    });
    const renderWidth = Math.min(width, size * 920 / 78);
    const height = renderWidth * 116 / 920;
    const item = new THREE.Mesh(new THREE.PlaneGeometry(renderWidth, height), new THREE.MeshBasicMaterial({
      map: texture, transparent: true, toneMapped: false, depthWrite: false,
    }));
    item.position.set(x + renderWidth / 2, y, z);
    group.add(item);
  }

  function line(points, color, radius = .018, z = .24) {
    const vectors = points.map(([x, y]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CurvePath();
    for (let i = 1; i < vectors.length; i++) curve.add(new THREE.LineCurve3(vectors[i - 1], vectors[i]));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, radius, 5), material(color)));
  }

  function dot(x, y, z, color, radius = .045) {
    const item = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 8), material(color));
    item.position.set(x, y, z);
    group.add(item);
  }

  return { group, slab, round, label, line, dot, material };
}

export function createBazanInterface(options) {
  const { group, slab, round, label, line, dot } = modelKit(options);
  round(7.18, 5.85, 0xf8fafc, 0, -.915, 0);
  boxMap();
  round(6.94, .42, 0xffffff, 0, 1.73, .21);
  label('Operations Center', -3.32, 1.73, 2.2, { size: .16, z: .32 });
  round(.63, .28, 0x1946bb, -.18, 1.73, .32);
  label('Map', -.35, 1.73, .4, { size: .10, color: '#ffffff', z: .43 });
  label('My jobs     Gear     Alerts', .34, 1.73, 2.65, { size: .112 });

  round(1.73, 2.52, 0xffffff, -2.52, .11, .41);
  label('Plant roads', -3.27, 1.12, 1.34, { size: .16, z: .55 });
  for (const [i, name, qty] of [[0, 'Closed', '2'], [1, 'Coming up', '1'], [2, 'Reopened', '0']]) {
    label(qty, -3.22 + i * .5, .84, .38, { size: .19, z: .56 });
    label(name, -3.22 + i * .5, .63, .48, { size: .075, z: .56 });
  }
  slab(1.46, .013, 0xdfe7f0, -2.50, .43, .52);
  label('Updates', -3.24, .24, 1.12, { z: .56 });
  const updates = [['Pipe leak near T-204', 0xde584e], ['Road block lifted', 0x249a6a], ['Request sent back', 0x72819a]];
  updates.forEach(([value, color], index) => {
    const y = -.02 - index * .27;
    dot(-3.19, y, .55, color, .033);
    label(value, -3.10, y, 1.27, { size: .087, z: .57 });
  });
  round(1.44, .27, 0x1946bb, -2.53, -.88, .53);
  label('+ Ask to close a road', -3.18, -.88, 1.22, { color: '#ffffff', size: .086, z: .65 });

  round(1.40, .55, 0xffffff, 2.60, -1.17, .54);
  dot(2.03, -1.07, .65, 0xde584e, .046);
  label('Pipe leak near T-204', 2.13, -1.07, 1.07, { size: .085, z: .67 });
  label('Closed road', 2.13, -1.28, 1.03, { size: .088, color: '#946052', z: .67 });
  round(3.15, .37, 0xffffff, -.10, -3.37, .42);
  const legend = [['Closed', 0xde584e, -1.46], ['Upcoming', 0xd49a43, -.50], ['Reopened', 0x249a6a, .52]];
  for (const [name, color, x] of legend) {
    dot(x, -3.37, .54, color, .038);
    label(name, x + .10, -3.37, .81, { size: .091, z: .55 });
  }
  return group;

  function boxMap() {
    slab(7.03, 4.84, 0xe4e9ee, 0, -1.11, .105);
    const roads = [
      [[-3.45, -1.08], [-1.4, -1.12], [-.77, -.40], [2.8, -.40], [3.47, .10]],
      [[-1.60, -1.62], [-1.60, .72], [-.74, 1.32], [3.46, 1.31]],
      [[.49, -1.65], [.49, .02], [1.18, .96], [3.53, .97]],
      [[1.63, -3.43], [1.64, .27], [2.58, .62], [3.48, .62]],
      [[-3.45,-2.74],[-1.82,-2.74],[-1.41,-2.31],[1.63,-2.31],[2.32,-2.85],[3.40,-2.85]],
      [[-.72,-3.45],[-.72,-1.68],[.48,-1.16]],
      [[-1.52, .27], [-.42, .28], [.1, .62], [1.64, .64]],
    ];
    for (const road of roads) line(road, 0xffffff, .052, .16);
    for (const [x, y, w, h] of [[-.99,.68,.47,.25],[-.12,.96,.49,.24],[.97,.58,.64,.24],[.05,-.15,.56,.31],[.89,-.94,.45,.44],[2.11,.1,.42,.27],[2.95,.22,.49,.32],[2.14,-.80,.43,.55],[-.86,-.80,.36,.31],[-2.17,-2.03,.55,.47],[-1.14,-2.01,.39,.31],[.30,-2.77,.55,.37],[1.0,-2.78,.38,.51],[2.30,-2.04,.55,.37],[2.96,-2.21,.41,.28]]) {
      slab(w, h, 0xbac8da, x, y, .22, .22);
      slab(w * .9, h * .85, 0xd4deeb, x, y, .34, .055);
    }
    for (const [x, y] of [[.85,.15],[1.18,.15],[2.15,1.07],[2.44,1.05],[-.69,.03],[-.33,.02]]) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .21, 24),
        new THREE.MeshStandardMaterial({ color: 0xc5d3e9, roughness: .72 }));
      tank.rotation.x = Math.PI / 2;
      tank.position.set(x, y, .28);
      group.add(tank);
    }
    line([[.63,-.41],[1.27,-.41],[1.63,-.25]], 0xe45343, .043, .29);
    line([[-1.20,-1.11],[-.91,-.79],[-.67,-.50]], 0x37aa78, .039, .29);
    dot(1.27, -.40, .42, 0xe45343, .095);
    label('T-204', 1.12, -.64, .45, { size: .083, z: .48 });
  }
}

export function createUpstreamInterface(options) {
  const { group, round, slab, label, dot } = modelKit(options);
  round(6.90, 5.85, 0xffffff, 0, -.915, 0);
  round(6.66, .42, 0xf0f4f6, 0, 1.74, .16);
  [0xfa6d62, 0xefbb43, 0x52bd77].forEach((c, i) => dot(-3.16 + i * .17, 1.74, .29, c));
  label('Upstream · Report', -2.54, 1.74, 2.0, { size: .16 });
  round(6.64, 1.34, 0xeef3f5, 0, .78, .17);
  for (const [i, value] of ['boss-battles / level-1', 'boss-battles / level-2', 'boss-battles / meta'].entries()) {
    const x = -2.43 + i * 1.83;
    round(1.68, .30, i === 0 ? 0x10232d : 0xffffff, x, 1.20, .31);
    dot(x - .70, 1.20, .42, i === 1 ? 0x4b9b78 : 0xd95a43, .033);
    label(value, x - .59, 1.20, 1.32, { size: .091, color: i === 0 ? '#ffffff' : '#19334d', z: .45 });
  }
  label('2 things may break the game', -3.12, .69, 5.16, { size: .27, z: .36 });
  label('boss-battles / level-1 · checked after your update', -3.12, .38, 4.80, { size: .114, color: '#5c7180' });
  label('2 may break', 2.27, .66, .92, { size: .12, color: '#ad342a' });

  const issues = [
    { title: '2 files are newer on the server', where: 'Team server', y: -.40 },
    { title: 'An effect the game plays is not committed', where: 'Your Mac', y: -1.32 },
  ];
  for (const { title, where, y } of issues) {
    round(6.48, .81, 0xf6f8fa, 0, y, .19);
    slab(.05, .70, 0xe76c54, -3.16, y, .28);
    label('May break  ·  Lives on: ' + where, -2.99, y + .17, 4.85, { size: .111, color: '#a54a43', z: .35 });
    label(title, -2.99, y - .12, 4.96, { size: .153, z: .36 });
    round(.80, .30, 0x122934, 2.69, y, .30);
    label('Fix it', 2.48, y, .52, { size: .103, color: '#ffffff', z: .42 });
  }
  round(6.48, 1.49, 0xeef3f5, 0, -2.63, .18);
  label('Report path', -3.01, -2.15, 2.10, { size: .14 });
  for (const [index, title, status] of [[0, 'Your Mac', 'Not shared yet'], [1, 'Team server', 'Ahead of you'], [2, 'The game', 'May break']]) {
    const x = -2.10 + index * 2.10;
    round(1.87, .62, 0xffffff, x, -2.76, .29);
    dot(x - .70, -2.69, .40, index === 2 ? 0xd95a43 : 0x6c899f, .042);
    label(title, x - .55, -2.68, 1.33, { size: .112, z: .44 });
    label(status, x - .72, -2.91, 1.49, { size: .096, color: '#516b7a', z: .44 });
  }
  return group;
}

export function createInfomeInterface(options) {
  const { group, round, slab, label, dot } = modelKit(options);
  round(7.16, 5.85, 0xf9fafc, 0, -.915, 0);
  round(6.91, .45, 0xffffff, 0, 1.73, .16);
  dot(-3.23, 1.73, .29, 0x7b63e8, .075);
  label('infome', -3.06, 1.73, 1.31, { size: .164 });
  label('Candidate review', -1.90, 1.73, 2.72, { size: .14 });

  round(6.85, .57, 0xece8fb, 0, 1.13, .23);
  label('Office task', -3.22, 1.23, 1.18, { size: .12, color: '#634ea6' });
  label('What we saw', -3.22, 1.00, 1.40, { size: .112 });
  label('Replaced the texture in the editor', -1.75, 1.00, 4.26, { size: .117, weight: 400 });

  round(6.82, 1.47, 0xffffff, 0, .018, .17);
  label('Against the rubric', -3.22, .61, 2.1, { size: .14 });
  const rubric = [
    ['Technical', 'Partly', 0x5baee6],
    ['Creative', 'Met', 0xee8a8a],
    ['Problem-solving', 'Partly', 0x9f8be7],
    ['Efficiency', 'Met', 0x91bf57],
  ];
  rubric.forEach(([name, result, color], index) => {
    const y = .35 - index * .27;
    slab(6.35, .016, 0xe4e5ee, 0, y - .14, .287, .022);
    dot(-3.13, y, .316, color, .035);
    label(name, -3.01, y, 2.52, { size: .112 });
    round(.87, .235, result === 'Met' ? 0xe4f4de : 0xf9edcd, 2.65, y, .28, .07);
    label(result, 2.34, y, .67, { size: .094, color: result === 'Met' ? '#367447' : '#876427', z: .40 });
  });
  round(6.84, 1.12, 0xf0edfb, 0, -1.47, .22);
  label('What it might mean', -3.21, -1.12, 2.38, { size: .15 });
  for (const [index, value] of ['A gap in Unity runtime knowledge', 'Is asking for help clear?', 'The task setting itself'].entries()) {
    const x = -2.19 + index * 2.17;
    round(2.03, .30, 0xffffff, x, -1.63, .33);
    label(value, x - .87, -1.63, 1.73, { size: .088, color: '#624da9', z: .44 });
  }
  round(6.84, 1.26, 0xffffff, 0, -2.78, .21);
  label('How to check', -3.22, -2.31, 2.00, { size: .15, color: '#624da9' });
  label('Ask what they would have tried next', -3.20, -2.64, 5.19, { size: .136, weight: 400 });
  label('Tell them asking is okay', -3.20, -2.94, 4.24, { size: .136, weight: 400 });
  label('Check what happens on a second pass', -3.20, -3.21, 5.24, { size: .125, weight: 400 });
  return group;
}
