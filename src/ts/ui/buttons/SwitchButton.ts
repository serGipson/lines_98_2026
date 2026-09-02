import { Container, Graphics } from "pixi.js-legacy";
import { animObj, Ease, Tween } from "../../animation";
import EmptyButton from "./EmptyButton";
import { sound } from "../../modules/sound";
import { colors, TEXT_COLOR } from "../../modules/colors";

export default class SwitchButton extends EmptyButton {
    private back: Graphics = new Graphics();
    private fill: Graphics = new Graphics();
    private maskGr: Graphics = new Graphics();
    private pointer: Graphics = new Graphics();
    private wrap: Container = new Container();

    private __switch: boolean = false;
    private value: number = 0;

    constructor() {
        super();
        this.fill.mask = this.maskGr;
        this.wrap.addChild(this.fill, this.pointer);
        this.addChild(this.back, this.maskGr, this.wrap);
        this.update();
    }

    public update(): void {
        if(!this.wrap)return;
        this.wrap.position.set((this.value - 0.5) * (this.getWidth() - this.getHeight() * 0.5), 0);
    }

    public click(): void {
        this.setSwitch(!this.__switch);
        if(this.__callback)this.__callback(this.__switch);
        sound.play({
                key: "click",
                volume: .7
            });
    }

    public setSwitch(v: boolean): void {
        this.__switch = !!v;
        this.setValue(v ? 1 : 0);
    }

    public getSwitch(): boolean {
        return !!this.value;
    }

    private setValue(v: number = 0, t: number = 300): void {
        Tween.get(this, animObj)
            .to({value: v}, t, (x: number) => {
                this.update();
                return Ease.quadInOut(x);
            })
            .call(() => {
                this.update();
            });
    }

    public resize(): void {
        this.redraw();
        this.update();
    }

    public redraw(): void {
        if(!this.back)return;

        const w: number = this.getWidth(),
            h: number = this.getHeight(),
            h1: number = h * 0.6,
            l: number = 3,
            wb: number = w + l,
            hb: number = h1 + l,
            back: Graphics = this.back,
            pointer: Graphics = this.pointer,
            fill: Graphics = this.fill,
            mask: Graphics = this.maskGr;

        back.clear();
        back.lineStyle({
            width: l,
            color: 0xA6A6A6
        });
        back.beginFill(0x858585, 1);
        back.drawRoundedRect(-wb*0.5, -hb*0.5, wb, hb, hb * 0.5 - 0.001);


        pointer.clear();
        pointer.beginFill(0xF6F6F6, 1);
        pointer.lineStyle({
            color: 0xC4C4C4,
            width: l
        });
        pointer.drawCircle(0, 0, h * 0.5);

        fill.clear();
        fill.beginFill(0x126D45, 1);
        fill.drawRoundedRect(-w, -h1*0.5, w, h1, h1 * 0.5);

        mask.clear();
        mask.beginFill(0, 1);
        mask.drawRoundedRect(-w*0.5, -h1*0.5, w, h1, h1 * 0.5);
    }
};