import EmptyButton from "./EmptyButton";
import UiSprite, { FILL_FIT_TYPE } from "../adaptive/UiSprite";
import { ImageData, TabButtonData } from "../../interfaces";
import { Container } from "pixi.js-legacy";
import Mark from "../Mark";

export class TabButton extends EmptyButton {
    private key: string = "";
    private back: UiSprite = new UiSprite();
    private icon: UiSprite = new UiSprite();
    private iconWrap: Container = new Container();

    private __mark: Mark = new Mark();
    private __isMark: (() => boolean) | null = null;
    private __isAvailable: (() => boolean) | null = null;

    private wrap: Container = new Container();
    private subWrap: Container = new Container();

    private __selected: boolean = false;

    private iconData: ImageData | undefined;

    constructor(data: TabButtonData) {
        super();
        this.key = data.key;
        this.__isMark = data.isMark || null;
        this.__isAvailable = data.isAvailable || null;
        this.setCallback(data.callback);

        this.iconData = data.icon;
        this.icon.setTexture(data.icon.texture, data.icon.frame);

        this.back.setTexture("ui", "tab_button_back");
        this.back.setAnchor(.5, 1);
        this.back.setFitType(FILL_FIT_TYPE);

        this.iconWrap.addChild(this.icon);
        this.subWrap.addChild(this.back, this.iconWrap, this.__mark);
        this.wrap.addChild(this.subWrap);

        this.addChild(this.wrap);

        this.setAnchor(0);
    }

    private isAvailable(): boolean {
        return !this.__isAvailable || this.__isAvailable();
    }

    public update(): void {
        if(this.isAvailable()) {
            if(this.__isMark?.() || false) {
                this.mark();
            } else {
                this.unmark();
            }

            this.icon.setTexture(this.iconData?.texture || "", this.iconData?.frame || "");
            this.setInteractive(true);
        } else {
            this.icon.setTexture(this.iconData?.texture || "", (this.iconData?.frame + "_bw") || "");
            this.setInteractive(false);
        }
    }

    public mark(): void {
        this.__mark.show();
    }

    public unmark(): void {
        this.__mark.hide();
    }

    public getKey(): string {
        return this.key;
    }

    public select(): void {
        this.__selected = true;
        this.parent?.addChild(this);
        this.wrap.scale.set(1.07);
        this.subWrap.position.set(0, this.getPositionYForSubWrap());
        this.setInteractive(false);
    }

    public unselect(): void {
        this.__selected = false;
        this.wrap.scale.set(1);
        this.subWrap.position.set(0, this.getPositionYForSubWrap());
        this.setInteractive(true);
    }

    public isSelected(): boolean {
        return this.__selected;
    }

    public resize(): void {
        super.resize();
        
        if(!this.wrap)return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            xc: number = fullWidth * .5,
            yc: number = fullHeight * .5,
            iconSize: number = Math.min(fullWidth * .5, fullHeight * .7);

        this.back.setSize(fullWidth * 1.2, fullHeight * 1.6);
        this.back.position.set(0, fullHeight);

        this.icon.setSize(iconSize);
        this.icon.position.set(this.iconData?.position?.x || 0, iconSize * .5 + (this.iconData?.position?.y || 0));
        this.iconWrap.scale.set(this.iconData?.scale?.x || 1, this.iconData?.scale?.y || 1);
        this.icon.anchor.set(this.iconData?.anchor?.x || .5, this.iconData?.anchor?.y || 1);

        this.wrap.position.set(xc, yc);

        this.subWrap.position.set(0, this.getPositionYForSubWrap());

        this.__mark.setSize(iconSize * .3);
        this.__mark.position.set(iconSize * .5, iconSize * -.4);
    }

    private getPositionYForSubWrap(): number {
        return this.isSelected() ? this.getHeight() * -.1 : 0;
    }
};