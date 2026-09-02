import UiSprite, { COVER_FIT_TYPE, FILL_FIT_TYPE } from "../../../ui/adaptive/UiSprite";
import { loader } from "../../loader";
import { localization } from "../../localization";
import { stage } from "../../stage";
import { topPanel } from "../../topPanel";
import { Menu } from "../Menu";
import { UiShop } from "./UiShop";

export default class ShopWindow extends Menu {
    public isWindow: boolean = true;

    private shop: UiShop = new UiShop();

    private back: UiSprite = new UiSprite();
    private top: UiSprite = new UiSprite();

    public create(): Promise<any> {
        this.back.eventMode = "dynamic";

        return loader.loadResources(["shop", "ui"])
            .then(() => {
                this.back.setFitType(FILL_FIT_TYPE);
                this.back.setTexture("ui", "back_gradient");

                this.top.setFitType(COVER_FIT_TYPE);
                this.top.setTexture("shop", "top");
                this.top.anchor.set(.5, .2);

                this.updateShop();
                this.addChild(this.back, this.top, this.shop);
                return super.create();
            });
    }

    public resize(): void {
        super.resize();
        this.resizeShop();
        this.resizeTop();
        this.resizeBack();
    }

    public active(): void {
        topPanel.switchToTitlePanel(localization.get("shop"));
        topPanel.showExtraCoinsPanel();
    }

    private resizeShop(): void {
        if(!this.shop)return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            margin: number = stage.getMainPadding(),
            w: number = fullWidth - margin * 2,
            h: number = fullHeight - margin * 2;

        this.shop.setSize(w, h);
        this.shop.position.set(this.getWidth() * .5, h * .5 + margin);
    }

    private resizeTop(): void {
        if(!this.top)return;

        const fullWith: number = this.getWidth(),
            topHeight: number = topPanel.getHeight();

        this.top.setSize(fullWith, topHeight);
        this.top.position.set(fullWith * .5, -topHeight);
    }

    private resizeBack(): void {
        if(!this.back)return;

        const fullWith: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            top: number = topPanel.getHeight(),
            width: number = fullWith,
            height: number = fullHeight + top;

        this.back.setSize(width, height);
        this.back.position.set(0, -top);
    }

    public updateShop(): void {
        this.shop.init();
        this.resizeShop();
    }

    public open(): Promise<any> {
        //analytics.openShop();
        return super.open();
    }
};