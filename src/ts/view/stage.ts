import { Application } from "pixi.js-legacy";
import { Size } from "../interfaces";
import { MAX_FPS, MIN_FPS } from "../constants";
import { events } from "../logic/events";
import { Area } from "../../adapterInterfaces";
import adapter from "../../adapter";

export const RESIZE_EVENT = "resize";
export const UPDATE_EVENT = "update";

class Stage {
    private size: Size = {
        w: 600,
        h: 800
    };

    private app: Application = new Application({
        width: this.size.w,
        height: this.size.h,
        antialias: true,
        resolution: Math.min(2, window.devicePixelRatio || 1),
        autoDensity: true,
        //backgroundAlpha: 1,
        backgroundColor: 0x0034B5,
        powerPreference: "high-performance",
        preserveDrawingBuffer: false
    });

    constructor() {
        this.initApp();
        this.disableContextMenu();
    }

    public pause(): void {
        this.app.stop();
    }

    public resume(): void {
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
        this.app.view["classList"].add("myCanvas");

        this.app.view["oncontextmenu"] = () => {
            this.app.view["focus"]();
            return false;
        };

        let gameDiv = document.getElementById("gameDiv");
        if(gameDiv)gameDiv.appendChild(this.app.view as any);

        this.app.ticker.minFPS = MIN_FPS;
        this.app.ticker.maxFPS = MAX_FPS;
        this.app.ticker.add((f) => events.emit(UPDATE_EVENT, f * 1000 / MAX_FPS, f));
        window.addEventListener("resize", this.checkDisplaySize.bind(this));
        this.checkDisplaySize();
    }

    public addChild(...args: Array<any>): void {
        this.app.stage.addChild(...args);
        this.resize();
    }

    public getStage(): any {
        return this.app.stage;
    }

    public getWidth(): number {
        return this.size.w;
    }

    public getHeight(): number {
        return this.size.h;
    }

    public setSize(w: number, h: number): void {
        this.size.w = w;
        this.size.h = h;
        this.resize();
    }

    public checkDisplaySize(): void {
        const h: number = Math.max(document.documentElement.clientHeight, 2),
            fullWidth: number = Math.max(document.documentElement.clientWidth, 2),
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
        this.app.stage.children.slice().reverse().forEach((el: any) => el?.setSize(w, h));
        events.emit(RESIZE_EVENT, w, h);
    }

    private setCanvasSize(w: number, h: number): void {
        const canvas: any = this.app.view,
            size: number = 1080,
            gw: number = Math.floor(size * (w / h)),
            gh: number = size;
        canvas.width = gw;
        canvas.height = gh;
        canvas.style.width = w + "px";
        canvas.style.height = h + "px";
        this.app.renderer.resize(w, h);
    }
};

export const stage = new Stage();

