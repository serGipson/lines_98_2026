import { Container, Sprite, Texture } from "pixi.js-legacy";
import { Empty, ImageData, Point } from "../interfaces";
import { Ease, Tween, animObj } from "../animation";
import UiContainer from "./adaptive/UiContainer";
import UiText from "./adaptive/UiText";
import { loader } from "../modules/loader";
import { WorldTransform, pixiBuilder } from "../modules/pixiBuilder";

export default class CurrencyCounter extends UiContainer {
    protected spriteWrap: Container = new Container();
    readonly sprite: Sprite = new Sprite();
    protected text: UiText = new UiText();
    private wrap: Container = new Container();
    private _prefix: string = "";
    private _suffix: string = "";
    private _value: number = 0;
    protected isRight: boolean = true;
    protected imgData: ImageData | Empty = null;

    protected minIconWidthFactor: number = .25;

    constructor() {
        super();
        this.text.setStyle({fill: 0xffffff, fontFamily: "main", fontWeight: "bold"});
        this.text.setAnchor(.5);
        this.sprite.anchor.set(.5);
        this.spriteWrap.addChild(this.sprite);
        this.wrap.addChild(this.spriteWrap, this.text);
        this.addChild(this.wrap);
    }

    public left(): void {
        this.isRight = false;
        this.resize();
    }

    public right(): void {
        this.isRight = true;
        this.resize();
    }

    public setMinIconWidthFactor(v: number): void {
        this.minIconWidthFactor = v;
        this.resize();
    }

    public resize(): void {
        const w: number = this.getWidth(),
            h: number = this.getHeight(),
            b: number = h * 0.07,
            texture: Texture = this.sprite.texture,
            ir: number = Math.min(h, w * this.minIconWidthFactor),
            is: number = Math.min(1, ir / texture.width, ir / texture.height),
            iw: number = is * texture.width;

        this.spriteWrap.scale.set(is);

        const data: ImageData = this.imgData || {texture: ""};

        this.spriteWrap.scale.x*=data.scale?.x || 1;
        this.spriteWrap.scale.y*=data.scale?.y || 1;

        this.spriteWrap.position.x+=data.position?.x || 0;
        this.spriteWrap.position.y+=data.position?.y || 0;

        let anchorX: number = data.anchor?.x === undefined ? 0.5 : data.anchor?.x,
            anchorY: number = data.anchor?.y === undefined ? 0.5 : data.anchor?.y;

        if(!this.isRight) {
            anchorX = 1 - anchorX;
        }

        this.sprite.anchor.set(anchorX, anchorY);

        this.spriteWrap.rotation = data.rotation || 0;

        this.spriteWrap.alpha = data.alpha === undefined ? 1 : data.alpha;

        const iw1: number = iw * (data.scale?.x || 1);
        this.text.setSize((w - b - iw1), h);

        const imgArea: number = texture.width > 1 ? (iw1 + b * .5) : 0,
            textArea: number = !!this.text.getText() ? (this.text.width + b * .5) : 0,
            sumArea: number = imgArea + textArea,
            x0: number = sumArea * -.5;

        let elements: Array<any> = [this.text, this.spriteWrap],
            areas: Array<number> = [textArea, imgArea];

        if(!this.isRight) {
            elements = elements.reverse();
            areas = areas.reverse();
        }

        let x: number = x0;

        elements.forEach((element: any, index: number) => {
            element.position.set(x + areas[index] * .5, 0);
            x += areas[index];
        });

        this.wrap.position.set((.5 - this.anchor.x) * this.wrap.width, (.5 - this.anchor.y) * this.wrap.height);
    }

    public setStyle(style: any): void {
        this.text.setStyle(style);
    }

    public setImage(data: ImageData): void {
        this.imgData = data || null;
        if(!data) {
            this.sprite.texture = Texture.EMPTY;
        } else {
            this.sprite.texture = loader.getTexture(data.texture, data.frame);
        }

        this.resize();
    }

    public getValue(): number {
        return this._value;
    }

    public setValue(v: number): void {
        this.anim(v);
        this._value = Number(v) || 0;
        this.updateValue();
    }

    public setPrefix(v: string): void {
        this._prefix = String(v) || "";
        this.updateValue();
    }

    public setSuffix(v: string): void {
        this._suffix = String(v) || "";
        this.updateValue();
    }

    public updateValue(): void {
        this.text.setText(this._prefix + String(this.getValue()) + this._suffix);
        this.resize();
    }

    public add(v: number): void {
        this.setValue(this.getValue() + v);
    }

    public clear(): void {
        this.sprite.texture = Texture.EMPTY;
        this.text.setText("");
        this._value = 0;
        this._prefix = "";
        this._suffix = "";
    }

    public anim(v: number): void {
        const d: number = v - this._value;

        if(Math.abs(d) < Number.EPSILON)return;

        if(d > 0) {
            this.bounceImage(1);
            //this.bounceValue(1);
        } else {
            //this.bounceValue(-1);
            this.bounceImage(-1);
        }
    }

    public bounceValue(f: number = 1, ds: number = 0.2, t: number = 900, wt: number = 0): Promise<any> {
        return this._bounceAnim(this.text, f, ds, t, wt, {x: 0.2, y: 1});
    }

    public bounceImage(f: number = 1, ds: number = 0.2, t: number = 900, wt: number = 0): Promise<any> {
        return this._bounceAnim(this.sprite, f, ds, t, wt);
    }

    private _bounceAnim(obj: any, f: number = 1, ds: number = 0.2, t: number = 1000, wt: number = 0, anchor: Point = {x: 1, y: 1}): Promise<any> {
        if(!obj)return Promise.resolve(false);

        ds*=f;

        return new Promise((resolve: any) => {
            Tween.get(obj.scale, animObj)
                .wait(wt)
                .to({x: 1 - ds * anchor.x, y: 1 + ds * anchor.y}, t * 0.1, Ease.quadOut)
                .to({x: 1, y: 1}, t * 0.9, Ease.elasticOut)
                .call(() => {
                    obj.scale.set(1);
                    resolve();
                });
        });
    }

    public getImageTransform(): WorldTransform {
        return pixiBuilder.getWorldTransform(this.sprite);
    }
};