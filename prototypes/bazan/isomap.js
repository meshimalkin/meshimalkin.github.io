/* Bazan isometric map — drawn as an illustration (SVG), not a 3D engine.
   IsoMap.build(layout, {rot, closures}) → { svg, P(x,y,z) }   rot = 0..3 quarter turns.
   Screen: sx = (x - y)·C·K, sy = (x + y)·S·K − z·K.  +x faces = shadow side (right), +y faces = lit side (left). */
(function () {
  'use strict';
  const K = 14, C = Math.cos(Math.PI / 6), S = .5;
  const XS = [0, 12, 20, 31, 40, 51, 60], YS = [0, 12, 20, 31, 40];
  const SKIP = new Set(['h2:1', 'v5:2', 'v2:3', 'h3:4', 'v1:0']);
  const INK = '#4F7BE3', LINE = '#A6BFF1', CX0 = 30.75, CY0 = 20.25, W = 1700, H = 1250;
  const f = v => v.toFixed(1);

  const DEFS = `<defs>
<linearGradient id="gTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#EEF4FF"/></linearGradient>
<linearGradient id="gL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6F9FF"/><stop offset="1" stop-color="#E2ECFD"/></linearGradient>
<linearGradient id="gR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCE7FC"/><stop offset="1" stop-color="#C3D5F7"/></linearGradient>
<linearGradient id="gCyl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F3F7FF"/><stop offset=".35" stop-color="#FBFCFF"/><stop offset=".75" stop-color="#D9E5FC"/><stop offset="1" stop-color="#BED1F6"/></linearGradient>
<linearGradient id="gHl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6F94FF"/><stop offset=".4" stop-color="#4C76FF"/><stop offset="1" stop-color="#2346D6"/></linearGradient>
<linearGradient id="gCrateL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5B83FF"/><stop offset="1" stop-color="#3F68F2"/></linearGradient>
<linearGradient id="gCrateR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A60E8"/><stop offset="1" stop-color="#2A4CCF"/></linearGradient>
<radialGradient id="gSph" cx=".35" cy=".35" r=".75"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#E6EEFD"/><stop offset="1" stop-color="#BED1F6"/></radialGradient>
<linearGradient id="gGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#CFE0FF"/><stop offset="1" stop-color="#9DBBF7"/></linearGradient>
<filter id="fSh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.2"/></filter>
<pattern id="pStripe" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#fff"/><rect width="4" height="8" fill="#E5172B"/></pattern>
</defs>`;

  function build(layout, opt = {}) {
    const ROT = ((opt.rot || 0) % 4 + 4) % 4;
    let OX = 0, OY = 0;
    const P = (x, y, z = 0) => [(x - y) * C * K + OX, (x + y) * S * K - z * K + OY];
    const RT = (x, y) => { for (let i = 0; i < ROT; i++) [x, y] = [CX0 - (y - CY0), CY0 + (x - CX0)]; return [x, y]; };
    const RRECT = (x0, y0, x1, y1) => { const a = RT(x0, y0), b = RT(x1, y1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; };
    { const c = P(CX0, CY0); OX = W / 2 - c[0]; OY = 650 - c[1]; }
    const pts = ps => ps.map(p => P(...p)).map(q => f(q[0]) + ',' + f(q[1])).join(' ');
    const poly = (ps, fill, stroke = 'none', sw = 0, extra = '') => `<polygon points="${pts(ps)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" ${extra}/>`;
    const line = (a, b, stroke, sw) => { const p = P(...a), q = P(...b); return `<line x1="${f(p[0])}" y1="${f(p[1])}" x2="${f(q[0])}" y2="${f(q[1])}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"/>`; };
    const items = [], shadows = [];
    const add = (d, s) => items.push([d, s]);

    function convex(p) {
      p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
      for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
      for (const q of p.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
      return lo.slice(0, -1).concat(up.slice(0, -1));
    }
    const shPoly = ps => shadows.push(`<polygon points="${convex(ps.map(([a, b]) => P(a, b, .05))).map(q => f(q[0]) + ',' + f(q[1])).join(' ')}"/>`);
    const shadowBox = (x0, y0, x1, y1, h) => { const dx = h * .55, dy = -h * .32; shPoly([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0 + dx, y0 + dy], [x1 + dx, y0 + dy], [x1 + dx, y1 + dy], [x0 + dx, y1 + dy]]); };
    const shadowCyl = (cx, cy, r, h) => { const dx = h * .55, dy = -h * .32, ps = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; ps.push([cx + r * Math.cos(a), cy + r * Math.sin(a)], [cx + dx + r * Math.cos(a), cy + dy + r * Math.sin(a)]); } shPoly(ps); };

    function boxShape(x0, y0, x1, y1, h, z = 0, top = 'url(#gTop)', L = 'url(#gL)', R = 'url(#gR)', ink = INK, ln = LINE, sw = 1.1) {
      let s = poly([[x0, y1, z], [x1, y1, z], [x1, y1, z + h], [x0, y1, z + h]], L) + poly([[x1, y0, z], [x1, y1, z], [x1, y1, z + h], [x1, y0, z + h]], R) + poly([[x0, y0, z + h], [x1, y0, z + h], [x1, y1, z + h], [x0, y1, z + h]], top);
      s += line([x1, y1, z], [x1, y1, z + h], ln, .9) + line([x0, y1, z + h], [x1, y1, z + h], ln, .9) + line([x1, y0, z + h], [x1, y1, z + h], ln, .9);
      return s + poly([[x0, y0, z + h], [x1, y0, z + h], [x1, y0, z], [x1, y1, z], [x0, y1, z], [x0, y1, z + h]], 'none', ink, sw);
    }
    const ell = (cx, cy, z, r) => { const p = P(cx, cy, z); return [p[0], p[1], r * C * K * Math.SQRT2, r * S * K * Math.SQRT2]; };
    function cylShape(cx, cy, r, h, o = {}) {
      const [sx, sb, rx, ry] = ell(cx, cy, 0, r), st = ell(cx, cy, h, r)[1], hl = o.hl, ink = hl ? '#2346D6' : INK;
      let s = `<path d="M${f(sx - rx)},${f(st)} L${f(sx - rx)},${f(sb)} A${f(rx)},${f(ry)} 0 0 0 ${f(sx + rx)},${f(sb)} L${f(sx + rx)},${f(st)} Z" fill="${hl ? 'url(#gHl)' : 'url(#gCyl)'}" stroke="${ink}" stroke-width="1.1"/>`;
      for (let i = 1; i <= (o.rings || 0); i++) {
        const yy = sb - (sb - st) * i / (o.rings + 1);
        s += `<path d="M${f(sx - rx)},${f(yy)} A${f(rx)},${f(ry)} 0 0 0 ${f(sx + rx)},${f(yy)}" fill="none" stroke="${hl ? '#9FB9FF' : '#6E96EE'}" stroke-width="2.6"/><path d="M${f(sx - rx)},${f(yy - 2.2)} A${f(rx)},${f(ry)} 0 0 0 ${f(sx + rx)},${f(yy - 2.2)}" fill="none" stroke="#fff" stroke-width=".8" opacity=".8"/>`;
      }
      if (o.ladder !== false && h >= 1.8 && r >= .55) {
        const lx = sx + rx * .55, ly0 = sb + ry * .8, ly1 = st + ry * .8, lc = hl ? '#C7D7FF' : '#8EABEF', n = Math.floor((ly0 - ly1) / 3.6);
        s += `<path d="M${f(lx)},${f(ly0)}V${f(ly1)}M${f(lx + 3.4)},${f(ly0 - .6)}V${f(ly1 - .6)}" stroke="${lc}" stroke-width=".9" fill="none"/>`;
        let d = ''; for (let k = 1; k < n; k++) d += `M${f(lx)},${f(ly1 + 3.6 * k)}h3.4`; s += `<path d="${d}" stroke="${lc}" stroke-width=".7"/>`;
      }
      const top = hl ? '#A9C1FF' : '#FFFFFF';
      s += `<ellipse cx="${f(sx)}" cy="${f(st)}" rx="${f(rx)}" ry="${f(ry)}" fill="${top}" stroke="${ink}" stroke-width="1.1"/>`;
      if (o.roof) s += `<ellipse cx="${f(sx)}" cy="${f(st - 3)}" rx="${f(rx * .62)}" ry="${f(ry * .62)}" fill="${top}" stroke="${hl ? '#2346D6' : LINE}" stroke-width=".9"/><path d="M${f(sx - rx)},${f(st)} Q${f(sx - rx * .8)},${f(st - 3)} ${f(sx - rx * .62)},${f(st - 3)} M${f(sx + rx)},${f(st)} Q${f(sx + rx * .8)},${f(st - 3)} ${f(sx + rx * .62)},${f(st - 3)}" stroke="${LINE}" stroke-width=".8" fill="none"/>`;
      else s += `<ellipse cx="${f(sx)}" cy="${f(st)}" rx="${f(rx * .72)}" ry="${f(ry * .72)}" fill="none" stroke="${hl ? '#5F84F5' : LINE}" stroke-width=".8"/>`;
      return s;
    }

    const draw = {
      box(o) {
        const { x0, y0, x1, y1, h } = o, w = x1 - x0, d = y1 - y0, kind = h <= 1 ? 'crate' : (h >= 3.4 && w * d < 18 ? 'stack' : 'bldg');
        shadowBox(x0, y0, x1, y1, h);
        if (kind === 'crate') {
          let s = boxShape(x0, y0, x1, y1, h, 0, '#2C50D6', 'url(#gCrateL)', 'url(#gCrateR)', '#1C36A8', '#6F92FF');
          const nx = Math.max(2, Math.round(w / .5)), nz = Math.max(2, Math.round(d / .5));
          for (let i = 1; i < nx; i++) s += line([x0 + i * w / nx, y1, .08], [x0 + i * w / nx, y1, h * .85], '#2A4AC4', .8);
          for (let i = 1; i < nz; i++) s += line([x1, y0 + i * d / nz, .08], [x1, y0 + i * d / nz, h * .85], '#1F3BB0', .8);
          if (Math.min(w, d) >= 1.2) {
            const ax = w >= d, L_ = ax ? w : d, n = Math.floor((L_ - .3) / .44);
            for (let i = 0; i < n; i++) { const t = .37 + i * .44, a = ax ? [x0 + t, y0 + .2, h + .12] : [x0 + .2, y0 + t, h + .12], b = ax ? [x0 + t, y1 - .2, h + .12] : [x1 - .2, y0 + t, h + .12]; s += line(a, b, '#AFC4F6', 6.4) + line(a, b, '#FFFFFF', 4.8); }
          }
          return add(x1 + y1, s);
        }
        let s = boxShape(x0, y0, x1, y1, h);
        if (kind === 'stack') {
          const n = Math.max(3, Math.round(h / 1.1));
          for (let k = 1; k < n; k++) { const z = h * k / n; s += line([x0, y1, z], [x1, y1, z], '#9DB8F0', 1) + line([x1, y1, z], [x1, y0, z], '#86A6EC', 1); }
          for (let k = 0; k < n; k++) { const z = h * (k + .5) / n; s += line([x0 + w * .15, y1, z], [x0 + w * .75, y1, z], '#7B9DEB', 2.6) + line([x1, y1 - d * .15, z], [x1, y1 - d * .7, z], '#6A90EA', 2.6); }
        } else {
          for (let k = 0; k < 3; k++) { const z = h * .78 - k * .26; if (z > .3) s += line([x1, y0 + d * .25, z], [x1, y0 + d * .75, z], '#4F7BE8', 2.1); }
          const pw = Math.min(w * .22, 1.6), ph = Math.min(h * .42, 1);
          s += poly([[x0 + w * .1, y1, 0], [x0 + w * .1 + pw, y1, 0], [x0 + w * .1 + pw, y1, ph], [x0 + w * .1, y1, ph]], '#7C9FF0', '#5A82E6', .7);
          s += line([x0 + w * .55, y1, h * .82], [x0 + w * .85, y1, h * .82], '#B4C8F5', 1.6);
        }
        if (w * d > 5) { const n = w * d > 14 ? 3 : 2; for (let k = 0; k < n; k++) { const ux = x0 + w * (.18 + k * .22), uy = y0 + d * .25; s += boxShape(ux, uy, ux + Math.min(.9, w * .15), uy + Math.min(.7, d * .2), .32, h, undefined, undefined, undefined, INK, LINE, .8); } }
        add(x1 + y1, s);
      },
      cyl(o) {
        const oo = o.o || {}; shadowCyl(o.x, o.y, o.r, o.h); let s = '';
        if (o.r >= 1.2 && o.h < 4 && !oo.hl) { const [sx, sb, rx, ry] = ell(o.x, o.y, 0, o.r + .45), st = ell(o.x, o.y, .32, o.r + .45)[1]; s += `<path d="M${f(sx - rx)},${f(st)} L${f(sx - rx)},${f(sb)} A${f(rx)},${f(ry)} 0 0 0 ${f(sx + rx)},${f(sb)} L${f(sx + rx)},${f(st)} Z" fill="#6E96EE" stroke="${INK}" stroke-width="1"/><ellipse cx="${f(sx)}" cy="${f(st)}" rx="${f(rx)}" ry="${f(ry)}" fill="#EAF1FF" stroke="${INK}" stroke-width="1"/>`; }
        s += cylShape(o.x, o.y, o.r, o.h, { hl: oo.hl, rings: oo.rings, roof: oo.roof });
        add(o.x + o.y + o.r, s);
      },
      sph(o) {
        const { x, y, r } = o; shadowCyl(x, y, r * .8, r * 2 + .9); let s = '';
        for (const [dx, dy] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7]]) s += line([x + dx * r, y + dy * r, 0], [x + dx * r, y + dy * r, .9 + r * .4], '#8EABEF', 1.6);
        const [cx, cy] = P(x, y, r + .9), R = r * K * 1.05;
        s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R)}" fill="url(#gSph)" stroke="${INK}" stroke-width="1.1"/><path d="M${f(cx - R)},${f(cy)} A${f(R)},${f(r * K * .45)} 0 0 0 ${f(cx + R)},${f(cy)}" fill="none" stroke="#9DB8F0" stroke-width=".9"/>`;
        add(x + y + r, s);
      },
      silo(o) {
        const { x, y, r, h } = o; shadowCyl(x, y, r, h + r);
        let s = cylShape(x, y, r, h); const [sx, st, rx, ry] = ell(x, y, h, r), [tx, ty] = P(x, y, h + r * 1.1);
        s += `<path d="M${f(sx - rx)},${f(st)} Q${f(sx - rx * .7)},${f(ty + 2)} ${f(tx)},${f(ty)} Q${f(sx + rx * .7)},${f(ty + 2)} ${f(sx + rx)},${f(st)} A${f(rx)},${f(ry)} 0 0 1 ${f(sx - rx)},${f(st)} Z" fill="url(#gCyl)" stroke="${INK}" stroke-width="1.1"/>`;
        add(x + y + r, s);
      },
      pipe(o) {
        const [ax, ay] = o.a, [bx, by] = o.b, y = o.y, n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 3)); let s = '';
        for (let i = 0; i <= n; i++) { const px = ax + (bx - ax) * i / n, py = ay + (by - ay) * i / n; s += line([px, py, 0], [px, py, y + .45], '#9DB8F0', 2.2) + line([px, py, 0], [px, py, y + .45], '#F4F8FF', .9); }
        for (const dz of [0, .45]) s += line([ax, ay, y + dz], [bx, by, y + dz], '#8EABEF', 3.6) + line([ax, ay, y + dz], [bx, by, y + dz], '#FFFFFF', 1.8);
        add(Math.min(ax + ay, bx + by) - 1, s);
      },
      saw(o) {
        const { x0, y0, x1, y1, h, n } = o; shadowBox(x0, y0, x1, y1, h + 1); let s = boxShape(x0, y0, x1, y1, h);
        if (o.ay) { const w = (y1 - y0) / n; for (let i = 0; i < n; i++) { const a = y0 + i * w, b = a + w, th = w * .55; s += poly([[x0, a, h], [x0, b, h + th], [x1, b, h + th], [x1, a, h]], 'url(#gTop)', LINE, .8) + poly([[x0, b, h], [x1, b, h], [x1, b, h + th], [x0, b, h + th]], 'url(#gGlass)', INK, .9) + poly([[x1, a, h], [x1, b, h], [x1, b, h + th]], 'url(#gR)', INK, .9); } }
        else { const w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const a = x0 + i * w, b = a + w, th = w * .55; s += poly([[a, y0, h], [b, y0, h + th], [b, y1, h + th], [a, y1, h]], 'url(#gTop)', LINE, .8) + poly([[b, y0, h], [b, y1, h], [b, y1, h + th], [b, y0, h + th]], 'url(#gGlass)', INK, .9) + poly([[a, y1, h], [b, y1, h], [b, y1, h + th]], 'url(#gL)', INK, .9); } }
        add(x1 + y1, s);
      },
      truck(o) {
        const { x, y } = o, cab = ['#7C9FF0', '#5F86F2', '#3F66E0', '#2346D6'];
        const s = o.d === 'x' ? boxShape(x - 1.2, y - .5, x + 1.2, y + .5, 1.05, .1, undefined, undefined, undefined, INK, LINE, .9) + boxShape(x + 1.25, y - .47, x + 2.05, y + .47, .85, .1, ...cab, LINE, .9)
                              : boxShape(x - .5, y - 1.2, x + .5, y + 1.2, 1.05, .1, undefined, undefined, undefined, INK, LINE, .9) + boxShape(x - .47, y + 1.25, x + .47, y + 2.05, .85, .1, ...cab, LINE, .9);
        add(x + y + 2, s);
      }
    };

    // ---------- ground: land slab, roads, platforms ----------
    let g = '';
    let LP = [[-5, -7], [61, -7], [66.5, -2], [66.5, 43.5], [47, 43.5], [47, 47.5], [7, 47.5], [7, 43.5], [-5, 43.5]].map(q => RT(...q));
    const outline = [];
    LP.forEach((p, i) => {
      const a = LP[(i + LP.length - 1) % LP.length], b = LP[(i + 1) % LP.length], ua = [a[0] - p[0], a[1] - p[1]], ub = [b[0] - p[0], b[1] - p[1]], la = Math.hypot(...ua), lb = Math.hypot(...ub), r = Math.min(2.4, la / 2, lb / 2);
      const pa = [p[0] + ua[0] / la * r, p[1] + ua[1] / la * r], pb = [p[0] + ub[0] / lb * r, p[1] + ub[1] / lb * r];
      for (let t = 0; t < 7; t++) { const u = t / 6; outline.push([(1 - u) ** 2 * pa[0] + 2 * (1 - u) * u * p[0] + u * u * pb[0], (1 - u) ** 2 * pa[1] + 2 * (1 - u) * u * p[1] + u * u * pb[1]]); }
    });
    g += `<g filter="url(#fSh)" opacity=".35">${poly(outline.map(([x, y]) => [x + 1.5, y - .8, -1.3]), '#9DB8F0')}</g>`;
    for (let i = 0; i < outline.length; i++) { const a = outline[(i + outline.length - 1) % outline.length], b = outline[i]; g += poly([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], -1.3], [a[0], a[1], -1.3]], '#D7E3FB'); }
    const LANDPTS = pts(outline.map(([x, y]) => [x, y, 0]));
    g += poly(outline.map(([x, y]) => [x, y, -1.3]), 'none', '#9DB8F0', 1) + poly(outline.map(([x, y]) => [x, y, 0]), '#F7FAFF', '#8EABEF', 1.2);
    let segs = [];
    for (let r = 0; r < YS.length; r++) for (let c = 0; c < XS.length - 1; c++) if (!SKIP.has('h' + r + ':' + c)) segs.push([XS[c], YS[r], XS[c + 1], YS[r]]);
    for (let c = 0; c < XS.length; c++) for (let r = 0; r < YS.length - 1; r++) if (!SKIP.has('v' + c + ':' + r)) segs.push([XS[c], YS[r], XS[c], YS[r + 1]]);
    segs = segs.map(([a, b, c, d]) => { const p = RT(a, b), q = RT(c, d); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; });
    for (const [ax, ay, bx, by] of segs) g += poly([[ax - 1.25, ay - 1.25], [bx + 1.25, ay - 1.25], [bx + 1.25, by + 1.25], [ax - 1.25, by + 1.25]], '#E7EDF7');
    for (const [ax, ay, bx, by] of segs) {
      if (ay === by) for (const yy of [ay - 1.25, ay + 1.25]) g += line([ax + 1.25, yy, 0], [bx - 1.25, yy, 0], '#BFD0F5', .9);
      else for (const xx of [ax - 1.25, ax + 1.25]) g += line([xx, ay + 1.25, 0], [xx, by - 1.25, 0], '#BFD0F5', .9);
      const L = Math.hypot(bx - ax, by - ay), n = Math.floor((L - 3) / 1.6);
      for (let i = 0; i < n; i++) { const t0 = (1.8 + i * 1.6) / L, t1 = t0 + .75 / L; g += line([ax + (bx - ax) * t0, ay + (by - ay) * t0, 0], [ax + (bx - ax) * t1, ay + (by - ay) * t1, 0], '#FFFFFF', 1.6); }
    }
    for (let r = 0; r < YS.length - 1; r++) for (let c = 0; c < XS.length - 1; c++) {
      const [x0, y0, x1, y1] = RRECT(XS[c] + 1.55, YS[r] + 1.55, XS[c + 1] - 1.55, YS[r + 1] - 1.55);
      g += poly([[x0, y1, 0], [x1, y1, 0], [x1, y1, .22], [x0, y1, .22]], '#E6EEFD') + poly([[x1, y0, 0], [x1, y1, 0], [x1, y1, .22], [x1, y0, .22]], '#CFDDFA');
      g += poly([[x0, y0, .22], [x1, y0, .22], [x1, y1, .22], [x0, y1, .22]], '#FFFFFF', '#9DB8F0', 1) + poly([[x0 + .45, y0 + .45, .22], [x1 - .45, y0 + .45, .22], [x1 - .45, y1 - .45, .22], [x0 + .45, y1 - .45, .22]], 'none', '#C9D8F7', .8);
    }

    // ---------- structures ----------
    for (const src of layout) {
      const o = Object.assign({}, src);
      if ('x0' in o) [o.x0, o.y0, o.x1, o.y1] = RRECT(o.x0, o.y0, o.x1, o.y1);
      if ('x' in o) [o.x, o.y] = RT(o.x, o.y);
      if ('a' in o) { o.a = RT(...o.a); o.b = RT(...o.b); }
      if (o.t === 'saw' && ROT % 2) o.ay = true;
      if (o.t === 'truck' && ROT % 2) o.d = o.d === 'x' ? 'z' : 'x';
      if (draw[o.t]) draw[o.t](o);
    }

    // ---------- closures: red zone + striped barriers (state-driven) ----------
    let red = '';
    for (const cl of (opt.closures || [])) {
      let [ax, ay] = RT(cl[0], cl[1]), [bx, by] = RT(cl[2], cl[3]);
      [ax, bx] = [Math.min(ax, bx), Math.max(ax, bx)]; [ay, by] = [Math.min(ay, by), Math.max(ay, by)];
      let x0 = ax - 1.1, x1 = bx + 1.1, y0 = ay - 1.1, y1 = by + 1.1; const vert = ax === bx;
      if (vert) { y0 += 1.6; y1 -= 1.6; } else { x0 += 1.6; x1 -= 1.6; }
      red += poly([[x0, y0, .05], [x1, y0, .05], [x1, y1, .05], [x0, y1, .05]], '#FF3B47', 'none', 0, 'opacity=".34"');   // zone: on the ground, under everything
      const ends = vert ? [[ax, y0 + .2], [ax, y1 - .2]] : [[x0 + .2, ay], [x1 - .2, ay]];
      for (const [ex, ey] of ends) {
        const a0 = vert ? [ex - 1.15, ey] : [ex, ey - 1.15], a1 = vert ? [ex + 1.15, ey] : [ex, ey + 1.15];
        let bs = '';
        for (const p of [a0, a1]) bs += line([p[0], p[1], 0], [p[0], p[1], 1.9], '#B50E1C', 3.2) + line([p[0], p[1], 0], [p[0], p[1], .05], '#E5172B', 7);
        bs += poly([[a0[0], a0[1], 1], [a1[0], a1[1], 1], [a1[0], a1[1], 1.85], [a0[0], a0[1], 1.85]], 'url(#pStripe)', '#B00D1B', 1.4) + poly([[a0[0], a0[1], .45], [a1[0], a1[1], .45], [a1[0], a1[1], .75], [a0[0], a0[1], .75]], 'url(#pStripe)', '#B00D1B', 1.1);
        add(Math.max(a0[0] + a0[1], a1[0] + a1[1]) + .2, bs);   // barrier: sorted with the buildings, so the ones in front hide it
      }
    }

    items.sort((a, b) => a[0] - b[0]);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${DEFS}<g id="ground">${g}</g>`
      + `<clipPath id="cLand"><polygon points="${LANDPTS}"/></clipPath><g clip-path="url(#cLand)"><g filter="url(#fSh)" fill="#6F92EE" opacity=".3">${shadows.join('')}</g></g>`
      + `<g id="closure-zones">${red}</g><g id="structures">${items.map(i => i[1]).join('')}</g></svg>`;
    return { svg, P: (x, y, z = 0) => { const q = RT(x, y); return P(q[0], q[1], z); } };
  }
  window.IsoMap = { build, W, H, XS, YS };
})();
