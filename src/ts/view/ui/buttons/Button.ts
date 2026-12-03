import { Container } from "pixi.js";
import EmptyButton from "./EmptyButton";
import { Empty, ImageData, Size } from "../../../interfaces";
import { animHideScale, animObj, animShowScale, Ease, Tween } from "../../../animation";
import { loader } from "../../../logic/loader";
import UiText from "../../adaptive/UiText";
import UiSprite from "../../adaptive/UiSprite";

export class Button extends EmptyButton {
    protected wrap: Container = new Container();
    protected text: UiText = new UiText();
    protected back: UiSprite = new UiSprite();

    protected icon: UiSprite = new UiSprite();
    private iconData: ImageData | Empty = null;

    protected maxContextSizeFactor: Size = {
        width: .8,
        height: .7
    };

    constructor() {
        super();
        this.init();
    }

    private init(): void {
        this.back.anchor.set(.5);
        this.setTexture("ui", "play_button");

        this.text.setAnchor(.5);
        this.setStyle({
            stroke: 0x000000,
            strokeThickness: 4
        });
        this.icon.anchor.set(.5);

        this.wrap.addChild(this.back, this.text, this.icon);
        this.addChild(this.wrap);
    }

    public setText(str: string): void {
        this.text.setText(String(str).toUpperCase());
        this.resizeContext();
    }

    public setStyle(style: any): void {
        this.text.setStyle(style);
        this.resizeContext();
    }

    public setTexture(texture: string, frame: string): void {
        this.back.texture = loader.findTexture(texture, frame);
        this.resize();
    }

    public setIcon(data: ImageData): void {
        this.iconData = data;
        this.icon.texture = loader.findTexture(data.texture, data.frame);
        this.resizeContext();
    }

    public setSize(w: number, h: number): void {
        super.setSize(w, w / 2.5);
    }

    public resize(): void {
        this.resizeBack();
        this.resizeContext();
    }

    protected resizeBack(): void {
        this.back?.setSize(this.getWidth(), this.getHeight());
    }

    protected resizeContext(): void {
        if(!this.text)return;
        const contextWidth: number = this.back.width * this.maxContextSizeFactor.width,
            contextHeight: number = this.back.height * this.maxContextSizeFactor.height,
            iconMaxWidth: number = contextWidth * .2,
            border: number = contextWidth * .025;

        if(this.isHaveIcon()) {
            this.icon.setSize(iconMaxWidth, contextHeight * .7);
            this.text.setSize(contextWidth - this.icon.width, contextHeight);

            this.text.position.set(-.5 * (this.icon.width + border), 0);
            this.icon.position.set(.5 * (border + this.text.width), 0);
        } else {
            this.text.setSize(contextWidth, contextHeight);
        }
    }

    private isHaveIcon(): boolean {
        return !!(this.iconData && this.icon.texture.width > 0);
    }

    public over(): void {
        this.scaleAnim(1.05, 300);
    }

    public out(): void {
        this.scaleAnim(1, 300);
    }

    public active(): void {
        this.scaleAnim(.95, 150);
    }

    private scaleAnim(s: number = 1, t: number = 300): void {
        Tween.get(this.wrap.scale, animObj)
            .to({x: s, y: s}, t, Ease.quadOut);
    }

    public animShow(): Promise<void> {
        this.show();
        return animShowScale({
            object: this,
            time: 500
        });
    }

    public animHide(): Promise<void> {
        return animHideScale({
            object: this,
            time: 100
        })
        .then(() => {
            this.hide();
        });
    }

    public show(): void {
        this.visible = true;
    }

    public hide(): void {
        this.visible = false;
    }
};