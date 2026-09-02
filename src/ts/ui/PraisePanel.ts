import { animObj, Ease, packAnimToPromise, stopAnimations, Tween } from "../animation";
import { SECOND } from "../constants";
import { mixArray, setPromisesTimer } from "../helpingFunctiouns";
import { localization } from "../modules/localization";
import UiContainer from "./adaptive/UiContainer";
import UiText from "./adaptive/UiText";

export class PraisePanel extends UiContainer {
    private lastRndPhrase: string = "";
    private text: UiText = new UiText();
    private lastPraise: number = 0;
    private praiseInterval: number = SECOND * 4;

    constructor() {
        super();
        this.initText();
        this.addChild(this.text);
    }

    private initText(): void {
        this.text.setAnchor(.5);
        this.text.hide();
        this.text.setStyle({
            stroke: 0
        });
    }

    public praise(force: boolean = false): Promise<void> {
        if(!force && !this.isPraiseAvailable()) return Promise.resolve();
        this.lastPraise = Date.now();
        this.stopAnimation();
        this.updatePhrase();
        return this.anim();
    }

    private isPraiseAvailable(): boolean {
        return Date.now() - this.lastPraise > this.praiseInterval;
    }

    private stopAnimation(): void {
        stopAnimations(this.text.scale);
    }

    private updatePhrase(): void {
        this.text?.setText(this.getRndPhrase());
    }

    private getRndPhrase(): string {
        const phrases: string[] = localization.get("paises").split("|"),
            result: string = mixArray(phrases.filter(phrase => phrase !== this.lastRndPhrase))[0];
        this.lastRndPhrase = result;
        return result;
    }

    private async anim(): Promise<void> {
        await this.animShow();
        await setPromisesTimer(SECOND);
        await this.animHide();
    }

    private animShow(): Promise<void> {
        this.text.show();
        this.text.scale.set(0);
        const anim = Tween.get(this.text.scale, animObj);
        anim.to({ x: 1, y: 1 }, SECOND * .5, Ease.backOut);
        return packAnimToPromise(anim);
    }

    private animHide(): Promise<void> {
        const anim = Tween.get(this.text.scale, animObj);
        anim.to({ x: 0, y: 0 }, SECOND * .3, Ease.backIn);
        anim.call(() => this.text.hide());
        return packAnimToPromise(anim);
    }

    public resize(): void {
        const width: number = this.getWidth(),
            height: number = this.getHeight();
        this.text?.setSize(width, height);
        this.text.setStyle({
            strokeThickness: height * .12
        });
    }
};