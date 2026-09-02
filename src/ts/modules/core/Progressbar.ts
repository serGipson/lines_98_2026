import { Graphics } from "pixi.js-legacy";
import UiContainer from "../../ui/adaptive/UiContainer";
import UiText from "../../ui/adaptive/UiText";
import { animObj, Ease, stopAnimations, Tween } from "../../animation";
import { SECOND } from "../../constants";
import { getBetween } from "../../helpingFunctiouns";

export class ProgressBar extends UiContainer {
    private back: Graphics = new Graphics();
    private line: Graphics = new Graphics();
    private maskGr: Graphics = new Graphics();
    private text: UiText = new UiText();

    private target: number = 0;
    private value: number = 0;

    constructor() {
        super();
        this.text.setAnchor(.5);
        this.addChild(this.back, this.line, this.maskGr, this.text);
        this.line.mask = this.maskGr;
    }

    public setTarget(target: number): void {
        this.target = target;
        this.updateValue(false);
    }

    public setValue(value: number): void {
        value = getBetween(value, 0, this.target);
        if(value === this.value)return;
        this.value = value;
        this.updateValue(true);
    }

    public getValue(): number {
        return this.value;
    }

    public addValue(value: number): void {
        this.setValue(this.getValue() + value);
    }

    private updateValue(anim: boolean = false): void {
        if(!this.line)return;
        this.text.setText(this.value + "/" + this.target);

        const dx: number = this.getWidth() - this.getPadding() * 2,
            factor: number = this.value / this.target,
            x: number = (factor - 1) * dx;

        if(!anim) {
            stopAnimations(this.maskGr.position);
            this.maskGr.position.set(x, 0);
            return;
        }

        Tween.get(this.maskGr.position, animObj)
            .to({ x }, SECOND * .5, Ease.quadOut);

        Tween.get(this.text.scale, animObj)
            .to({ x: .9, y: 1.1 }, SECOND * .1, Ease.quadOut)
            .to({ x: 1, y: 1 }, SECOND * .7, Ease.elasticOut);
    }

    public resize(): void {
        this.redraw();
        this.layout();
    }

    private getPadding(): number {
        return this.getHeight() * .1;
    }

    private redraw(): void {
        if(!this.back)return;

        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            padding: number = this.getPadding(),
            lineWidth: number = fullWidth - padding * 2,
            lineHeight: number = fullHeight - padding * 2,
            R: number = fullHeight * .5;

        this.back.clear();
        this.back.beginFill(0x222222, 1);
        this.back.drawRoundedRect(-fullWidth * .5, -fullHeight * .5, fullWidth, fullHeight, R);

        this.maskGr.clear();
        this.maskGr.beginFill(0, 1);
        this.maskGr.drawRoundedRect(-lineWidth * .5, -lineHeight * .5, lineWidth, lineHeight, R);

        this.line.clear();
        this.line.beginFill(0xE76313, 1);
        this.line.drawRoundedRect(-lineWidth * .5, -lineHeight * .5, lineWidth, lineHeight, R);
    }

    private layout(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight();

        this.text.setSize(fullWidth * .9, fullHeight * .8);

        this.updateValue();
    }
};