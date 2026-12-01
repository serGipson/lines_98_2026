import { Sprite, Texture } from "pixi.js-legacy";
import { Size } from "../../../interfaces";
import { loader } from "../../../logic/loader";

export const FILL_FIT_TYPE: string = "fill";
export const CONTAIN_FIT_TYPE: string = "contain";
export const COVER_FIT_TYPE: string = "cover";
export const NONE_FIT_TYPE: string = "none";
export const SCALE_DOWN_TYPE: string = "scaleDown";

export default class UiSprite extends Sprite {
    readonly size: Size = {
        w: 1,
        h: 1
    };
    private fitType: string = CONTAIN_FIT_TYPE;

    constructor() {
        super();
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
        this.resize();
    }

    private _setHeight(v: number): void {
        this.size.h = Number(v) || 0;
    }

    public setSize(w: number, h?: number): void {
        if(w === undefined && h === undefined)return;
        this._setWidth(w);
        this._setHeight(h !== undefined ? h : w);
        this.resize();
    }

    public setFitType(type: string): void {
        this.fitType = type;
        this.resize();
    }

    public getSize(): Size {
        return {
            w: this.getWidth(),
            h: this.getHeight()
        };
    }

    public setAnchor(x: number = 0.5, y: number = x): void {
        this.anchor.set(x, y);
    }

    public setTexture(textureName: string, frameName?: string): void {
        this.texture = loader.getTexture(textureName, frameName);
        this.resize();
    }

    public resize(): void {
        /*
        const texture: Texture = this.texture || Texture.EMPTY,
            fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight();
        this.scale.set(Math.min(fullWidth / texture.width, fullHeight / texture.height));
        */

        switch(this.fitType) {
            case FILL_FIT_TYPE:
                this.fillFit();
                break;
            case CONTAIN_FIT_TYPE:
                this.containFit();
                break;
            case COVER_FIT_TYPE:
                this.coverFit();
                break;
            case NONE_FIT_TYPE:
                this.noneFit();
                break;
            case SCALE_DOWN_TYPE:
                this.scaleDownFit();
                break;
            default:
                this.fillFit();
                break;
        }
    }

    private fillFit(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight();
        this.width = fullWidth;
        this.height = fullHeight;
    }

    private containFit(): void {
        const texture: Texture = this.texture || Texture.EMPTY,
            fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            s: number = Math.min(fullWidth / texture.width, fullHeight / texture.height);
        this.width = texture.width * s;
        this.height = texture.height * s;
    }

    private coverFit(): void {
        const texture: Texture = this.texture || Texture.EMPTY,
            fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            s: number = Math.max(fullWidth / texture.width, fullHeight / texture.height);
        this.width = texture.width * s;
        this.height = texture.height * s;
    }

    private noneFit(): void {
        const texture: Texture = this.texture || Texture.EMPTY;
        this.width = texture.width;
        this.height = texture.height;
    }

    private scaleDownFit(): void {
        const texture: Texture = this.texture || Texture.EMPTY,
            fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            s: number = Math.min(fullWidth / texture.width, fullHeight / texture.height, 1);
        this.width = texture.width * s;
        this.height = texture.height * s;
    }
};