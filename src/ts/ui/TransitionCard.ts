import { animObj, Ease } from "../animation";

import { Tween } from "../animation";
import { Point } from "../interfaces";
import { Card } from "../modules/core/Card";
import { CardParameters } from "../modules/progress/ProgressField";
import { sound } from "../modules/sound";
import UiContainer from "./adaptive/UiContainer";

export interface Transform {
    scale: number,
    position: Point
};

export class TransitionCard extends UiContainer {
    private card: Card = new Card();

    constructor() {
        super();
        this.card.flip();
        this.addChild(this.card);
        this.hide();
    }

    public set(params: CardParameters): void {
        this.card.setBackTexture(params.backTexture);
        this.card.setText(params.text);
        this.scale.set(params.scale);
        this.position.set(params.position.x, params.position.y);

        console.log("set", params);
    }
    
    public show(): void {
        this.card.show();
        this.visible = true;
    }

    public hide(): void {
        this.visible = false;
    }

    public async animTransform(from: Transform, to: Transform): Promise<any> {
        this.scale.set(from.scale);
        this.position.set(from.position.x, from.position.y);

        return new Promise((resolve: any) => {
            Tween.get(this.position, animObj)
                .to(to.position, 400, Ease.quadOut)
                .call(() => {
                    resolve();
                });
            Tween.get(this.scale, animObj)
                .to({x: to.scale, y: to.scale}, 400, Ease.quadOut);
        });
    }

    public async animShow(): Promise<any> {
        sound.play({
            key: "flip",
            volume: .5
        });
        await this.card.animSpinShow();
    }

    public async animHide(): Promise<any> {
        sound.play({
            key: "flip",
            volume: .5
        });
        await this.card.animSpinHide();
    }
};