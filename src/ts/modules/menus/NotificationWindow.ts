import { Container, Graphics } from "pixi.js-legacy";
import UiGraphics from "../../ui/adaptive/UiGraphics";
import { Menu } from "./Menu";
import { Point, Size } from "../../interfaces";
import { stage } from "../stage";
import UiText from "../../ui/adaptive/UiText";
import { localization } from "../localization";
import { CloseMenuButton } from "../../ui/buttons/CloseMenuButton";
import { Button } from "../../ui/buttons/Button";
import { PriceButton } from "../../ui/buttons/PriceButton";

interface NotificationWindowProps {
    text: string;
    callback?: () => void;
}

export class NotificationWindow extends Menu {
    public isWindow: boolean = true;
    private callback: any = null;

    private backCover: UiGraphics = new UiGraphics(0x111111, .95);
    private wrap: Container = new Container();

    private okButton: Button;
    private text: UiText;

    private panelSize: Size = {w: 600, h: 350};

    constructor() {
        super();
    }

    protected async create(): Promise<any> {
        await super.create();
        this.addChild(this.backCover);
        this.createPanel();
    }

    private createPanel(): void {
        this.createBack();
        this.createText();
        this.createButtons();
        this.addChild(this.wrap);
    }

    private createBack(): void {
        const w: number = this.panelSize.w,
            h: number = this.panelSize.h,
            gr: Graphics = new Graphics();

        gr.clear();
        gr.beginFill(0x232323, 1);
        gr.drawRoundedRect(-w*.5, -h*.5, w, h, h * .1);
        this.wrap.addChild(gr);
    }

    private createText(): void {
        const text: UiText = new UiText(),
            w: number = this.panelSize.w,
            h: number = this.panelSize.h;
        text.setStyle({
            align: "center"
        });
        text.position.set(0, -h * .07);
        text.setSize(w * .8, h * .4);
        text.setAnchor(.5);
        this.wrap.addChild(text);
        this.text = text;
    }

    private createButtons(): void {
        this.createCloseButton();
        this.createBuyButton();
    }

    private createCloseButton(): void {
        const button: CloseMenuButton = new CloseMenuButton(this),
            w: number = this.panelSize.w,
            h: number = this.panelSize.h;
        button.setSize(h * .2);
        button.setAnchor(.5);
        button.position.set(w * .5 - button.getWidth() * .5, -(h * .5 - button.getHeight() * .5));
        button.setCallback(() => {
            this.act(false);
        });
        this.wrap.addChild(button);
    }

    private createBuyButton(): void {
        const button: PriceButton = new PriceButton(),
            { w, h } = this.getButtonSize(),
            { x, y } = this.getButtonPosition();
        button.setText(localization.get("ok"));
        button.setSize(w, h);
        button.setAnchor(.5);
        button.position.set(x, y);
        button.setCallback(() => {
            this.act(true);
        });
        this.wrap.addChild(button);
        this.okButton = button;
    }

    private getButtonSize(): Size {
        const fullWidth: number = this.panelSize.w,
            fullHeight: number = this.panelSize.h,
            width: number = fullWidth * .35,
            height: number = width / 2.5;
        return {w: width, h: height};
    }

    private getButtonPosition(): Point {
        const fullWidth: number = this.panelSize.w,
            fullHeight: number = this.panelSize.h,
            { w, h } = this.getButtonSize(),
            x = 0,//-(w * .6),
            y = fullHeight * .5 - h * .7;
        return {x, y};
    }

    private act(result: boolean): void {
        this.closeItself();
        const callback = this.callback;
        this.callback = null;
        callback?.(result);
    }

    public open(props?: NotificationWindowProps): Promise<any> {
        this.callback = props?.callback;
        this.text.setText(props?.text || "");
        return super.open();
    }

    public resize(): void {
        super.resize();
        this.backCover.setSize(this.getWidth(), this.getHeight());
        this.resizePanel();
    }

    private resizePanel(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            padding: number = stage.getMainPadding(),
            panelWidth: number = this.panelSize.w,
            panelHeight: number = this.panelSize.h,
            scale: number = Math.min(1, (fullWidth - padding * 2) / panelWidth, (fullHeight - padding * 2) / panelHeight);

        this.wrap.position.set(fullWidth * .5, fullHeight * .5);
        this.wrap.scale.set(scale);
    }
};