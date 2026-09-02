import { Sprite } from "pixi.js-legacy";
import Light from "./Light";
import { animObj, animShowScale, Ease, Tween } from "../animation";
import { SECOND } from "../constants";
import { fitPixiSprite, setPromisesTimer } from "../helpingFunctiouns";
import UiContainer from "./adaptive/UiContainer";
import { loader } from "../modules/loader";
import { WorldTransform, pixiBuilder } from "../modules/pixiBuilder";
import { sound } from "../modules/sound";
import { particles } from "../modules/particles";
import UiSprite from "./adaptive/UiSprite";

export class Coin extends UiContainer {
    private sprite: UiSprite = new UiSprite();
    private light: Light = new Light();

    constructor() {
        super();
        this.init();

        this.light.show();
        this.rotationAmin();
        this.anchorAnim();
    }

    private init(): void {
        this.sprite.setTexture("ui", "coin");
        this.sprite.anchor.set(.5);
        this.addChild(this.light, this.sprite);
    }

    public getTransform(): WorldTransform {
        return pixiBuilder.getWorldTransform(this.sprite);
    }

    public resize(): void {
        if(!this.sprite)return;

        const w: number = this.getWidth(),
            h: number = this.getHeight(),
            s: number = Math.min(w, h);

        this.sprite.setSize(s);
        this.light.setSize(s * 1.4);
    }

    private anchorAnim(): void {
        const t: number = SECOND * 3,
            y0: number = .5,
            y1: number = .53;

        Tween.get(this.sprite.anchor, {loop: true})
            .to({y: y1}, t, Ease.quadInOut)
            .to({y: y0}, t, Ease.quadInOut)
            .loop = -1;
    }

    private rotationAmin(): void {
        const t: number = SECOND * 2,
            angle: number = Math.PI * .015;

        this.sprite.rotation = -angle;

        Tween.get(this.sprite, {loop: true})
            .to({rotation: angle}, t, Ease.quadInOut)
            .to({rotation: -angle}, t, Ease.quadInOut)
            .loop = -1;
    }

    public animationShow({time = SECOND * .4, wait = 0}: {time?: number, wait?: number}): Promise<any> {
        this.scale.set(0);
        return setPromisesTimer(wait)
            .then(() => {
                sound.play({
                    key: "pop",
                    volume: .5
                });
                return animShowScale({object: this, time});
            });
    }

    public bounceAnim(): void {
        const ds: number = 0.08;
        Tween.get(this.scale, animObj)
            .to({x: 1 + ds, y: 1 - ds}, 70, Ease.quadOut)
            .to({x: 1, y: 1}, 700, Ease.elasticOut)
            .call(() => {
                this.scale.set(1);
            });
    }

    public partsAnim(): void {
        const r: number = this.getWidth() * .11;

        particles.anim({
            count: 10,
            size: {min: r, max: r * 1.5},
            radius: {min: 0, max: r * 5},
            color: [0xffffff, 0x00ff00],
            time: {min: 500, max: 700},
            speed: r * 50,
            slowdown: 3,
            gravity: r * 50,
            wait: 0,
            self: this,
            end: {
                alpha: 1,
                size: 0
            }
        });
    }
};