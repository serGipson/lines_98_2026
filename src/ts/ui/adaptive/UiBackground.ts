import { animObj, Tween } from "../../animation";
import UiGraphics from "./UiGraphics";

export class UiBackground extends UiGraphics {
    public setInteractive(v: boolean = true): void {
        this.eventMode = v ? "dynamic" : "none";
    }

    public show(t: number = 500): Promise<any> {
        this.alpha = 0;

        return new Promise((resolve: any) => {
            Tween.get(this, animObj)
                .to({alpha: 0.9}, t)
                .call(resolve);
        });
    }

    public hide(t: number = 500): Promise<any> {
        return new Promise((resolve: any) => {
            Tween.get(this, animObj)
                .to({alpha: 0}, t)
                .call(resolve);
        });
    }
};