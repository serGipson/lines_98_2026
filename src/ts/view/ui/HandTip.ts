import { animObj } from "../../animation";
import { Ease, Tween } from "../../animation";
import { PI, SECOND } from "../../constants";
import { getNewPromiseObject } from "../../helpingFunctiouns";
import { Point } from "../../interfaces";
import UiContainer from "../adaptive/UiContainer";
import UiSprite from "../adaptive/UiSprite";

export class HandTip extends UiContainer {
    private sprite: UiSprite = new UiSprite();

    constructor() {
        super();
        this.addChild(this.sprite);
        this.setSize(100);
    }

    public init(): void {
        this.sprite.setTexture("ui", "hand_stroke");
        this.sprite.setAnchor(.6, 0);
        this.hide();
    }

    public point(point: Point, angle: number = PI / 2): void {
        this.clearAnim();
        const t: number = SECOND * .9,
            d: number = 30,
            dx: number = Math.cos(angle) * d,
            dy: number = Math.sin(angle) * d;

        this.visible = true;
        this.position.set(point.x, point.y);

        this.sprite.rotation =  angle - PI / 2;

        Tween.get(this.position, animObj)
            .to({ x: point.x + dx, y: point.y + dy}, t * .7, Ease.quadOut)
            .to({ x: point.x, y: point.y}, t * .3, Ease.quadIn)
            .loop = -1;
    }

    public move(points: Array<Point>): void {
        this.clearAnim();
        this.visible = true;
        this.position.set(points[0].x, points[0].y);
        this.animMove(points)
            .then(() => {
                this.move(points);
            });
    }

    public async drag(points: Array<Point>): Promise<void> {
        this.clearAnim();
        this.visible = true;
        this.position.set(points[0].x, points[0].y);
        await this.animShow();
        await this.animMove(points);
        await this.animHide();
        this.drag(points);
    }

    public animShow(): Promise<any> {
        const { promise, resolve } = getNewPromiseObject(),
            time: number = SECOND * .3;
        this.alpha = 0;
        this.scale.set(1.2);
        Tween.get(this.scale, animObj)
            .to({ x: 1, y: 1 }, time, Ease.quadIn);
        Tween.get(this, animObj)
            .to({ alpha: 1 }, time, Ease.quadIn)
            .call(resolve);
        return promise;
    }

    public animMove(points: Array<Point>, time: number = SECOND * 1.5): Promise<any> {
        const { promise, resolve } = getNewPromiseObject();
        const tween: any = Tween.get(this.position, animObj);
        points.slice(1, points.length).forEach((point: Point) => {
            tween.to({ x: point.x, y: point.y}, time, Ease.quadInOut);
        });
        tween.call(resolve);
        tween.play();
        return promise;
    }

    public animHide(): Promise<any> {
        const { promise, resolve } = getNewPromiseObject(),
            time: number = SECOND * .3;
        Tween.get(this.scale, animObj)
            .to({ x: 1.2, y: 1.2 }, time, Ease.quadOut);
        Tween.get(this, animObj)
            .to({ alpha: 0 }, time, Ease.quadOut)
            .call(resolve);
        return promise;
    }

    public clearAnim(): void {
        Tween.removeTweens(this.position);
        Tween.removeTweens(this.scale);
        Tween.removeTweens(this);
        this.alpha = 1;
        this.scale.set(1);
        this.sprite.rotation = 0;
    }

    public hide(): void {
        if(!this.visible)return;
        this.clearAnim();
        super.hide();
    }

    public resize(): void {
        this.sprite.setSize(this.getWidth(), this.getHeight());
    }
}