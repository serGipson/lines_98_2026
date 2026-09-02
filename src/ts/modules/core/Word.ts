import { animObj, Ease, packAnimToPromise, stopAnimations, Tween } from "../../animation";
import { PI, SECOND } from "../../constants";
import { getRnd, matchAngle, setPromisesTimer } from "../../helpingFunctiouns";
import UiContainer from "../../ui/adaptive/UiContainer";
import UiFloatedText from "../../ui/adaptive/UiFloatedText";

export class Word extends UiContainer {
    private word: string = "";
    private text: UiFloatedText = new UiFloatedText();

    constructor() {
        super();
        this.text.setStyle({stroke: 0x000000, strokeThickness: 3, align: "center"});
        this.addChild(this.text);
    }

    public animBorn(): Promise<any> {
        this.animFloat();
        this.scale.set(0);
        const anim: any = Tween.get(this.scale, animObj);
        anim.to({x: 1, y: 1}, SECOND * .7, Ease.backOut);
        return packAnimToPromise(anim);
    }

    public set(str: string): void {
        this.word = str;
        this.text.setText(str.toUpperCase());
    }

    public get(): string {
        return this.word;
    }

    public resize(): void {
        this.text.setSize(this.getWidth(), this.getHeight());
    }

    private animFloat(): void {
        this.stopAnimFloat();
        const R: number = Math.min(this.getWidth(), this.getHeight()) * .08,
            L0: number = matchAngle({x: 0, y: 0}, this.text.position),
            L: number = L0 + PI + getRnd(-0.5, 0.5) * PI,
            time: number = getRnd(3, 4) * SECOND;
        Tween.get(this.text.position, animObj)
            .to({x: R * Math.cos(L), y: R * Math.sin(L)}, time, Ease.quadInOut)
            .call(() => {
                setPromisesTimer(10)
                    .then(() => this.animFloat());
            });
    }

    private stopAnimFloat(): void {
        stopAnimations(this.text.position);
    }

    public clean(): void {
        this.stopAnimFloat();
        this.text.position.set(0);
    }
};