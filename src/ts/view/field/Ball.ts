import { Container, Graphics } from "pixi.js";
import { BLUE_ITEM, BROWN_ITEM, GRAY_ITEM, GREEN_ITEM, ORANGE_ITEM, PINK_ITEM, PURPLE_ITEM, RED_ITEM, YELLOW_ITEM } from "../../logic/field/constants";
import { BALL_RISED_SCALE, BALL_SIZE, BALL_UNRISED_SCALE } from "./constants";
import UiContainer from "../adaptive/UiContainer";
import { animBorn, animCollectParts, animRiseFlash, animRipple, animRise, animShake, animWrong, animSqueeze } from "./visualFunctions";
import { tweens, wait as waitGameTime } from "../../ui/tween";
import { RIGHT, SECOND } from "../../constants";

let changeId: number = 0;

const BALL_COLORS: any = {
    [RED_ITEM]: 0xFF0000,
    [BLUE_ITEM]: 0x0000FF,
    [GREEN_ITEM]: 0x00FF00,
    [YELLOW_ITEM]: 0xFFFF00,
    [PURPLE_ITEM]: 0xFF00FF,
    [ORANGE_ITEM]: 0xFFA500,
    [PINK_ITEM]: 0xFFC0CB,
    [BROWN_ITEM]: 0xA52A2A,
    [GRAY_ITEM]: 0x808080
};

export class Ball extends UiContainer {
    private type: number = RED_ITEM;
    private rised: boolean = false;

    private wrap: Container = new Container();
    private graphics: Graphics = new Graphics();
    private flash: Graphics = new Graphics();

    private changeId: number = 0;

    constructor() {
        super();
        this.wrap.addChild(this.graphics, this.flash);
        this.addChild(this.wrap);
        this.clean();
    }

    public setType(type: number): void {
        this.type = type;
        this.updateTexture();
    }

    public getType(): number {
        return this.type;
    }

    private updateTexture(): void {
        //
        this.redrawGraphics();
    }

    private redrawGraphics(): void {
        if(!this.graphics)return;
        this.graphics.clear();
        this.graphics.circle(0, 0, .5 * this.getWidth()).fill({ color: BALL_COLORS[this.type], alpha: 1 });

        if(!this.flash)return;
        this.flash.clear();
        this.flash.circle(0, 0, .5 * this.getWidth()).fill({ color: 0xffffff, alpha: 1 });
    }

    public animSqueeze(): Promise<boolean> {
        return animSqueeze(this);
    }

    public animBorn(): Promise<boolean> {
        return animBorn(this);
    }

    public isRised(): boolean {
        return this.rised;
    }

    public rise(visible: boolean = true): void {
        this.rised = true;
        this.change();
        if(visible)this.scale.set(BALL_RISED_SCALE);
    }

    public animRise(): Promise<any> {
        return animRise(this);
    }

    public unrise(): void {
        this.rised = false;
        tweens.stop(this.scale);
        this.scale.set(BALL_UNRISED_SCALE);
    }

    public async animCollect(wait: number = 0): Promise<void> {
        const time: number = SECOND * .6;
        await waitGameTime(wait);
        const finished: Array<boolean> = await Promise.all([
            animRiseFlash(this.flash, time),
            animShake(this.wrap, time)
        ]);
        // Stopped: the ball was cleaned meanwhile.
        if(finished.includes(false))return;

        animRipple(this);
        animCollectParts(this);
    }

    public animWrong(side: string = RIGHT): Promise<boolean> {
        return animWrong(this.wrap, side);
    }

    public clean(): void {
        this.setSize(BALL_SIZE);
        this.stopAllAnimations();
        this.unrise();
        this.setType(RED_ITEM);
        this.flash.visible = false;
        this.change();
    }

    private stopAllAnimations(): void {
        [this.flash, this.scale, this.wrap, this.wrap.scale, this.wrap.position, this, this.position]
            .forEach((target: object) => tweens.stop(target));
    }

    public change(): void {
        this.changeId = changeId++;
    }

    public getChangeId(): number {
        return this.changeId;
    }

    public resize(): void {
        this.updateTexture();
    }
};