import { Graphics } from "pixi.js";
import UiContainer from "./UiContainer";

export default class UiGraphics extends UiContainer {
    protected graphics: Graphics = new Graphics();
    protected color: number = 0x000000;

    constructor(color: number = 0x000000, alpha: number = 1) {
        super();
        this.setAnchor(0);
        this.addChild(this.graphics);
        this.color = color;
        this.graphics.alpha = alpha;
        this.redraw();
    }

    public resize(): void {
        this.redraw();
    }

    public setColor(color: number): void {
        this.color = color;
        this.redraw();
    }

    /** Opacity of the fill only (children keep theirs). */
    public setAlpha(alpha: number): void {
        this.graphics.alpha = alpha;
    }

    public redraw(): void {
        if(!this.graphics)return;

        const w: number = this.getWidth(),
            h: number = this.getHeight(),
            gr: Graphics = this.graphics;

        gr.clear();
        gr.rect(- this.anchor.x * w, - this.anchor.y * h, w, h).fill({ color: this.color, alpha: 1 });
    }
};