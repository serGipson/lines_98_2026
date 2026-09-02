import UiContainer from "../../ui/adaptive/UiContainer";
import { Bubble } from "./Bubble";
import { notifications } from "../notifications";
import { DAY, SECOND } from "../../constants";
import { HandTip } from "../../ui/HandTip";
import { Point } from "../../interfaces";
import { matchAngle, matchDistance, setPromisesTimer } from "../../helpingFunctiouns";
import { animObj, packAnimToPromise, stopAnimations, Tween } from "../../animation";
import { localization } from "../localization";
import { VisualBubble } from "./VisualBubble";
import { Container } from "pixi.js-legacy";

const TUTOR_NOTIFICATION_ID: string = "tutor";

export class Tutor extends UiContainer {
    private hand: HandTip = new HandTip();
    private buble: VisualBubble = new VisualBubble();

    private wrap: Container = new Container();

    private firstBubble: Bubble | null = null;
    private secondBubble: Bubble | null = null;

    private positionFactor: number = 0;

    private status: boolean = false;

    constructor() {
        super();
        this.wrap.addChild(this.buble, this.hand);
        this.addChild(this.wrap);
    }

    public getStatus(): boolean {
        return this.status;
    }

    public start(firstBubble: Bubble, secondBubble: Bubble): void {
        if(!firstBubble || !secondBubble)return;
        this.stop();
        this.status = true;

        this.firstBubble = firstBubble;
        this.secondBubble = secondBubble;

        this.showNotification();

        this.anim();
    }

    private anim(): void {
        this.resize();

        this.buble.setRadius(this.firstBubble?.getRadius() || 1);
        this.buble.setFrame("def");

        this.hand.init();
        this.drag();
    }

    private async drag(): Promise<void> {
        if(!this.status)return;
        this.hand.show();
        this.positionFactor = 0;
        this.buble.alpha = 0;
        this.updateParams();
        await this.animShow();
        await this.move();
        await this.animHide();
        this.hand.hide();
        await setPromisesTimer(SECOND * .1);
        this.drag();
    }

    private animShow(): Promise<any> {
        const tween: any = Tween.get(this.buble, animObj);
        tween.wait(SECOND * .3);
        tween.to({ alpha: 1 }, SECOND * .5, (v: number) => {
            return v;
        });
        return this.hand.animShow();
    }

    private animHide(): Promise<any> {
        const tween: any = Tween.get(this.buble, animObj);
        tween.to({ alpha: 0 }, SECOND * .5, (v: number) => {
            return v;
        });
        return Promise.all([packAnimToPromise(tween), this.hand.animHide()]);
    }

    private move(): Promise<void> {
        this.positionFactor = 0;
        this.updateParams();
        const tween: any = Tween.get(this, animObj);
        tween.to({ positionFactor: 1 }, SECOND * 1, (v: number) => {
            this.updateParams();
            return v;
        })
        .call(() => {
            this.updateParams();
        });

        return packAnimToPromise(tween);
    }

    public stop(): void {
        this.status = false;
        this.hideNotification();
        this.stopAnimations();
    }

    private stopAnimations(): void {
        stopAnimations(this.wrap);
        stopAnimations(this);
        stopAnimations(this.buble);
        this.hand.hide();
        this.buble.alpha = 0;
        this.positionFactor = 0;
        this.updateParams();
    }

    private showNotification(): void {
        notifications.add({
            id: TUTOR_NOTIFICATION_ID,
            title: localization.get("tutor"),
            duration: DAY
        });
    }

    private hideNotification(): void {
        notifications.remove(TUTOR_NOTIFICATION_ID);
    }

    public updateParams(): void {
        const p0: Point = { x: this.firstBubble?.x || 0, y: this.firstBubble?.y || 0 },
            p1: Point = { x: this.secondBubble?.x || 0, y: this.secondBubble?.y || 0 },
            L: number = matchAngle(p0, p1),
            distance: number = matchDistance(p0, p1),
            v: number = distance * this.positionFactor,
            x: number = p0.x + v * Math.cos(L),
            y: number = p0.y + v * Math.sin(L);

        this.wrap.position.set(x, y);
    }

    public resize() {
        this.resizeHand();
    }

    private resizeHand(): void {
        const fullWidth: number = this.getWidth(),
            handWidth: number = fullWidth * .1;
        this.hand.setSize(handWidth);
    }
};