import { Container } from "pixi.js-legacy";
import { animObj, Ease, Tween } from "../../animation";
import { SECOND } from "../../constants";
import { PART_TYPE_IMAGE, particles } from "../../modules/particles";
import { NONE_FIT_TYPE } from "../adaptive/UiSprite";
import { SpriteButton } from "./SpriteButton";

export class HeartButton extends SpriteButton {
    private liked: boolean = false;
    private likeCallback: any;

    private bounceContainer: Container = new Container();

    constructor() {
        super();
        this.sprite.setFitType(NONE_FIT_TYPE);
        this.bounceContainer.addChild(this.sprite);
        this.wrap.addChild(this.bounceContainer);
        this.update();
        this.hide();
        this.resize();
        super.setCallback(this.like.bind(this));

        this.soundData = {
            key: "click_like",
            volume: 1
        };
    }

    public setCallback(cb: any): void {
        this.likeCallback = cb;
    }

    public unlike(): void {
        this.liked = false;
        this.unlock();
        this.update();
    }

    private update(): void {
        this.sprite.setTexture("ui", this.liked ? "heart_on" : "heart_off");
        this.resizeSprite();
    }

    private like(): void {
        console.log("like");
        if(this.liked)return;
        this.liked = true;
        this.update();
        this.likeCallback?.();
        this.animLike();
        this.lock();
    }

    private animLike(): void {
        particles.anim({
            self: this.sprite,
            x: 0,
            y: 0,
            type: PART_TYPE_IMAGE,
            texture: "ui",
            frame: "heart_on",
            count: 30,
            color: 0xD61200,
            size: {min: 30, max: 50},
            time: {min: 1500, max: 2500},
            speed: {min: 100, max: 150},
            gravity: -300,
            radius: {min: 0, max: 80},
            slowdown: .4,
            alpha: 1,
            end: {
                alpha: 0
            }
        });

        particles.anim({
            self: this.sprite,
            x: 0,
            y: 0,
            count: 20,
            color: 0xffffff,
            size: 30,
            time: {min: 700, max: 1200},
            speed: {min: 400, max: 500},
            gravity: 200,
            radius: 40,
            slowdown: 1,
            alpha: 1,
            end: {
                size: 0,
                alpha: 1
            }
        });

        this.bounceAnim();
    }

    private bounceAnim(): void {
        Tween.get(this.bounceContainer.scale, animObj)
            .to({x: .8, y: 1.2}, 200, Ease.quadOut)
            .to({x: 1, y: 1}, 1500, Ease.elasticOut)
            .call(() => {
                this.bounceContainer.scale.set(1);
            });
    }

    public show(): void {
        this.unlike();
        this.visible = true;

        const time: number = SECOND * .6;

        this.alpha = 0;
        Tween.get(this, animObj)
            .to({alpha: 1}, time, Ease.quadOut)
            .call(() => {
                this.alpha = 1;
            });

        this.scale.set(1.5);
        Tween.get(this.scale, animObj)
            .to({x: 1, y: 1}, time, Ease.backOut)
            .call(() => {
                this.scale.set(1);
            });
    }

    public hide(): void {
        this.visible = false;
    }

    protected resizeSprite(): void {
        if(!this.sprite)return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            width: number = 150,
            height: number = 150;
        this.sprite.scale.set(Math.min(fullWidth / width, fullHeight / height));
        this.wrap.position.set(this.getWidth() * (.5 - this.anchor.x), this.getHeight() * (.5 - this.anchor.y));
    }
};