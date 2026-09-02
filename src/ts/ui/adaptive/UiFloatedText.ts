import { Text, TextMetrics } from "pixi.js-legacy";
import UiContainer from "./UiContainer";

export default class UiFloatedText extends UiContainer {
    private text: Text = new Text("", {fontFamily: "main", fill: 0xffffff, fontSize: 24});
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

    public setStyle(style: any): void {
        Object.keys(style).forEach((key: string) => {
            this.text.style[key] = style[key];
        });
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

            if(i > 0 &&TextMetrics.measureText(text.text, text.style).width * currentScale > fullWidth) {
                text.text = prev + "\n" + word;
            }

            const metrics: TextMetrics = TextMetrics.measureText(text.text, text.style),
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