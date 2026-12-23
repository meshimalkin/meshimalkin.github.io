import { bounds, clamp, frameCamera, levelFor, zoomAt } from './workspace.js';

const canvasControls = '.rail,.dock,.minimap,.canvas-caption,.lens-bar,.preview-bar,.investigation-update';

export function connectCanvas({ viewport, world, map, workspace, render, refreshMap, persist, layout, canEdit, isPan, activate, scrollPage }) {
  let drag, animation, frame, gestureFrame, saveTimer, space = false, level, renderedScale;
  const pointers = new Map();
  const panSize = () => ({ width: viewport.clientWidth, height: viewport.clientHeight });
  const coords = event => {
    const box = viewport.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const project = (point, camera = workspace().camera) => ({
    x: (point.x - camera.x) / camera.scale, y: (point.y - camera.y) / camera.scale
  });
  function refresh(redraw = false) {
    const camera = workspace().camera;
    world.style.transform = `translate(${camera.x}px,${camera.y}px) scale(${camera.scale})`;
    world.style.setProperty('--inverse-scale', 1 / camera.scale);
    viewport.style.backgroundPosition = `${camera.x % 20}px ${camera.y % 20}px`;
    document.querySelector('#zoom').textContent = Math.round(camera.scale * 100) + '%';
    const next = levelFor(camera.scale, level);
    if (next !== level || (next === 0 && Math.abs(camera.scale - renderedScale) >= .02)) {
      level = next;
      renderedScale = camera.scale;
      redraw = true;
    }
    if (redraw) render();
    refreshMap();
  }
  function update(camera) {
    workspace().camera = camera;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => refresh());
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 180);
  }
  function go(camera, smooth = true) {
    cancelAnimationFrame(animation);
    if (!smooth || matchMedia('(prefers-reduced-motion: reduce)').matches) return update(camera);
    const original = workspace().camera;
    const start = performance.now();
    const tick = now => {
      const p = 1 - (1 - clamp((now - start) / 270, 0, 1)) ** 3;
      update({ x: original.x + (camera.x - original.x) * p, y: original.y + (camera.y - original.y) * p,
        scale: original.scale + (camera.scale - original.scale) * p });
      if (p < 1) animation = requestAnimationFrame(tick);
    };
    animation = requestAnimationFrame(tick);
  }
  function center(box = bounds(workspace().windows), focus = false, animate = true) {
    const { width, height } = panSize();
    go(frameCamera(box, width, height, focus), animate);
  }
  function zoom(by, point = { x: viewport.clientWidth / 2, y: viewport.clientHeight / 2 }, smooth = false) {
    const camera = workspace().camera;
    go(zoomAt(camera, camera.scale * by, point.x, point.y), smooth);
  }
  function wheel(event) {
    const scroller = event.target.closest('.window-content, .virtual, .inventory-critical-list');
    if (!event.ctrlKey && scroller && scroller.scrollHeight > scroller.clientHeight + 1) return;
    if (event.target.closest(canvasControls)) return;
    event.preventDefault();
    const distance = event.deltaY * (event.deltaMode ? 16 : 1);
    if (scrollPage && !event.ctrlKey) {
      scrollPage(distance);
      return;
    }
    zoom(Math.exp(-clamp(distance, -120, 120) * .0025), coords(event));
  }
  function cancelDrag() {
    if (!drag) return;
    cancelAnimationFrame(gestureFrame);
    gestureFrame = undefined;
    if (drag.type === 'pan') update(drag.camera);
    for (const { element, w } of drag.items ?? []) {
      if (!element) continue;
      element.style.left = w.x + 'px';
      element.style.top = w.y + 'px';
      element.style.width = w.w + 'px';
      element.style.height = w.h + 'px';
    }
    if (drag.type === 'zone') {
      drag.zoneElement.style.left = drag.zoneX + 'px';
      drag.zoneElement.style.top = drag.zoneY + 'px';
    }
    drag = undefined;
    viewport.classList.remove('dragging');
  }
  function pointerDown(event) {
    const middle = event.button === 1;
    if ((!middle && event.button !== 0) || event.target.closest(canvasControls)) return;
    if (middle) event.preventDefault();
    const point = coords(event);
    if (event.pointerType === 'touch') pointers.set(event.pointerId, point);
    if (pointers.size === 2) {
      cancelDrag();
      cancelAnimationFrame(animation);
      const [a, b] = [...pointers.values()];
      drag = { type: 'pinch', distance: Math.hypot(a.x - b.x, a.y - b.y),
        center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, camera: { ...workspace().camera } };
      viewport.setPointerCapture(event.pointerId);
      return;
    }
    if (drag) return;
    const element = event.target.closest('.window');
    const interactive = event.target.closest('button,input,textarea,select,a,.virtual');
    const pan = middle || space || isPan() || (!element && !event.target.closest('.zone') && !interactive);
    const type = pan ? 'pan' : interactive && !event.target.closest('.resize') ? '' :
      event.target.closest('.resize') ? 'resize' : event.target.closest('.window-title') ? 'move' :
      event.target.closest('.zone-title') ? 'zone' : '';
    if (element && !pan) activate(element.dataset.window);
    if (!type || (type !== 'pan' && !canEdit())) return;
    event.preventDefault();
    cancelAnimationFrame(animation);
    const camera = { ...workspace().camera };
    const zoneElement = event.target.closest('.zone');
    const items = type === 'zone'
      ? workspace().windows.filter(w => !w.hidden && workspace().zoneIds[w.id] === zoneElement.dataset.zone)
        .map(w => ({ w, element: world.querySelector(`[data-window="${w.id}"]`) }))
      : element && !pan ? [{ w: workspace().windows.find(w => w.id === element.dataset.window), element }] : [];
    drag = { type, point, camera, items, pointerId: event.pointerId, zoneElement,
      zoneX: parseFloat(zoneElement?.style.left), zoneY: parseFloat(zoneElement?.style.top) };
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('dragging');
  }
  function pointerMove(event) {
    const point = coords(event);
    if (pointers.has(event.pointerId)) pointers.set(event.pointerId, point);
    if (drag?.type === 'pinch' && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const { center, distance, camera } = drag;
      if (!distance) return;
      const next = zoomAt(camera, camera.scale * Math.hypot(a.x - b.x, a.y - b.y) / distance, center.x, center.y);
      next.x += (a.x + b.x) / 2 - center.x;
      next.y += (a.y + b.y) / 2 - center.y;
      update(next);
      return;
    }
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = point.x - drag.point.x, dy = point.y - drag.point.y;
    if (!drag.changed && Math.hypot(dx, dy) < 3) return;
    drag.changed = true;
    drag.dx = dx / drag.camera.scale;
    drag.dy = dy / drag.camera.scale;
    if (drag.type === 'pan') return update({ ...drag.camera, x: drag.camera.x + dx, y: drag.camera.y + dy });
    if (gestureFrame == null) gestureFrame = requestAnimationFrame(drawGesture);
  }
  function geometry(w, gesture) {
    if (gesture.type === 'resize') {
      return { x: w.x, y: w.y, w: Math.max(280, w.w + gesture.dx), h: Math.max(180, w.h + gesture.dy) };
    }
    return { x: w.x + gesture.dx, y: w.y + gesture.dy, w: w.w, h: w.h };
  }
  function drawGesture() {
    gestureFrame = undefined;
    for (const { w, element } of drag.items) {
      if (!element) continue;
      const next = geometry(w, drag);
      Object.assign(element.style, { left: next.x + 'px', top: next.y + 'px', width: next.w + 'px', height: next.h + 'px' });
    }
    if (drag.type === 'zone') {
      drag.zoneElement.style.left = drag.zoneX + drag.dx + 'px';
      drag.zoneElement.style.top = drag.zoneY + drag.dy + 'px';
    }
  }
  function pointerUp(event) {
    pointers.delete(event.pointerId);
    if (drag?.type === 'pinch') {
      drag = undefined;
      return;
    }
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (event.type === 'pointercancel' || event.type === 'lostpointercapture') return cancelDrag();
    const completed = drag;
    cancelAnimationFrame(gestureFrame);
    gestureFrame = undefined;
    drag = undefined;
    viewport.classList.remove('dragging');
    if (!completed.changed || completed.type === 'pan' || !completed.items.length) return;
    document.dispatchEvent(new Event('prism-layout-gesture'));
    layout(() => {
      for (const { w } of completed.items) Object.assign(w, geometry(w, completed));
    });
  }
  viewport.addEventListener('wheel', wheel, { passive: false });
  viewport.addEventListener('pointerdown', pointerDown);
  viewport.addEventListener('pointermove', pointerMove);
  viewport.addEventListener('auxclick', event => {
    if (event.button === 1 && !event.target.closest(canvasControls)) event.preventDefault();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) viewport.addEventListener(type, pointerUp);
  viewport.addEventListener('dblclick', event => {
    const head = event.target.closest('.window-title');
    if (head && !event.target.closest('button')) {
      const w = workspace().windows.find(w => w.id === head.closest('.window').dataset.window);
      center(w, true);
    }
  });
  window.addEventListener('blur', () => { space = false; cancelDrag(); pointers.clear(); });
  window.addEventListener('keyup', event => { if (event.code === 'Space') space = false; });
  window.addEventListener('keydown', event => {
    if (event.code === 'Space' && !event.target.closest('input,textarea,select,button,[contenteditable],.virtual,dialog')) {
      event.preventDefault();
      space = true;
    }
  });
  map.addEventListener('click', event => {
    if (event.detail === 0) return center();
    const svg = map.querySelector('svg');
    const rect = svg.getBoundingClientRect();
    const { x, y, width, height } = svg.viewBox.baseVal;
    const point = { x: x + (event.clientX - rect.left) / rect.width * width, y: y + (event.clientY - rect.top) / rect.height * height };
    const { scale } = workspace().camera;
    go({ x: viewport.clientWidth / 2 - point.x * scale, y: viewport.clientHeight / 2 - point.y * scale, scale });
  });
  new ResizeObserver(() => { if (workspace().camera) refreshMap(); }).observe(viewport);
  return { refresh, center, zoom, go, coords, project, level: () => level ?? levelFor(workspace().camera.scale),
    cancel: () => { cancelAnimationFrame(animation); cancelAnimationFrame(frame); cancelDrag(); } };
}
