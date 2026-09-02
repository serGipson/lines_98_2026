import { Graphics } from "pixi.js-legacy";
import UiContainer from "../adaptive/UiContainer";
import UiSprite from "../adaptive/UiSprite";
import { TypedCurrencyCounter } from "../TypedCurrencyCounter";
import { Button } from "./Button";
import { CountedType } from "../../interfaces";

export const REWARDED_CURRENCY_TYPE: string = "rewarded";

export class PriceButton extends Button {
    private price: Price = new Price();

    constructor() {
        super();
        this.wrap.addChild(this.price);
    }

    public setPrice(price?: CountedType): void {
        this.price.setPrice(price);
    }

    public resize(): void {
        super.resize();
        this.resizePrice();
    }

    public setPricePrefix(prefix: string): void {
        this.price.setPricePrefix(prefix);
    }

    private resizePrice(): void {
        if(!this.price)return;

        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            width: number = fullWidth * .33,
            height: number = width * .45;

        this.price.setSize(width, height);
        this.price.position.set(fullWidth * .35, fullHeight * .42);
    }
};

class Price extends UiContainer {
    private rewardedIcon: UiSprite = new UiSprite();
    private counter: TypedCurrencyCounter = new TypedCurrencyCounter();
    private back: Graphics = new Graphics();

    constructor() {
        super();
        this.initRewardedIcon();
        this.counter.setAnchor(.5);
        this.addChild(this.back, this.rewardedIcon, this.counter);
        this.visible = false;
    }

    private initRewardedIcon(): void {
        this.rewardedIcon.setTexture("ui", "rewarded");
        this.rewardedIcon.setAnchor(.5);
    }

    public setPricePrefix(prefix: string): void {
        this.counter.setPrefix(prefix);
    }

    public setPrice(price?: CountedType): void {
        if(!price) {
            this.visible = false;
            return;
        }

        this.visible = true;

        const isRewarded: boolean = price.type === REWARDED_CURRENCY_TYPE;

        if(isRewarded) {
            this.rewardedIcon.visible = true;
            this.counter.visible = false;
            this.back.visible = false;
        } else {
            this.rewardedIcon.visible = false;
            this.counter.visible = true;
            this.back.visible = true;
            this.counter.set(price);
        }

        this.resize();
    }

    public resize(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight();
        this.rewardedIcon.setSize(fullHeight, fullHeight);
        this.counter.setSize(fullWidth * .8, fullHeight * .8);
        this.redrawBack();
    }

    private redrawBack(): void {
        if(!this.back)return;
        const w: number = this.getWidth(),
            h: number = this.getHeight();

        this.back.clear();
        this.back.beginFill(0x4A7729, 1);
        this.back.drawRoundedRect(-w*.5, -h*.5, w, h, h*.5 - .001);
    }
};