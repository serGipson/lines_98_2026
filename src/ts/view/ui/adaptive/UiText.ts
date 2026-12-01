import { Text, TextMetrics } from "pixi.js-legacy";
import UiContainer from "./UiContainer";

const MAX_FONT_SIZE: number = 64;

export default class UiText extends UiContainer {
    private maxFontSize: number = MAX_FONT_SIZE;
    public text: Text = new Text("", {fontFamily: "main", fill: 0xffffff});

    constructor() {
        super();
        this.addChild(this.text);
    }

    public resize(): void {
        const w: number = this.getWidth(),
            h: number = this.getHeight(),
            text: Text = this.text;

        if(!text)return;

        const str: string = text.text,
            lines: number = str.split("\n").length,
            maxLettersPerLine: number = str.split("\n").reduce((max: number, line: string) => Math.max(max, line.length), 0),
            maxFontSize: number = Math.min(h / lines, this.maxFontSize, w * 2 / maxLettersPerLine);

        text.anchor.set(this.anchor.x, this.anchor.y);
        text.style.fontSize = maxFontSize;
        const metrics: TextMetrics = TextMetrics.measureText(text.text, text.style);
        text.scale.set(Math.min(w / metrics.width, h / metrics.height, 1));
    }

    public setText(text: string): void {
        this.text.text = text || "";
        this.resize();
    }

    public getText(): string {
        return this.text.text;
    }

    public setStyle(style: any): void {
        Object.keys(style).forEach((key: string) => {
            this.text.style[key] = style[key];
        });
        this.resize();
    }

    public setMaxFontSize(maxFontSize: number): void {
        this.maxFontSize = maxFontSize;
        this.resize();
    }
};