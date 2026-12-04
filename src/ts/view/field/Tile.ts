import { Container, Graphics } from "pixi.js";
import { TILE_SIZE } from "./constants";
import { Ball } from "./Ball";
import { animFlash } from "./visualFunctions";
import { tweens, wait as waitGameTime } from "../../ui/tween";
import { SECOND } from "../../constants";

const BORDER = { width: TILE_SIZE * .05, color: 0x333333, alpha: 1 };

/** A cell of the field: its background, the selection highlight, the flash, and the ball in it. */
export class Tile extends Container {
    private back: Graphics = new Graphics();
    private highlight: Graphics = new Graphics();
    private flash: Graphics = new Graphics();

    private ball: Ball | null = null;
    /** Grows on stopFlash(): a flash still waiting to start knows it was cancelled. */
    private flashNumber: number = 0;

    constructor() {
        super();
        this.back.rect(0, 0, TILE_SIZE, TILE_SIZE).fill({ color: 0xbbbbbb, alpha: 1 }).stroke(BORDER);
        this.highlight.rect(0, 0, TILE_SIZE, TILE_SIZE).fill({ color: 0xeeeeee, alpha: 1 }).stroke(BORDER);
        this.flash.rect(0, 0, TILE_SIZE, TILE_SIZE).fill({ color: 0xffffff, alpha: 1 });
        this.highlight.visible = false;
        this.flash.visible = false;
        this.addChild(this.back, this.highlight, this.flash);
    }

    public setHighlighted(highlighted: boolean): void {
        this.highlight.visible = highlighted;
    }

    public setBall(ball: Ball): void {
        this.ball = ball;
    }

    public getBall(): Ball | null {
        return this.ball;
    }

    public removeBall(): void {
        this.ball = null;
    }

    public async animFlash(wait: number = 0): Promise<void> {
        const flashNumber: number = this.flashNumber;
        await waitGameTime(wait);
        if(flashNumber !== this.flashNumber)return;
        await animFlash(this.flash, SECOND * .85);
    }

    /** Stops the flash, the one still waiting to start included. */
    public stopFlash(): void {
        this.flashNumber++;
        tweens.stop(this.flash);
        this.flash.visible = false;
    }
};
