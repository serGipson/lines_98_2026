import { Texture } from "pixi.js";
import CurrencyCounter from "./CurrencyCounter";
import adapter from "../../../adapter";
import { CountedType } from "../../interfaces";
import { colors, TEXT_COLOR } from "../colors";

import {
    COINS_CURRENCY_TYPE,
    MONEY_CURRENCY_TYPE,
    MUSIC_CURRENCY_TYPE,
    REWARD_CURRENCY_TYPE,
    STORAGE_VARIABLE_CURRENCY_TYPE,
    SPECIAL_CURRENCY_TYPES
} from "../../logic/currencies";

// The currency kinds belong to the game logic; re-exported for the old views that import them from here.
export {
    COINS_CURRENCY_TYPE,
    MONEY_CURRENCY_TYPE,
    MUSIC_CURRENCY_TYPE,
    REWARD_CURRENCY_TYPE,
    STORAGE_VARIABLE_CURRENCY_TYPE,
    SPECIAL_CURRENCY_TYPES
};

export class TypedCurrencyCounter extends CurrencyCounter {
    private type: string = "";

    constructor() {
        super();
    }

    public set(data: CountedType): void {
        this.clear();
        this.setValue(data.count);
        this.setType(data.type);

        this.setStyle({
            stroke: 0,
            strokeThickness: 5
        });
    }

    public get(): CountedType {
        return {count: this.getValue(), type: this.getType()};
    }

    public getType(): string {
        return this.type;
    }

    public setType(type: string): void {
        this.type = type;
        switch(type) {
            case COINS_CURRENCY_TYPE:
                this.setCoinsType();
                break;
            case MONEY_CURRENCY_TYPE:
                this.setMoneyType();
                break;
            case REWARD_CURRENCY_TYPE:
                this.setRewardType();
                break;
            default:
                break;
        }
        this.resize();
    }

    private specialColor(): void {
        const lightColor: number = 0xFFF260,
            darkColor: number = 0xFFA500;
        this.text.setStyle({fill: [darkColor, lightColor, darkColor], stroke: colors.get(TEXT_COLOR), strokeThickness: 14});
    }

    private normalColor(): void {
        this.text.setStyle({fill: 0xffffff, stroke: 0, strokeThickness: 0});
    }

    private setCoinsType(): void {
        this.setImage({texture: "ui", frame: "coin", anchor: {x: .45, y: .52}});
        this.normalColor();
    }

    private setMoneyType(): void {
        this.setSuffix(" " + adapter.purchase.getCurrency(this.getValue()));
        this.normalColor();
    }

    private setRewardType(): void {
        this.setImage({texture: "ui", frame: "rewarded"});
        this.text.setText("");
        this.normalColor();
        this.resize();
    }

    public resize(): void {
        this.checkAnchorForCoins();

        if(this.isSpecialCurrency()) {
            this.specialResize();
        } else {
            super.resize();
        }
    }

    private checkAnchorForCoins(): void {
        if(this.type !== COINS_CURRENCY_TYPE || !this.imgData || !this.imgData.anchor)return;

        if(this.isRight) {
            this.imgData.anchor.x = .45;
        } else {
            this.imgData.anchor.x = .55;
        }
    }

    private isSpecialCurrency(): boolean {
        return SPECIAL_CURRENCY_TYPES.includes(this.type);
    }

    private specialResize(): void {
        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight(),
            texture: Texture = this.sprite.texture;

        this.spriteWrap.scale.set(Math.min(fullWidth * .8 / texture.width, fullHeight / texture.height));
        this.spriteWrap.position.set(fullWidth * -.07, 0);

        const spriteWidth: number = texture.width * this.spriteWrap.scale.x,
            spriteHeight: number = texture.height * this.spriteWrap.scale.y;

        //this.text.setAnchor(0, .5);
        this.text.setSize(spriteWidth * .7, spriteHeight * .7);
        this.text.position.set(spriteWidth * .32, spriteHeight * .2);
    }
};