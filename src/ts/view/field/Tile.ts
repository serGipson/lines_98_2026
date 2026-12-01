import { Graphics } from "pixi.js";
import UiContainer from "../ui/adaptive/UiContainer";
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

    constructor() {
        super();
        this.setSize(TILE_SIZE);
        this.addChild(this.back, this.flash);
        this.clean();
    }

    private redrawBack(): void {
        if(!this.back)return;
        this.back.clear();
        this.back.rect(0, 0, TILE_SIZE, TILE_SIZE)
            .fill({ color: this.selected ? 0xeeeeee : 0xbbbbbb, alpha: 1 })
            .stroke({ width: TILE_SIZE * .05, color: 0x333333, alpha: 1 });

        if(!this.flash)return;
        this.flash.clear();
        this.flash.rect(0, 0, TILE_SIZE, TILE_SIZE).fill({ color: 0xffffff, alpha: 1 });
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