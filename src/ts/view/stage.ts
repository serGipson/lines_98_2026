// Must run before the Application is created: it adds the layout system to the renderers.
import "../ui/setupLayout";
import { Application } from "pixi.js";
import { Size } from "../interfaces";
import { MAX_FPS, MIN_FPS } from "../constants";
import { events } from "../logic/events";
import { Area } from "../../adapterInterfaces";
import adapter from "../../adapter";

const RENDERERS = ["webgl", "webgpu", "canvas"] as const;

/**
 * `?renderer=canvas` (or webgl / webgpu) in the page URL forces that renderer,
 * e.g. to check the Canvas 2D fallback on a device that has WebGL.
 */
function getRendererPreference(): { preference?: typeof RENDERERS[number] } {
    try {
        const value: string | null = new URLSearchParams(window.location.search).get("renderer");
        const preference = RENDERERS.find((renderer) => renderer === value);
        return preference ? { preference } : {};
    } catch(e) {
        return {};
    }
}

export const RESIZE_EVENT = "resize";
export const UPDATE_EVENT = "update";

class Stage {
    private size: Size = {
        width: 600,
        height: 800
    };

    // In PixiJS 8 the stage exists right away, but the renderer, canvas and ticker only after init().
    private app: Application = new Application();
    private initPromise: Promise<void> | null = null;
    private ready: boolean = false;
    private readyCallbacks: Array<() => void> = [];

    /** Where the size of the screen comes from; the UI editor replaces it to preview other devices. */
    private viewportSource: () => Size = getDocumentViewport;

    constructor() {
        this.disableContextMenu();
    }

    /** Creates the renderer and the canvas. Must be awaited before the game starts. */
    public init(): Promise<void> {
        if(!this.initPromise) {
            this.initPromise = this.app.init({
                // Default: PixiJS picks WebGL, then WebGPU, then Canvas 2D (no WebGL at all).
                ...getRendererPreference(),
                width: this.size.width,
                height: this.size.height,
                antialias: true,
                resolution: Math.min(2, window.devicePixelRatio || 1),
                autoDensity: true,
                backgroundColor: 0x0034B5,
                powerPreference: "high-performance",
                preserveDrawingBuffer: false
            }).then(() => {
                this.ready = true;
                this.initApp();
                this.readyCallbacks.splice(0).forEach((callback) => callback());
            });
        }
        return this.initPromise;
    }

    /** Resolves once the renderer exists, without starting it (init() stays the game's job). */
    public whenReady(): Promise<void> {
        if(this.ready)return Promise.resolve();
        return new Promise((resolve) => this.readyCallbacks.push(resolve));
    }

    /** The canvas, or null before init. */
    public getCanvas(): HTMLCanvasElement | null {
        return this.ready ? this.app.canvas : null;
    }

    /** Replaces the screen size the game adapts to (null: the browser window again). */
    public setViewportSource(source: (() => Size) | null): void {
        this.viewportSource = source || getDocumentViewport;
        this.checkDisplaySize();
    }

    public pause(): void {
        if(!this.ready)return;
        this.app.stop();
    }

    public resume(): void {
        if(!this.ready)return;
        this.app.start();
    }

    public getMainPadding(): number {
        return Math.min(40, this.getWidth() * .02);
    }

    private disableContextMenu(): void {
        document.body.addEventListener("contextmenu", (e: Event) => {
            e.preventDefault();
        });
    }

    private initApp(): void {
        const canvas: HTMLCanvasElement = this.app.canvas;

        canvas.classList.add("myCanvas");

        canvas.oncontextmenu = () => {
            canvas.focus();
            return false;
        };

        let gameDiv = document.getElementById("gameDiv");
        if(gameDiv)gameDiv.appendChild(canvas);

        this.app.ticker.minFPS = MIN_FPS;
        this.app.ticker.maxFPS = MAX_FPS;
        // PixiJS 8 passes the Ticker; deltaTime is the same frame-based delta v7 passed directly.
        this.app.ticker.add((ticker) => events.emit(UPDATE_EVENT, ticker.deltaTime * 1000 / MAX_FPS, ticker.deltaTime));
        window.addEventListener("resize", this.checkDisplaySize.bind(this));
        this.checkDisplaySize();
        // Layout of anything added before the renderer existed.
        this.resize();
    }

    public addChild(...args: Array<any>): void {
        this.app.stage.addChild(...args);
        this.resize();
    }

    public getStage(): any {
        return this.app.stage;
    }

    public getWidth(): number {
        return this.size.width;
    }

    public getHeight(): number {
        return this.size.height;
    }

    public setSize(w: number, h: number): void {
        this.size.width = w;
        this.size.height = h;
        this.resize();
    }

    public checkDisplaySize(): void {
        const viewport: Size = this.viewportSource(),
            h: number = Math.max(viewport.height, 2),
            fullWidth: number = Math.max(viewport.width, 2),
            w: number = Math.min(fullWidth, Math.floor(h * .65));//fullWidth
        if(Math.abs(w - this.getWidth()) < Number.EPSILON && Math.abs(h  - this.getHeight()) < Number.EPSILON)return;
        this.setSize(w, h);
        this.resizeAdaptiveBanners(fullWidth, h, w, h);
    }

    private resizeAdaptiveBanners(fullWidth: number, fullHeight: number, canvasWidth: number, canvasHeight: number): void {
        const deltaWidth: number = fullWidth - canvasWidth,
            minDeltaWidth: number = 150,
            minHeight: number = 200,
            areas: Array<Area> = [];

        if(deltaWidth >= minDeltaWidth && fullHeight >= minHeight) {
            const areaWidth: number = (deltaWidth * .5 - 20) * .9,
                areaHeight: number = fullHeight - 20,
                areaY: number = (fullHeight - areaHeight) * .5,
                areaX: number = (deltaWidth * .5 - areaWidth) * .5;

            areas.push({
                x: canvasWidth + deltaWidth * .5 + areaX,
                y: areaY,
                width: areaWidth,
                height: areaHeight
            });
        }

        adapter.advertising.setAdaptiveBannersAreas(areas);
    }

    public resize() : void {
        const w: number = this.getWidth(),
            h: number = this.getHeight();

        this.setCanvasSize(w, h);
        // Layers that lay themselves out (the combinator) get the screen size.
        this.app.stage.children.slice().reverse().forEach((child: any) => child?.resizeTo?.(w, h));
        events.emit(RESIZE_EVENT, w, h);
    }

    private setCanvasSize(w: number, h: number): void {
        if(!this.ready)return;
        const canvas: HTMLCanvasElement = this.app.canvas;
        // The drawing buffer (w * resolution) is set by renderer.resize(). v7 code also wrote
        // canvas.width/height here; v7 overwrote that right away, but PixiJS 8 skips the resize
        // when the size has not changed and the stale buffer zoomed the whole picture.
        canvas.style.width = w + "px";
        canvas.style.height = h + "px";
        this.app.renderer.resize(w, h);
    }
};

function getDocumentViewport(): Size {
    return {
        width: document.documentElement.clientWidth,
        height: document.documentElement.clientHeight
    };
}

export const stage = new Stage();

