import { Container, Graphics, LINE_CAP, Sprite } from "pixi.js-legacy";
import UiContainer from "../ui/adaptive/UiContainer";
import UiText from "../ui/adaptive/UiText";
import { lazyLoadLoader } from "../lazyLoaders";
import { loader } from "./loader";
import { PI, SECOND } from "../constants";
import { Point } from "../interfaces";
import { animObj, Ease, packAnimToPromise, stopAnimations, Tween } from "../animation";
import { Ripple, RIPPLE_BUILDER_CLASS_NAME } from "../ui/Ripple";
import { pixiBuilder } from "./pixiBuilder";

const RED_COLOR: number = 0xEC3C3D;

export class StepsCounter extends UiContainer {
    private circleProgressBar: CircleProgressBar = new CircleProgressBar();
    private text: UiText = new UiText();
    private wrap: Container = new Container();

    private steps: number = -1;

    constructor() {
        super();
        this.init();
        this.wrap.addChild(this.circleProgressBar, this.text);
        this.addChild(this.wrap);
    }

    private async init(): Promise<void> {
        await lazyLoadLoader.get();
        this.circleProgressBar.init();
        this.text.setMaxFontSize(100);
    }

    public animComplete(): void {
        this.circleProgressBar.animComplete();
    }

    public set(steps: number): void {
        if(this.steps === steps)return;

        this.steps = steps;
        this.text.setText(String(this.steps));

        this.animText();

        if(steps <= 5) {
            this.text.setStyle({
                fill: RED_COLOR
            });
        } else {
            this.text.setStyle({
                fill: 0x333333
            });
        }
    }

    public get(): number {
        return this.steps;
    }

    public setSeriaProgress(progress: number): void {
        this.circleProgressBar.setProgress(progress);
    }

    public getDiameter(): number {
        return Math.min(this.getWidth(), this.getHeight());
    }

    public animText(): void {
        Tween.get(this.text.scale, animObj)
            .to({x: 1.15, y: .85}, SECOND * .1, Ease.quadOut)
            .to({x: 1, y: 1}, SECOND * .6, Ease.elasticOut)
            .call(() => {
                this.text.scale.set(1);
            });
    }

    public resize(): void {
        const D: number = this.getDiameter(),
            xc: number = this.getWidth() * .5,
            yc: number = this.getHeight() * .5;
        this.circleProgressBar.setSize(D, D);
        this.text.setSize(D * .6);
        this.wrap.position.set(xc, yc);
    }
};

class CircleProgressBar extends UiContainer {
    private back: Sprite = new Sprite();
    private line: Graphics = new Graphics();
    private accentLine: Graphics = new Graphics();
    private wrap: Container = new Container();

    private targetSize: number = 287;

    private progress: number = 0;
    private animProgress: number = 0;

    private accentColor: number = 0xffffff;

    constructor() {
        super();
        this.accentLine.alpha = 0;
        this.wrap.addChild(this.back, this.line, this.accentLine);
        this.addChild(this.wrap);
    }

    public init(): void {
        this.back.texture = loader.getTexture("ui", "round_progressbar");
        this.back.anchor.set(.5);
    }

    public setProgress(progress: number): void {
        this.stopAnimations();
        this.progress = progress;
        this.runAnimProgress(this.progress);
    }

    public async animComplete(): Promise<void> {
        this.animRipple();
        await this.runAnimProgress(1);
        this.animProgress = this.progress;
        this.redrawLine();
    }

    private animRipple(): void {
        const ripple: Ripple = pixiBuilder.get(RIPPLE_BUILDER_CLASS_NAME),
            radius: number = this.targetSize * .5;
        this.wrap.addChild(ripple);
        ripple.start({
            color: 0xffffff,
            radius: radius * 2,
            time: SECOND * .5,
            startRadius: radius
        });
    }

    public animBlink(success: boolean): void {
        this.accentColor = success ? 0xffffff : RED_COLOR;
        this.accentLine.alpha = 0;
        Tween.get(this.accentLine, animObj)
            .to({alpha: 1}, SECOND * .3, Ease.quadOut)
            .to({alpha: 0}, SECOND * .4);
    }

    private stopAnimations(): void {
        stopAnimations(this.accentLine);
        this.accentLine.alpha = 0;

        stopAnimations(this);
        this.animProgress = this.progress;
        this.redrawLine();
    }

    private runAnimProgress(progress: number): Promise<void> {
        this.animBlink(this.animProgress < progress);

        const tween = Tween.get(this, animObj)
            .to({animProgress: progress}, SECOND * .7, (v: number) => {
                this.redrawLine();
                return Ease.quadOut(v);
            } )
            .call(() => {
                this.redrawLine();
            });

        return packAnimToPromise(tween);
    }

    private redrawLine(): void {
        if(!this.line)return;
        const progress: number = this.animProgress,
            L0: number = PI * 1.5,
            D: number = this.targetSize,
            w: number = D * .1,
            R: number = D * .45;

        this.line.clear();
        this.accentLine.clear();

        if(progress <= 0)return;
        this.line.beginFill(0, 0);
        this.accentLine.beginFill(0, 0);

        this.line.lineStyle({
            width: w,
            color: 0xE76313,
            alpha: 1,
            cap: LINE_CAP.ROUND
        });
        this.accentLine.lineStyle({
            width: w,
            color: this.accentColor,
            alpha: 1,
            cap: LINE_CAP.ROUND
        });

        this.line.arc(0, 0, R, L0, L0 + PI * 2 * progress);
        this.accentLine.arc(0, 0, R, L0, L0 + PI * 2 * progress);
    }

    public resize(): void {
        if(!this.wrap)return;
        const fullWidth: number = this.getWidth();
        this.wrap.scale.set(fullWidth / this.targetSize);
        this.redrawLine();
    }
};

export const stepsCounter: StepsCounter = new StepsCounter();