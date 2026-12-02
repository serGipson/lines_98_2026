import { Container } from "pixi.js";
import { Point, Size } from "../../../interfaces";

export default class UiContainer extends Container {
    readonly size: Size = {
        width: 1,
        height: 1
    };

    readonly anchor: Point = {
        x: .5,
        y: .5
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
        return this.size.width;
    }

    public setWidth(v: number): void {
        this._setUiWidth(v);
        this._resize();
    }

    private _setUiWidth(v: number): void {
        this.size.width = Number(v) || 0;
    }

    public getHeight(): number {
        return this.size.height;
    }

    public setHeight(v: number): void {
        this._setUiHeight(v);
        this._resize();
    }

    private _setUiHeight(v: number): void {
        this.size.height = Number(v) || 0;
    }

    /**
     * Sets the logical size the container lays itself out in (it does not scale the container,
     * unlike PixiJS's own Container.setSize). Accepts the PixiJS form `{ width, height }` too.
     */
    public setSize(value: number | Size, h?: number): void {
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