const point = p => ({ x: p.x, y: p.y });
const delta = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// Gesture state is independent of the DOM and of gameplay.
export class MapGesture {
  #pointers = new Map();
  #mode = 'idle';
  #start = null;
  #actions;
  constructor(actions) { this.#actions = actions; }
  has(id) { return this.#pointers.has(id); }
  get active() { return this.#pointers.size > 0; }
  down(p) {
    if (this.has(p.id)) return;
    this.#pointers.set(p.id, point(p));
    if (this.#pointers.size === 1) { this.#start = { ...p }; this.#mode = 'tap'; }
    else if (this.#pointers.size === 2 && this.#mode !== 'blocked') this.#mode = 'pinch';
    else this.#mode = 'blocked';
  }
  move(p) {
    const old = this.#pointers.get(p.id);
    if (!old || distance(old, p) === 0) return;
    const before = [...this.#pointers.values()];
    this.#pointers.set(p.id, point(p));
    if (this.#mode === 'tap') {
      const threshold = this.#start.type === 'touch' ? 10 : 5;
      if (distance(p, this.#start) < threshold) return;
      this.#mode = 'pan'; this.#actions.pan(delta(p, this.#start));
    } else if (this.#mode === 'pan') this.#actions.pan(delta(p, old));
    else if (this.#mode === 'pinch') {
      const after = [...this.#pointers.values()];
      const a = midpoint(...before), b = midpoint(...after), d0 = distance(...before), d1 = distance(...after);
      if (d0 > 0 && d1 > 0 && d0 !== d1) this.#actions.zoom(a, d1 / d0);
      if (distance(a, b) > 0) this.#actions.pan(delta(b, a));
    }
  }
  up(p) {
    if (!this.has(p.id)) return;
    this.move(p);
    const target = this.#mode === 'tap' && this.#start.target === p.target ? p.target : null;
    this.#pointers.delete(p.id);
    this.#mode = this.active ? 'blocked' : 'idle'; this.#start = null;
    if (target !== null && target !== undefined) this.#actions.select(target);
  }
  cancel(id) {
    if (id === undefined) this.#pointers.clear();
    else if (!this.#pointers.delete(id)) return;
    this.#mode = this.active ? 'blocked' : 'idle'; this.#start = null;
  }
}

export function wheelFactor(deltaY, deltaMode, height) {
  const pixels = deltaY * (deltaMode === 1 ? 16 : deltaMode === 2 ? height : 1);
  return Number.isFinite(pixels) ? Math.exp(-Math.max(-600, Math.min(600, pixels)) * 0.002) : 1;
}

export function bindMapInteraction(map, actions) {
  let dirty = false;
  const captured = new Set();
  const gesture = new MapGesture({
    pan: d => { actions.pan(d); dirty = true; },
    zoom: (p, f) => { actions.zoom(p, f); dirty = true; },
    select: actions.select,
  });
  const flush = () => { if (dirty) { dirty = false; actions.render(); } };
  const sample = (event, target = null) => {
    const rect = map.getBoundingClientRect();
    return { id: event.pointerId, type: event.pointerType, x: event.clientX - rect.left, y: event.clientY - rect.top, target };
  };
  function release(id) {
    captured.delete(id);
    if (map.hasPointerCapture(id)) map.releasePointerCapture(id);
  }
  function cancel() {
    gesture.cancel();
    for (const id of [...captured]) release(id);
  }
  const handlers = {
    pointerdown(event) {
      if (event.button !== 0 || gesture.has(event.pointerId)) return;
      gesture.down(sample(event, actions.hitTest(event.clientX, event.clientY)));
      try { map.setPointerCapture(event.pointerId); captured.add(event.pointerId); }
      catch { cancel(); }
    },
    pointermove(event) { gesture.move(sample(event)); flush(); },
    pointerup(event) {
      if (!gesture.has(event.pointerId)) return;
      gesture.up(sample(event, actions.hitTest(event.clientX, event.clientY)));
      release(event.pointerId); flush();
    },
    pointercancel(event) { gesture.cancel(event.pointerId); release(event.pointerId); },
    lostpointercapture(event) { gesture.cancel(event.pointerId); captured.delete(event.pointerId); },
    click(event) {
      // Pointer selection is owned by pointerup; native clicks must not repeat it.
      event.stopImmediatePropagation();
      if (event.detail !== 0 || event.pointerType) { event.preventDefault(); return; }
      if (gesture.active) return;
      const target = actions.keyboardTarget(event.target);
      if (target) actions.select(target);
    },
    wheel(event) {
      event.preventDefault();
      if (gesture.active) return;
      const factor = wheelFactor(event.deltaY, event.deltaMode, map.clientHeight);
      if (factor !== 1) { actions.zoom(point(sample(event)), factor); actions.render(); }
    },
  };
  for (const [type, handler] of Object.entries(handlers)) map.addEventListener(type, handler, type === 'wheel' ? { passive: false } : type === 'click' ? { capture: true } : undefined);
  return { cancel, destroy() { cancel(); for (const [type, handler] of Object.entries(handlers)) map.removeEventListener(type, handler, type === 'click'); } };
}
