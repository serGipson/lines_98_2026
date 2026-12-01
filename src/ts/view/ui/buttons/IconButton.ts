import { Container, Texture } from "pixi.js-legacy";
import EmptyButton from "./EmptyButton";
import { Empty, ImageData } from "../../../interfaces";
import { animObj, Ease, Tween } from "../../../animation";
import UiSprite from "../adaptive/UiSprite";

export class IconButton extends EmptyButton {
    protected wrap: Container = new Container();
    protected back: UiSprite = new UiSprite();
    private icon: UiSprite = new UiSprite();
    private iconData: ImageData | Empty = null;

    constructor() {
        super();
        this.init();
    }

    private init(): void {
        this.back.anchor.set(.5);
        this.back.setTexture("ui", "icon_btn_back");

        this.icon.anchor.set(.5);

        this.wrap.addChild(this.back, this.icon);
        this.addChild(this.wrap);
    }

    public setBackgroundTexture(texture: Texture): void {
        this.back.texture = texture;
        this.back.resize();
    }

    public setSize(w: number, h?: number): void {
        super.setSize(Math.min(w, h || w));
    }

    public setIcon(data: ImageData): void {
        this.iconData = data;
        this.icon.setTexture(data.texture, data.frame);
        this.icon.rotation = data.rotation || 0;
        this.layout();
    }

    public resize(): void {
        this.layout();
    }

    private layout(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight();
        this.back?.setSize(fullWidth, fullHeight);
        this.icon?.setSize(fullWidth * .7, fullHeight * .7);
        this.wrap?.position.set(fullWidth * (.5 - this.anchor.x), fullHeight * (.5 - this.anchor.y));
    }

    public over(): void {
        this.scaleAnim(1.05, 300);
    }

    public out(): void {
        this.scaleAnim(1, 300);
    }

    public active(): void {
        this.scaleAnim(.95, 150)
            .then(() => {
                this.out();
            });
    }

    private scaleAnim(s: number = 1, t: number = 300): Promise<any> {
        return new Promise((resolve: any) => {
            Tween.get(this.wrap.scale, animObj)
                .to({x: s, y: s}, t, Ease.quadOut)
                .call(resolve);
        });
    }

    public setInteractive(v?: boolean): void {
        super.setInteractive(v);
    }
};