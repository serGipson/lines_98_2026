import EmptyButton from "./EmptyButton";
import { Empty, ImageData } from "../../../interfaces";
import UiSprite from "../adaptive/UiSprite";
import { animObj, Ease, Tween } from "../../../animation";
import { Container } from "pixi.js-legacy";

export class SpriteButton extends EmptyButton {
    protected wrap: Container = new Container();
    protected sprite: UiSprite = new UiSprite();
    protected spriteData: ImageData | Empty = null;

    private breatheWrap: Container = new Container();

    constructor() {
        super();
        this.wrap.addChild(this.sprite);
        this.breatheWrap.addChild(this.wrap);
        this.addChild(this.breatheWrap);
        this.sprite.setAnchor(.5);
        this.setAnchor(.5);
    }

    public setSprite(data: ImageData): void {
        this.spriteData = data;
        this.sprite.setTexture(this.spriteData.texture, this.spriteData.frame);
    }

    public resize(): void {
        super.resize();
        this.resizeSprite();
    }

    protected resizeSprite(): void {
        if(!this.sprite)return;
        this.sprite.setSize(this.getWidth(), this.getHeight());
        this.wrap.position.set(this.getWidth() * (.5 - this.anchor.x), this.getHeight() * (.5 - this.anchor.y));
    }

    private animationScale(s: number = 1, t: number = 200): Promise<any> {
        return new Promise((resolve: any) => {
            Tween.get(this.wrap.scale, animObj)
                .to({x: s, y: s}, t, Ease.quadOut)
                .call(resolve);
        });
    }

    public over(): void {
        this.animationScale(1.07);
    }

    public out(): void {
        this.animationScale(1);
    }

    public active(): void {
        this.animationScale(.9, 50);
    }

    public breathe(): void {
        const time: number = 500;
        this.breatheWrap.scale.set(1);
        Tween.get(this.breatheWrap.scale, animObj)
            .to({x: 1.07, y: 1.07}, time, Ease.quadOut)
            .to({x: 1, y: 1}, time, Ease.quadIn)
            .loop = -1;
    }

    public unbreathe(): void {
        Tween.removeTweens(this.breatheWrap.scale);
    }
};