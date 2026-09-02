import { Graphics } from "pixi.js-legacy";
import { SECOND } from "../constants";
import UiContainer from "./adaptives/UiContainer";

export default class LoaderAnim extends UiContainer {
    private gr: Graphics = new Graphics();
    private steps: number = 30;
    private time: number = 0;
    private status: boolean = false;

    constructor() {
        super();
        this.addChild(this.gr);
        this.setSize(100);
        events.addListener("update", this.update.bind(this));
    }

    public start(): void {
        this.stop();
        this.play();
    }

    public play(): void {
        this.status = true;
    }

    public pause(): void {
        this.status = false;
    }

    public stop(): void {
        this.pause();
        this.time = 0;
        this.updateRotation();
    }

    public update(f: number = 1, dt: number = 17): void {
        if(!this.status)return;
        this.time+=dt;
        this.updateRotation();
    }

    public updateRotation(): void {
        const t: number = SECOND,
            dL: number = Math.PI * 2 / this.steps,
            dt: number = t / this.steps;
        this.rotation = Math.floor(this.time / dt) * dL;
    }

    public resize(): void {
        this.redraw();
    }

    public redraw(): void {
        if(!this.gr)return;

        const w: number = this.getWidth(),
            h: number = this.getHeight(),
            R: number = Math.min(w, h) * 0.5,
            c: number = this.steps,
            r: number = 2.7 * R / c,
            dL: number = Math.PI * 2 / c,
            gr: Graphics = this.gr;

        gr.clear();

        for(let i: number = 0, l: number = c; i < l; i+=1) {
            const L: number = dL * i;
            gr.beginFill(0xffffff, (i + 1) / l);
            gr.drawCircle(Math.cos(L) * R, Math.sin(L) * R, r);
        }
    }
};