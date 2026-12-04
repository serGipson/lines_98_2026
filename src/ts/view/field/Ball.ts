import { Container, Graphics, Sprite } from "pixi.js";
import { BLUE_ITEM, BROWN_ITEM, GRAY_ITEM, GREEN_ITEM, ORANGE_ITEM, PINK_ITEM, PURPLE_ITEM, RED_ITEM, YELLOW_ITEM } from "../../logic/field/constants";
import { BALL_RISEN_SCALE, BALL_SIZE, BALL_SMALL_SCALE } from "./constants";
import { Pool } from "../pool";
import { animBorn, animCollectParts, animRiseFlash, animRipple, animRise, animShake, animWrong, animSqueeze } from "./visualFunctions";
import { tweens, wait as waitGameTime } from "../../ui/tween";
import { RIGHT, SECOND } from "../../constants";
import { loader } from "../../logic/loader";
import { fieldSounds } from "./fieldSounds";
import type { FrameName } from "../../../res/resources";

let changeId: number = 0;

interface BallArt {
    /** Frame of the spritesheet "balls" (origins/images/balls). */
    frame: FrameName<"balls">;
    /** Color the frame is multiplied by, for a type that has no art of its own. */
    tint?: number;
}

const BALL_ARTS: Record<number, BallArt> = {
    [RED_ITEM]: { frame: "ball_red" },
    [BLUE_ITEM]: { frame: "ball_blue" },
    [GREEN_ITEM]: { frame: "ball_green" },
    [YELLOW_ITEM]: { frame: "ball_yellow" },
    [PURPLE_ITEM]: { frame: "ball_purple" },
    [ORANGE_ITEM]: { frame: "ball_orange" },
    [PINK_ITEM]: { frame: "ball_pink" },
    // No brown art yet: the gray one, tinted.
    [BROWN_ITEM]: { frame: "ball_gray", tint: 0xC08050 },
    [GRAY_ITEM]: { frame: "ball_gray" }
};

export class Ball extends Container {
    private type: number = RED_ITEM;

    private wrap: Container = new Container();
    private art: Sprite = new Sprite({ anchor: .5 });
    /** White circle over the art; collecting the ball fades it in. */
    private flash: Graphics = new Graphics();

    private changeId: number = 0;
    private diameter: number = BALL_SIZE;
    /** Grows on every clean(): an animation started before it knows the ball was given out again. */
    private cleanNumber: number = 0;

    constructor() {
        super();
        this.wrap.addChild(this.art, this.flash);
        this.addChild(this.wrap);
        this.clean();
    }

    public setType(type: number): void {
        this.type = type;
        this.redraw();
    }

    /** Size of the ball when it is fully risen (the field's balls are BALL_SIZE). */
    public setDiameter(diameter: number): void {
        this.diameter = diameter;
        this.redraw();
    }

    private redraw(): void {
        const art: BallArt = BALL_ARTS[this.type] ?? BALL_ARTS[RED_ITEM];
        this.art.texture = loader.getTexture("balls", art.frame);
        this.art.tint = art.tint ?? 0xffffff;
        this.art.setSize(this.diameter);

        this.flash.clear();
        this.flash.circle(0, 0, .5 * this.diameter).fill({ color: 0xffffff, alpha: 1 });
    }

    /** Squeezes and wobbles back: picked (across), or landed after a move (`vertical`). */
    public animSqueeze(vertical: boolean = false): Promise<boolean> {
        return animSqueeze(this.wrap, undefined, vertical);
    }

    public animBorn(): Promise<boolean> {
        return animBorn(this);
    }

    public rise(visible: boolean = true): void {
        this.change();
        if(visible)this.scale.set(BALL_RISEN_SCALE);
    }

    public animRise(): Promise<any> {
        return animRise(this);
    }

    public unrise(): void {
        tweens.stop(this.scale);
        this.scale.set(BALL_SMALL_SCALE);
    }

    public async animCollect(wait: number = 0): Promise<void> {
        const time: number = SECOND * .6,
            cleanNumber: number = this.cleanNumber;
        await waitGameTime(wait);
        // Cleaned while waiting: the ball may already be used elsewhere.
        if(cleanNumber !== this.cleanNumber)return;
        const finished: Array<boolean> = await Promise.all([
            animRiseFlash(this.flash, time),
            animShake(this.wrap, time)
        ]);
        // Stopped: the ball was cleaned meanwhile.
        if(finished.includes(false))return;

        fieldSounds.pop();
        animRipple(this);
        animCollectParts(this);
    }

    public animWrong(side: string = RIGHT): Promise<boolean> {
        return animWrong(this.wrap, side);
    }

    public clean(): void {
        this.cleanNumber++;
        this.stopAllAnimations();
        this.unrise();
        this.diameter = BALL_SIZE;
        this.type = RED_ITEM;
        this.redraw();
        this.wrap.scale.set(1);
        this.wrap.position.set(0);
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
};

/** Balls of the field and of the next balls panel; a ball put back is taken off the stage and reset. */
export const ballPool: Pool<Ball> = new Pool(() => new Ball(), (ball: Ball) => {
    ball.removeFromParent();
    ball.clean();
});