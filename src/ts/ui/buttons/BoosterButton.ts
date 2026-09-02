import { IconButton } from "./IconButton";
import { COINS_CURRENCY_TYPE } from "../TypedCurrencyCounter";
import { CountedType, ImageData } from "../../interfaces";
import { storage } from "../../modules/storages/storage";
import { sound } from "../../modules/sound";
import UiContainer from "../adaptive/UiContainer";
import UiText from "../adaptive/UiText";
import { shop } from "../../modules/shop/shop";
import UiSprite from "../adaptive/UiSprite";
import { colors, TEXT_COLOR } from "../../modules/colors";
import { Graphics } from "pixi.js-legacy";
import { coverContainer } from "../../modules/coverContainer";
import { loader } from "../../modules/loader";
import { menus, SHOP_WINDOW_NAME } from "../../modules/menus/menus";
import { mechanics, SHOP_MECHANIC_KEY } from "../../modules/mechanics";

export class BoosterButton extends IconButton {
    private label: Label = new Label();
    private price: Price = new Price();
    private plus: Plus = new Plus();

    private mainIconData: ImageData | undefined;

    constructor(readonly storageKey: string, readonly itemId: string, readonly mechanicKey: string) {
        super();
        this.initLabel();
        this.initPrice();
        this.initEvents();
        this.update();

        this.setBackgroundTexture(loader.getTexture("ui", "booster_back"));

        setTimeout(() => {
            this.wrap.addChild(this.label, this.price, this.plus);
        }, 100);
    }

    public getMechanicKey(): string {
        return this.mechanicKey;
    }

    public setIcon(data: ImageData): void {
        this.mainIconData = data;
        this._setIcon(data);
    }

    private _setIcon(data: ImageData): void {
        super.setIcon(data);
    }

    public update(): void {
        if(!mechanics.isAvailable(this.mechanicKey)) {
            //this.visible = false;

            this.setInteractive(false);

            this.price.hide();
            this.plus.hide();
            this.label.hide();

            this.setBackgroundTexture(loader.getTexture("ui", "booster_black_close"));
            if(this.mainIconData)this._setIcon({
                ...this.mainIconData,
                frame: (this.mainIconData?.frame + "_bw") || ""
            });
            return;
        }

        //this.visible = true;

        this.setBackgroundTexture(loader.getTexture("ui", "booster_back"));
        if(this.mainIconData)this._setIcon({
            ...this.mainIconData
        });
        this.setInteractive(true);
        

        const count: number = storage.get(this.storageKey);
        this.label.setCount(count);
        if(count > 0) {
            this.price.hide();
            this.plus.hide();
            this.label.show();
        } else {
            this.label.hide();

            if(this.haveEnoughCoins()) {
                this.plus.hide();
                this.price.show();
            } else {
                this.price.hide();
                this.plus.show();
            }
        }
    }

    public resize(): void {
        super.resize();
        this.resizeLabel();
        this.resizePrice();
        this.resizePlus();
    }

    public haveEnough(): boolean {
        return storage.isEnough(this.storageKey, 1);
    }

    public haveEnoughCoins(): boolean {
        return storage.isEnough(COINS_CURRENCY_TYPE, this.getPrice());
    }

    private getPrice(): number {
        return shop.getItemData(this.itemId)?.price?.count || 0;
    }

    public click(): Promise<any> {
        if(this.haveEnough())return this.action()
            .then(this.successSound.bind(this))
            .catch(() => {});

        if(this.haveEnoughCoins())return this.buyAndAction()
            .then(this.successSound.bind(this))
            .catch(() => {});

        //analytics.notEnoughCoinsForHint();

        if(mechanics.isAvailable(SHOP_MECHANIC_KEY))menus.open(SHOP_WINDOW_NAME);

        sound.play({
            key: "click",
            volume: .5
        });

        return Promise.resolve();
    }

    private successSound(): void {
        sound.play({
            key: "bonus",
            volume: .7
        });
    }

    public remoteClick(): Promise<any> {
        if(!this.haveEnough()) return this.buy();
        return this.action();
    }

    private buy(): Promise<any> {
        if(!shop.canBuyItem(this.itemId)) {
            return Promise.reject();
        }
        return shop.imidiateBuy(this.itemId);
    }

    private buyAndAction(): Promise<any> {
        coverContainer.show();
        return shop.imidiateBuy(this.itemId)
            .then(() => {
                coverContainer.hide();
                return this.action()
                    .then(() => {
                        //
                    })
                    .catch(() => {
                        this.returnItem();
                        return Promise.reject();
                    });
            })
            .catch((err: any) => {
                coverContainer.hide();
                //middleMenus.open(SHOP_WINDOW_NAME);
                //notEnoughNotification();
                console.error("buy error", this.itemId, err);
                return Promise.reject();
            });
    }

    private returnItem(): Promise<any> {
        return shop.imidiateReturn(this.itemId);
    }

    protected action(): Promise<any> {
        if(this.__callback && this.__callback(this)) {
            //analytics.useHint();
            this.actionSuccess();
            return Promise.resolve();
        } else {
            this.actionFailed();
            return Promise.reject();
        }
    }

    protected actionSuccess(): void {
        console.log("actionSuccess", this.storageKey);
        //this.game.analytics.useBonus(this.storageKey);
        storage.add(this.storageKey, -1);
        this.update();
        storage.save();
    }

    protected actionFailed(): void {
        console.log("actionFailed", this.storageKey);
        sound.play({
            key: "wrong",
            volume: .5
        });
    }

    private resizeLabel(): void {
        if(!this.label)return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            s: number = Math.min(fullWidth, fullHeight) * .38;

        this.label.setSize(s);
        this.label.position.set(fullWidth * .4, fullHeight * .37);
    }

    private resizePrice(): void {
        if(!this.price)return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            s: number = Math.min(fullWidth, fullHeight) * .35;

        this.price.setSize(s * 2.2, s);
        this.price.position.set(fullWidth * .05, fullHeight * .46);
    }

    private resizePlus(): void {
        if(!this.plus)return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            s: number = Math.min(fullWidth, fullHeight) * .38;

        this.plus.setSize(s);
        this.plus.position.set(fullWidth * .4, fullHeight * .37);
    }

    private initEvents(): void {
        storage.events.on(this.storageKey, this.update.bind(this));
    }

    private initLabel(): void {
        this.wrap.addChild(this.label);
        this.resizeLabel();
    }

    private initPrice(): void {
        this.price.set(shop.getItemData(this.itemId)?.price || {type: COINS_CURRENCY_TYPE, count: 1});
        this.wrap.addChild(this.price);
        this.resizePrice();
    }
};

export class Label extends UiContainer {
    protected text: UiText = new UiText();
    protected back: UiSprite = new UiSprite();

    protected backColor: number = 0x824827;
    protected lineColor: number = 0xffffc0;

    constructor() {
        super();
        this.back.setTexture("ui", "warning_back");
        this.back.anchor.set(.5);
        this.addChild(this.back, this.text);
    }

    public show(): void {
        this.visible = true;
    }

    public hide(): void {
        this.visible = false;
    }

    public setCount(v: number): void {
        this.text.setText(String(v));
    }

    public setTextColor(color: number): void {
        this.text.setStyle({
            fill: color
        });
    }

    public setTextStyle(style: any): void {
        this.text.setStyle(style);
    }

    public resize(): void {
        super.resize();

        if(!this.back)return;

        this.resizeBack();
        this.resizeText();
    }

    private resizeBack(): void {
        if(!this.back)return;
        this.back.setSize(this.getWidth(), this.getHeight());
    }

    public resizeText(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            s: number = Math.min(fullWidth, fullHeight) * .7;

        this.text.setSize(s);
    }
};

export class Price extends UiContainer {
    private back: UiSprite = new UiSprite();
    private text: UiText = new UiText();
    private icon: UiSprite = new UiSprite();

    private value: number = 0;

    constructor() {
        super();
        this.back.setTexture("ui", "icon_btn_info_back");
        this.back.anchor.set(.5);
        
        this.text.setStyle({
            fill: colors.get(TEXT_COLOR)
        });
        this.text.setAnchor(.5);

        this.icon.setTexture("ui", "coin");
        this.icon.anchor.set(.5);

        this.addChild(this.back, this.text, this.icon);
    }

    public set(currency: CountedType): void {
        this.value = currency.count;
        this.text.setText(String(this.value));
    }

    public get(): CountedType {
        return {
            type: COINS_CURRENCY_TYPE,
            count: this.value
        };
    }

    public show(): void {
        this.visible = true;
    }

    public hide(): void {
        this.visible = false;
    }

    public resize(): void {
        super.resize();
        this.resizeBack();
        this.resizeText();
        this.resizeIcon();
    }

    private resizeBack(): void {
        if(!this.back)return;
        this.back.setSize(this.getWidth(), this.getHeight());
    }

    private resizeText(): void {
        if(!this.text)return;
        this.text.setSize(this.getWidth() * .7, this.getHeight() * .8);
        this.text.position.set(this.back.getHeight() * .15, 0);
    }

    private resizeIcon(): void {
        if(!this.icon)return;
        this.icon.setSize(this.back.getHeight() * .9);
        this.icon.position.set(this.back.getWidth() * -.5, 0);
    }
};

class Plus extends UiContainer {
    private sprite: UiSprite = new UiSprite();
    private back: Graphics = new Graphics();

    constructor() {
        super();
        this.sprite.anchor.set(.5);
        this.sprite.setTexture("ui", "plus");
        this.addChild(this.back, this.sprite);
    }

    public show(): void {
        this.visible = true;
    }

    public hide(): void {
        this.visible = false;
    }

    public resize(): void {
        super.resize();
        this.resizeBack();
        this.resizeSprite();
    }
    
    private resizeBack(): void {
        if(!this.back)return;
        this.back.clear();
        this.back.beginFill(0xFFAF07, 1);
        this.back.drawCircle(0, 0, this.getRadius());
    }

    private resizeSprite(): void {
        if(!this.sprite)return;
        this.sprite.setSize(this.getDiameter() * .7);
    }

    private getDiameter(): number {
        return Math.min(this.getWidth(), this.getHeight());
    }

    private getRadius(): number {
        return this.getDiameter() * .5;
    }
};