import { Graphics } from "pixi.js-legacy";
import UiContainer from "../../ui/adaptive/UiContainer";
import { TILE_SIZE } from "./constants";
import { Ball } from "./Ball";
import { animFlash } from "./visualFunctions";
import { SECOND } from "../../constants";
import { setPromisesTimer } from "../../helpingFunctiouns";

export class Tile extends UiContainer {
    private back: Graphics = new Graphics();
    private flash: Graphics = new Graphics();
    private selected: boolean = false;

    private ball: Ball | null = null;

    private callback: any;

    constructor() {
        super();
        this.setSize(TILE_SIZE);
        this.addChild(this.back, this.flash);
        this.initEvents();
        this.clean();
    }

    private redrawBack(): void {
        if(!this.back)return;
        this.back.clear();
        this.back.lineStyle(TILE_SIZE * .05, 0x333333, 1);
        this.back.beginFill(this.selected ? 0xeeeeee : 0xbbbbbb, 1);
        this.back.drawRect(0, 0, TILE_SIZE, TILE_SIZE);

        if(!this.flash)return;
        this.flash.clear();
        this.flash.beginFill(0xffffff, 1);
        this.flash.drawRect(0, 0, TILE_SIZE, TILE_SIZE);
    }

    private initEvents(): void {
        this.on("pointerdown", () => {
            this.callback?.(this);
        });
    }

    public setCallback(callback: any): void {
        this.callback = callback;
    }

    public setInteractive(interactive: boolean = true): void {
        this.eventMode = interactive ? "dynamic" : "none";
        this.cursor = interactive ? "pointer" : "none";
    }

    public resize(): void {
        this.redrawBack();
    }

    public select(): void {
        this.selected = true;
        this.redrawBack();
    }

    public unselect(): void {
        this.selected = false;
        this.redrawBack();
    }

    public isSelected(): boolean {
        return this.selected;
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

    public clean(): void {
        this.flash.visible = false;
        this.unselect();
    }

    public async animFlash(wait: number = 0): Promise<void> {
        await setPromisesTimer(wait);
        await animFlash(this.flash, SECOND * .85);
    }
};