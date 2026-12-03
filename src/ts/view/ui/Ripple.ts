import { Graphics } from "pixi.js";
import UiContainer from "../adaptive/UiContainer";
import { Empty, PromiseCallback } from "../../interfaces";
import { easeOutQuad, tween, tweens } from "../../ui/tween";
import { SECOND } from "../../constants";
import { pixiBuilder } from "../pixiBuilder";

export interface RippleData {
    color?: number;
    radius?: number;
    startRadius?: number;
    time?: number;
    maxWidthFactor?: number;
}

class Ripple extends UiContainer {
    private graphics: Graphics = new Graphics();
    private promiseCallback: PromiseCallback | Empty;

    private color: number = 0xffffff;
    private time: number = .5 * SECOND;
    private startRadius: number = 0;
    private maxWidthFactor: number = .4;

    private animationObject: { v: number } = {
        v: 0
    };

    constructor() {
        super();
        this.init();
        this.setSize(70);
    }

    private init(): void {
        this.addChild(this.graphics);
    }

    public setColor(color: number): void {
        this.color = color;
    }

    public start({color, radius, time, startRadius, maxWidthFactor}: RippleData): Promise<void> {
        this.stop();

        if(color)this.setColor(color);
        if(radius)this.setSize(radius * 2);
        if(time)this.time = time;
        if(startRadius)this.startRadius = startRadius;
        if(maxWidthFactor)this.maxWidthFactor = maxWidthFactor;

        const promise: Promise<void> = this.newPromise();
        this.anim();
        return promise;
    }

    public stop(): void {
        this.clear();
        this.promiseCallback?.resolve();
    }

    public clear(): void {
        this.setColor(0xffffff);
        tweens.stop(this.animationObject);
        this.animationObject.v = 0;
        this.startRadius = 0;
        this.maxWidthFactor = .4;
        this.graphics.clear();
        this.time = .5 * SECOND;
        this.setSize(100);
    }

    private newPromise(): Promise<void> {
        return new Promise((resolve, reject) => {
            this.promiseCallback = { resolve, reject };
        });
    }

    private anim(): void {
        const time: number = this.time;
        this.animationObject.v = 0;
        tween(this.animationObject, { v: 1 }, { duration: time, ease: easeOutQuad, onUpdate: () => this.redraw() })
            .then((finished: boolean) => {
                if(finished)this.stop();
            });
    }

    private redraw(): void {
        if(!this.graphics)return;
        const gr: Graphics = this.graphics,
            r: number = this.getRadius();
        gr.clear();
        gr.circle(0, 0, r)
            .fill({ color: 0, alpha: 0 })
            .stroke({ width: this.getLineWidth(), color: this.color, alpha: 1 });
    }

    private getRadius(): number {
        const maxRadius: number = Math.min(this.getWidth(), this.getHeight()) * .5,
            factor: number = Math.max(this.getFactor(), 0.001);
        return this.startRadius + (maxRadius - this.startRadius) * factor;
    }

    private getLineWidth(): number {
        return this.getRadius() * this.maxWidthFactor * (1 - this.getFactor());
    }

    private getFactor(): number {
        return this.animationObject.v;
    }
};

const RIPPLE_BUILDER_CLASS_NAME: string = "Ripple";
pixiBuilder.initClass(RIPPLE_BUILDER_CLASS_NAME, { cl: Ripple });

export {
    RIPPLE_BUILDER_CLASS_NAME,
    Ripple
};