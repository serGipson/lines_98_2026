import { Container } from "pixi.js";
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
        this._setUiWidth(v);
        this.resize();
    }

    private _setUiWidth(v: number): void {
        this.size.w = Number(v) || 0;
    }

    public getHeight(): number {
        return this.size.h;
    }

    public setHeight(v: number): void {
        this._setUiHeight(v);
        this._resize();
    }

    private _setUiHeight(v: number): void {
        this.size.h = Number(v) || 0;
    }

    /**
     * Sets the logical size the container lays itself out in (it does not scale the container,
     * unlike PixiJS's own Container.setSize). Accepts the PixiJS form `{ width, height }` too.
     */
    public setSize(value: number | { width: number, height?: number }, h?: number): void {
        const w: number = typeof value === "number" ? value : value?.width;
        if(typeof value === "object" && value !== null && h === undefined)h = value.height;
        if(w === undefined && h === undefined)return;
        this._setUiWidth(w);
        this._setUiHeight(h !== undefined ? h : w);
        this._resize();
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