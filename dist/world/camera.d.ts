export type Point = Readonly<{
    x: number;
    y: number;
}>;
export type Viewport = Readonly<{
    width: number;
    height: number;
}>;
export type Bounds = Point & Viewport;
export type CameraKind = 'world' | 'region';
export type Matrix = Readonly<{
    a: number;
    b: number;
    c: number;
    d: number;
    e: number;
    f: number;
}>;
export declare class MapCamera {
    readonly bounds: Bounds;
    readonly viewport: Viewport;
    readonly kind: CameraKind;
    readonly center: Point;
    readonly zoom: number;
    readonly scale: number;
    constructor(bounds: Bounds, viewport: Viewport, kind: CameraKind, center?: Point, zoom?: number);
    getMatrix(): Matrix;
    getInverseMatrix(): Matrix;
    worldToScreen(point: Point): Point;
    screenToWorld(point: Point): Point;
    zoomAt(anchor: Point, factor: number): MapCamera;
    pan(delta: Point): MapCamera;
    fit(): MapCamera;
    recenter(): MapCamera;
    resize(viewport: Viewport): MapCamera;
    getVisibleBounds(): Bounds;
}
