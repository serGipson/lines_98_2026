import { Container } from "pixi.js-legacy";
import { Point } from "../../interfaces";
import { events } from "../../logic/events";
import { getBetween } from "../../helpingFunctiouns";

export class Scrollable {
    private maxScroll: number = 0;

    constructor(readonly window: Container, readonly content: Container, readonly updateCallback: () => void) {
        this.initScroll();
    }

    public setMaxScroll(max: number): void {
        this.maxScroll = max;
        this.scroll(0);
    }

    public moveToBottom(): void {
        this.scroll(this.getMaxScroll());
    }

    public moveToTop(): void {
        this.scroll(0);
    }

    public getMaxScroll(): number {
        return this.maxScroll;
    }

    private initScroll(): void {
        let last: number = 0,
            drag: boolean = false,
            power: number = 0;

        const addPower: any = (d: number) => {
            d = Math.sign(d) * Math.min(1000, Math.abs(d));
            if(Math.sign(power) !== Math.sign(d))power = 0;
            power+=d;
        };

        this.window.eventMode = "dynamic";

        this.window.on("wheel", (e) => {
            //if(this.game.ui.get("drag").isOpened)return;
            power+=e.deltaY * 0.2;
        });

        //drag
        this.window.on("touchstart", (e) => {
            drag = true;
            last = e.global.y;
        });
        this.window.on("touchend", (e) => {
            drag = false;
        });
        this.window.on("touchmove", (e) => {
            if(!drag)return;
            const p: Point = e.global,
                d: number = last - p.y;
            last = p.y;
            power*=.5;
            addPower(d);
            this.scroll(d);
        });

        events.on("update", (dt: number, f: number) => {
            power = Math.sign(power) * Math.min(100000, Math.abs(power));
            power*=Math.max(.1, 1 - .1 * f);

            if(!drag && Math.abs(power) > 1) {
                this.scroll(power);
            }
        });
    }

    public scroll(dy: number = 0): void {;
        const y: number = getBetween(this.content.position.y - dy, -this.maxScroll, 0);
        this.content.position.y = y;
        this.updateCallback();
    }
};