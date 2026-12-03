import { CanvasTextMetrics, Text } from "pixi.js";
import UiContainer from "./UiContainer";
import { applyTextStyle, createLegacyStroke, LegacyStroke } from "./textStyle";

const MAX_FONT_SIZE: number = 64;

export default class UiText extends UiContainer {
    private maxFontSize: number = MAX_FONT_SIZE;
    public text: Text = new Text({ text: "", style: {fontFamily: "main", fill: 0xffffff} });
    private stroke: LegacyStroke = createLegacyStroke();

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
        const metrics: CanvasTextMetrics = CanvasTextMetrics.measureText(text.text, text.style);
        text.scale.set(Math.min(w / metrics.width, h / metrics.height, 1));
    }

    public setText(text: string): void {
        this.text.text = text || "";
        this.resize();
    }

    public getText(): string {
        return this.text.text;
    }

    /** Style in the v7 format (stroke + strokeThickness, fill arrays for gradients); see textStyle.ts. */
    public setStyle(style: any): void {
        applyTextStyle(this.text, style, this.stroke);
        this.resize();
    }

    public setMaxFontSize(maxFontSize: number): void {
        this.maxFontSize = maxFontSize;
        this.resize();
    }
};