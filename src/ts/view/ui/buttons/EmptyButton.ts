import { Graphics } from "pixi.js-legacy";
import UiContainer from "../adaptive/UiContainer";
import { ISoundUnitData, sound } from "../../audio/sound";
import { Empty } from "../../../interfaces";

export default class EmptyButton extends UiContainer {
    protected __back: Graphics = new Graphics();
    private __active: boolean = false;
    private __over: boolean = false;
    protected __callback: any = null;
    protected status: boolean = true;

    protected soundData: ISoundUnitData | Empty = {
        key: "click",
        volume: .7
    };

    constructor() {
        super();
        this.addChild(this.__back);
        this.__back.alpha = 0;
        this.setInteractive(true);
        this.setSize(40);
        this.__initEvents();
    }

    public lock(): void {
        if(!this.status)return;
        this.status = false;
        this.setInteractive(false);
    }

    public unlock(): void {
        if(this.status)true;
        this.status = true;
        this.setInteractive(true);
    }

    public setCallback(cb: any): void {
        this.__callback = cb;
    }

    private __initEvents(): void {
        const out: any = () => {
            if(!this.__over)return;
            this.__over = false;
            this.out();
        };

        this.__back.on("pointerdown", () => {
            if(this.__active)return;
            this.__active = true;
            this.active();
        });

        this.__back.on("pointerup", () => {
            if(!this.__active)return;
            this.__active = false;

            out();

            this.click();
        });

        this.__back.on("pointerover", () => {
            if(this.__over)return;
            this.__over = true;

            if(this.__active) {
                this.active();
                return;
            }
            
            this.over();
        });

        this.__back.on("pointerout", () => {
            out();
        });

        this.__back.on("pointercancel", () => {
            out();
        });
    }

    public click(): any {
        if(this.soundData)sound.play(this.soundData);
        if(this.__callback)return this.__callback(this);
        return false;
    }

    public active(): void {

    }

    public over(): void {

    }

    public out(): void {

    }

    public setSize(w: number, h?: number | undefined): void {
        super.setSize(w, h);
    }

    public _resize(): void {
        this.__redrawBack();
        super._resize();
    }

    private __redrawBack(): void {
        const w: number = this.getWidth(),
            h: number = this.getHeight(),
            gr: Graphics = this.__back,
            ax: number = this.anchor.x,
            ay: number = this.anchor.y;

        if(!gr)return;

        gr.clear();
        gr.beginFill(0, 1);
        gr.drawRect(-w * ax, -h * ay, w, h);
    }

    public clear(): void {
        this.setInteractive();
    }

    public setInteractive(v: boolean = true): void {
        this.__back.eventMode = v ? "dynamic" : "none";
        this.__back.cursor = v ? "pointer" : "none";
    }
}