import { Container } from "pixi.js-legacy";
import { animObj, Ease, packAnimToPromise, stopAnimations, Tween } from "../../animation";
import { PI, SECOND } from "../../constants";
import { getRnd, getRndInteger } from "../../helpingFunctiouns";
import UiContainer from "../../ui/adaptive/UiContainer";
import UiSprite from "../../ui/adaptive/UiSprite";

export class VisualBubble extends UiContainer {
    private sprite: UiSprite = new UiSprite();
    private wrap: Container = new Container();

    constructor() {
        super();
        this.initSprite();
        this.wrap.addChild(this.sprite);
        this.addChild(this.wrap);
    }

    public shake(): void {
        animShakeBubble(this.wrap);
    }

    public setFrame(frame: string): void {
        this.sprite.setTexture("bubbles", frame);
    }

    private initSprite(): void {
        this.setFrame("def");
        this.sprite.setAnchor(.5);
    }

    public getRadius(): number {
        return Math.min(this.getWidth(), this.getHeight()) / 2;
    }

    public setRadius(radius: number): void {
        this.setSize(radius * 2);
    }

    public resize(): void {
        this.sprite.setSize(this.getRadius() * 2);
    }

    public clean(): void {
        this.removeFromParent();
        this.setSize(50);
        this.setFrame("def");
        this.scale.set(1);
        this.position.set(0);
    }

    public animShow(time: number = SECOND * .7): Promise<any> {
        stopAnimations(this.scale);
        this.scale.set(0);
        const anim: any = Tween.get(this.scale, animObj)
            .to({x: 1, y: 1}, time, Ease.backOut);
        return packAnimToPromise(anim);
    }

    public animHide(time: number = SECOND * .7): Promise<any> {
        stopAnimations(this.scale);
        const anim: any = Tween.get(this.scale, animObj)
            .to({x: 0, y: 0}, time, Ease.backIn);
        return packAnimToPromise(anim);
    }
};

export function animShakeBubble(object: any): void {
    stopAnimations(object.scale);
    object.scale.set(1);
    const keys: Array<string> = ["x", "y"];
    if(getRndInteger(0, 1))keys.reverse();
    shakeParam(object.scale, keys[0], shakeSin);
    shakeParam(object.scale, keys[1], shakeCos);
};

function shakeParam(object: any, param: string, func: any = shakeSin): void {
    const d: number = (getRnd(-1, 1) * .1 + 1) * .04,
        time: number = (getRnd(-1, 1) * .1 + 1) * SECOND * 1.8;

    Tween.get(object, { loop: false })
        .to({[param]: 1 + d}, time, func)
        .call(() => {
            object[param] = 1;
        });
};

function shakeSin(x: number): number {
    return shakeFunc(x, Math.sin);
};

function shakeCos(x: number): number {
    return shakeFunc(x, Math.cos);
};

function shakeFunc(x: number, func: any): number {
    return func(x * PI * 12) * (Math.pow(x, 2) - 1);
};