import { CanvasTextMetrics, Text } from "pixi.js";
import UiContainer from "./UiContainer";
import { applyTextStyle, createLegacyStroke, LegacyStroke } from "./textStyle";

export default class UiFloatedText extends UiContainer {
    private text: Text = new Text({ text: "", style: {fontFamily: "main", fill: 0xffffff, fontSize: 24} });
    private stroke: LegacyStroke = createLegacyStroke();
    private value: string = "";

    constructor() {
        super();
        this.addChild(this.text);
    }

    public resize(): void {
        if(!this.text)return;

        this.text.anchor.set(this.anchor.x, this.anchor.y);
        this.text.scale.set(1);

        this.writeText();
    }

    public setText(text: string): void {
        this.value = text;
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

    private writeText(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            words: Array<string> = this.value.split(" "),
            text: Text = this.text;

        text.text = "";

        const currentScale: number = text.scale.x;

        for(let i: number = 0; i < words.length; i++) {
            const word: string = words[i],
                prev: string = text.text.trim();
                
            text.text = prev + " " + word.trim();

            if(i > 0 &&CanvasTextMetrics.measureText(text.text, text.style).width * currentScale > fullWidth) {
                text.text = prev + "\n" + word;
            }

            const metrics: CanvasTextMetrics = CanvasTextMetrics.measureText(text.text, text.style),
                width: number = metrics.width * currentScale,
                height: number = metrics.height * currentScale;

            const s: number = Math.min(fullWidth / width, fullHeight / height, 1);

            if(s < 1) {
                text.scale.set(currentScale * s);
                this.writeText();
                return;
            }
        }
    }
};