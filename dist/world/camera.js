function finite(...values) {
    if (!values.every(Number.isFinite))
        throw new RangeError('Non-finite camera value');
}
function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}
function boundedCenter(origin, extent, viewport, scale, center) {
    const half = viewport / scale / 2;
    return half >= extent / 2 ? origin + extent / 2 : clamp(center, origin + half, origin + extent - half);
}
export class MapCamera {
    bounds;
    viewport;
    kind;
    center;
    zoom;
    scale;
    constructor(bounds, viewport, kind, center, zoom = 1) {
        finite(bounds.x, bounds.y, bounds.width, bounds.height, bounds.x + bounds.width, bounds.y + bounds.height, viewport.width, viewport.height, zoom);
        if (bounds.width <= 0 || bounds.height <= 0 || viewport.width <= 0 || viewport.height <= 0 || zoom <= 0) {
            throw new RangeError('Camera extents and zoom must be positive');
        }
        if (kind !== 'world' && kind !== 'region')
            throw new RangeError('Invalid camera kind');
        this.bounds = Object.freeze({ ...bounds });
        this.viewport = Object.freeze({ ...viewport });
        this.kind = kind;
        this.zoom = clamp(zoom, 1, kind === 'world' ? 3 : 6);
        this.scale = Math.min(viewport.width / bounds.width, viewport.height / bounds.height) * this.zoom;
        finite(this.scale, 1 / this.scale);
        if (this.scale <= 0)
            throw new RangeError('Invalid camera scale');
        const target = center ?? { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
        finite(target.x, target.y);
        this.center = Object.freeze({
            x: boundedCenter(bounds.x, bounds.width, viewport.width, this.scale, target.x),
            y: boundedCenter(bounds.y, bounds.height, viewport.height, this.scale, target.y),
        });
        this.getMatrix();
        this.getInverseMatrix();
        Object.freeze(this);
    }
    getMatrix() {
        const e = this.viewport.width / 2 - this.scale * this.center.x;
        const f = this.viewport.height / 2 - this.scale * this.center.y;
        finite(e, f);
        return { a: this.scale, b: 0, c: 0, d: this.scale, e, f };
    }
    getInverseMatrix() {
        const m = this.getMatrix(), a = 1 / m.a, e = -m.e / m.a, f = -m.f / m.d;
        finite(a, e, f);
        return { a, b: 0, c: 0, d: a, e, f };
    }
    worldToScreen(point) {
        finite(point.x, point.y);
        const m = this.getMatrix();
        const result = { x: m.a * point.x + m.e, y: m.d * point.y + m.f };
        finite(result.x, result.y);
        return result;
    }
    screenToWorld(point) {
        finite(point.x, point.y);
        const m = this.getMatrix();
        const result = { x: (point.x - m.e) / m.a, y: (point.y - m.f) / m.d };
        finite(result.x, result.y);
        return result;
    }
    zoomAt(anchor, factor) {
        finite(anchor.x, anchor.y, factor);
        if (factor <= 0)
            throw new RangeError('Zoom factor must be positive');
        const zoom = clamp(this.zoom * factor, 1, this.kind === 'world' ? 3 : 6);
        if (zoom === this.zoom)
            return this;
        const p = this.screenToWorld(anchor);
        const scale = this.scale / this.zoom * zoom;
        return new MapCamera(this.bounds, this.viewport, this.kind, {
            x: p.x + (this.viewport.width / 2 - anchor.x) / scale,
            y: p.y + (this.viewport.height / 2 - anchor.y) / scale,
        }, zoom);
    }
    pan(delta) {
        finite(delta.x, delta.y);
        return new MapCamera(this.bounds, this.viewport, this.kind, {
            x: this.center.x - delta.x / this.scale,
            y: this.center.y - delta.y / this.scale,
        }, this.zoom);
    }
    fit() { return new MapCamera(this.bounds, this.viewport, this.kind); }
    recenter() { return this.fit(); }
    resize(viewport) {
        return new MapCamera(this.bounds, viewport, this.kind, this.center, this.zoom);
    }
    getVisibleBounds() {
        const topLeft = this.screenToWorld({ x: 0, y: 0 });
        return { ...topLeft, width: this.viewport.width / this.scale, height: this.viewport.height / this.scale };
    }
}
