import { CountedType } from "../../../interfaces";
import UiText from "../../../ui/adaptive/UiText";
import { localization } from "../../localization";
import { COINS_CURRENCY_TYPE } from "../../../ui/TypedCurrencyCounter";
import { SpecialTypedCurrencyCounter } from "../../../ui/SpecialTypedCurrencyCounter";
import { Item, PRICE_HEIGHT, PRICE_WIDTH } from "./Item";

export class DefaultSetItem extends Item {
    protected title: UiText = new UiText();
    protected coins: SpecialTypedCurrencyCounter = new SpecialTypedCurrencyCounter();

    constructor(id: string) {
        super(id);
        this.initTitle();
        this.initCoins();
        this.set(id);
    }

    public setGoods(goods: Array<CountedType>): void {
        const coinsData: CountedType | undefined = goods.find(item => item.type === COINS_CURRENCY_TYPE);
        this.goods.set(goods.filter(item => item !== coinsData));
        if(coinsData && this.coins)this.coins.set(coinsData);
    }

    protected initTitle(): void {
        this.title.setSize(this.getWidth() * .55, this.getHeight() * .19);
        this.title.position.set(this.getWidth() * -.445, this.getHeight() * -.25);
        this.title.setText(localization.get("default_set"));
        this.title.setAnchor(0, .5);
        const lightColor: number = 0xFFEDA3,
            darkColor: number = 0xFFB239;
        this.title.setStyle({
            fill: [darkColor, lightColor, darkColor],
            stroke: 0xC96207,
            strokeThickness: 7
        });
        this.addChild(this.title);
    }

    protected initCoins(): void {
        this.addChildAt(this.coins, 2);
        this.resizeCoins();
    }

    protected resizePrice(): void {
        if(!this.price)return;
        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight();

        this.price.setSize(PRICE_WIDTH, PRICE_HEIGHT);
        this.price.position.set(fullWidth * .311, fullHeight * .5 - PRICE_HEIGHT * 1.02);
    }

    protected resizeGoods(): void {
        if(!this.goods)return;
        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight();

        this.goods.setSize(fullWidth * .4, fullHeight * .4);
        this.goods.position.set(fullWidth * -.25, fullHeight * .055);

        this.sprite.setSize(fullWidth * .4, fullHeight * .8);
        this.sprite.position.set(fullWidth * .3, fullHeight * .04);
    }

    private resizeCoins(): void {
        if(!this.coins)return;
        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight();

        this.coins.setSize(fullWidth * .38, fullHeight * .6);
        this.coins.position.set(fullWidth * .24, fullHeight * -.03);
    }

    public resize(): void {
        super.resize();
        this.resizeCoins();
    }
}
