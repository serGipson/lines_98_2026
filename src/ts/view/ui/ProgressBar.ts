import { Graphics, Text } from "pixi.js-legacy";
import { getBetween } from "../../helpingFunctiouns";
import UiContainer from "./adaptive/UiContainer";

export default class ProgressBar extends UiContainer {
    protected value: number = 0;
    private back: Graphics = new Graphics();
    private gr: Graphics = new Graphics();
    private maskGr: Graphics = new Graphics();
    readonly text: Text = new Text("0%", {fontFamily: "main", fill: 0});
    private colors: Array<number> = [0xffffff, 0x426597, 0x3DE58B, 0x426597];

    constructor() {
        super();
        this.addChild(this.back, this.gr, this.maskGr, this.text);
        this.text.anchor.set(0.5);
        this.gr.mask = this.maskGr;
    }

    public init(): void {
        this.text.style.fontFamily = "main";
    }

    public resize(): void {
        this.redraw();
    }

    public redraw(): void {
        this.redrawBack();
        this.redrawGr();
        this.redrawMask();
        this.updateValue();

        this.text.style.fill = this.colors[3];
        this.text.style.fontSize = this.getHeight() * 0.8;
    }

    public setColors(colors: Array<number>): void {
        this.colors = (colors || []).slice(0);
        this.redraw();
    }

    private redrawBack(): void {
        if(!this.back)return;

        const gr: Graphics = this.back,
            w: number = this.getWidth(),
            h: number = this.getHeight(),
            r: number = h * 0.5;

        gr.clear();
        gr.beginFill(this.colors[0], 1);
        gr.lineStyle(2, this.colors[1], 1);
        gr.drawRoundedRect(-w*0.5, -h*0.5, w, h, r);
    }

    private redrawGr(): void {
        if(!this.gr)return;

        const gr: Graphics = this.gr,
            w: number = this.getWidth() - 2,
            h: number = this.getHeight() - 2,
            r: number = h * 0.5;

        gr.clear();
        gr.beginFill(this.colors[2], 1);
        gr.drawRoundedRect(-w*0.5, -h*0.5, w, h, r);
    }

    private redrawMask(): void {
        if(!this.maskGr)return;

        const gr: Graphics = this.maskGr,
            w: number = this.getWidth() - 2,
            h: number = this.getHeight() - 2,
            r: number = h * 0.5;

        gr.clear();
        gr.beginFill(0, 1);
        gr.drawRoundedRect(-w*0.5, -h*0.5, w, h, r);
    }

    protected updateValue(): void {
        if(!this.gr)return;
        const w: number = this.getWidth() - 2;

        this.gr.position.set((this.getProgress() - 1) * w, 0);

        this.text.text = this.matchText();
    }

    protected getProgress(): number {
        return this.getValue();
    }

    protected matchText(): string {
        return Math.round(this.getProgress() * 100) + "%";
    }

    public setValue(v: number = 0): void {
        this.value = getBetween(Number(v) || 0, 0, 1);
        this.updateValue();
    }

    public getValue(): number {
        return this.value;
    }
};