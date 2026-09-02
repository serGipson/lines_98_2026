import EmptyButton from "../../buttons/EmptyButton";
import UiSprite from "../../adaptives/UiSprite";
import { animObj, Ease, Tween } from "../../../animation";

export class CrossButton extends EmptyButton {
    private sprite: UiSprite = new UiSprite();

    constructor() {
        super();
        this.sprite.setTexture("ui", "cross");
        this.sprite.anchor.set(.5);
        this.addChild(this.sprite);
    }

    public resize(): void {
        this.sprite?.setSize(this.getWidth(), this.getHeight());
    }

    private animScale(v: number = 1): void {
        Tween.get(this.sprite.scale, animObj)
            .to({x: v, y: v}, 100, Ease.quadOut);
    }

    public over(): void {
        this.animScale(1.07);
    }

    public out(): void {
        this.animScale(1);
    }

    public active(): void {
        this.animScale(.9);
    }
}