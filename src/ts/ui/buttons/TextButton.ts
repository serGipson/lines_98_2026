import { animObj, Ease, Tween } from "../../animation";
import UiText from "../adaptive/UiText";
import EmptyButton from "./EmptyButton";

export class TextButton extends EmptyButton {
    protected text: UiText = new UiText();

    constructor() {
        super();
        this.text.alpha = .7;
        this.text.setAnchor(.5);
        this.addChild(this.text);
        this.resize();
    }

    public setText(text: string): void {
        this.text.setText(text);
    }

    public resize(): void {
        super.resize();
        this.text?.setSize(this.getWidth(), this.getHeight());
    }

    public over(): void {
        this.alphaAnim(.9);
    }

    public out(): void {
        this.alphaAnim(.7);
    }

    public active(): void {
        this.alphaAnim(1, 0);
        setTimeout(() => {
            this.out();
        }, 200);
    }

    private alphaAnim(alpha: number = 1, time: number = 200): void {
        Tween.get(this.text, animObj)
            .to({alpha}, time, Ease.quadOut)
    }
};