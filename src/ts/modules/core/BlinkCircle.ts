import { animObj, Ease, packAnimToPromise, Tween } from "../../animation";
import { SECOND } from "../../constants";
import UiGraphics from "../../ui/adaptive/UiGraphics";

export class BlinkCircle extends UiGraphics {
    constructor() {
        super();
        this.hide();
    }

    public animBlink(color: number = 0xff0000): Promise<void> {
        this.setColor(color);
        this.show();

        this.graphics.alpha = 0;
        const anim: any = Tween.get(this.graphics, animObj);
        anim.to({ alpha: 1 }, SECOND * .1, Ease.quartOut);
        anim.to({ alpha: 0 }, SECOND * .3, Ease.quartIn);
        anim.to({ alpha: 1 }, SECOND * .1, Ease.quartOut);
        anim.to({ alpha: 0 }, SECOND * .3, Ease.quartIn);
        anim.call(() => this.hide());
        return packAnimToPromise(anim);
    }

    public getRadius(): number {
        return Math.min(this.getWidth(), this.getHeight()) * .5;
    }

    public redraw(): void {
        if(!this.graphics)return;
        this.graphics.clear();
        const radius: number = this.getRadius();
        this.graphics.beginFill(this.color, 1);
        this.graphics.drawCircle(0, 0, radius);
    }
};