import { Container } from "pixi.js-legacy";
import { Point, Size } from "../../../interfaces";

export default class UiContainer extends Container {
    readonly size: Size = {
        w: 1,
        h: 1
    };

    readonly anchor: Point = {
        x: 0.5,
        y: 0.5
    };

    constructor() {
        super();
    }

    public show(): void {
        this.visible = true;
    }

    public hide(): void {
        this.visible = false;
    }

    public getWidth(): number {
        return this.size.w;
    }

    public setWidth(v: number): void {
        this._setWidth(v);
        this.resize();
    }

    private _setWidth(v: number): void {
        this.size.w = Number(v) || 0;
    }

    public getHeight(): number {
        return this.size.h;
    }

    public setHeight(v: number): void {
        this._setHeight(v);
        this._resize();
    }

    private _setHeight(v: number): void {
        this.size.h = Number(v) || 0;
    }

    public setSize(w: number, h?: number): void {
        if(w === undefined && h === undefined)return;
        this._setWidth(w);
        this._setHeight(h !== undefined ? h : w);
        this._resize();
    }

    public getSize(): Size {
        return {
            w: this.getWidth(),
            h: this.getHeight()
        };
    }

    public setAnchor(x: number = 0.5, y: number = x): void {
        this.anchor.x = x;
        this.anchor.y = y;
        this._resize();
    }

    protected _resize(): void {
        this.resize();
    }

    public resize(): void {
        //
    }
};