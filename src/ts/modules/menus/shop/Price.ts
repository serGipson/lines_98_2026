import { CountedType } from "../../../interfaces";
import UiContainer from "../../../ui/adaptive/UiContainer";
import UiSprite from "../../../ui/adaptive/UiSprite";
import { SaturationFilter } from "../../../ui/SaturationFilter";
import { COINS_CURRENCY_TYPE, MONEY_CURRENCY_TYPE, TypedCurrencyCounter } from "../../../ui/TypedCurrencyCounter";
import { coins } from "../../coins";
import { colors, TEXT_COLOR } from "../../colors";

export class Price extends UiContainer {
    private back: UiSprite = new UiSprite();
    protected currency: TypedCurrencyCounter = new TypedCurrencyCounter();
    private saturationFilter: SaturationFilter = new SaturationFilter(0);

    constructor() {
        super();
        this.addChild(this.back, this.currency);
        this.back.anchor.set(.5, .46);
        this.back.setTexture("ui", "play_button");
        this.setMoneyType();
        this.initUpdateListener();
        this.update();
    }

    protected initUpdateListener(): void {
        coins.on(this.update.bind(this));
    }

    public update(): void {
        const data: CountedType = this.currency.get();
        if(data.type === COINS_CURRENCY_TYPE && !coins.has(data.count)) {
            this.notEnough();
        } else {
            this.enough();
        }
    }

    public enough(): void {
        this.filters = null;
    }

    public notEnough(): void {
        this.filters = [this.saturationFilter];   
    }

    public set(data: CountedType): void {
        this.currency.set(data);
        this.setType(data.type);
        this.update();
    }

    public get(): CountedType {
        return this.currency.get();
    }

    public resize(): void {
        if(!this.back)return;

        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight();

        this.back.setSize(fullWidth, fullHeight);
        this.currency.setSize(fullWidth * .8, fullHeight * .5);
    }

    private setType(type: string): void {
        switch(type) {
            case MONEY_CURRENCY_TYPE:
                this.setMoneyType();
                break;
            case COINS_CURRENCY_TYPE:
                this.setCoinType();
                break;
            default:
                break;
        }
    }

    private setMoneyType(): void {
        this.setTextColor(0xffffff);
    }

    private setCoinType(): void {
        this.setTextColor(0xffffff);
    }

    public setWeeklyType(): void {
        this.setTextColor(colors.get(TEXT_COLOR));
    }

    private setTextColor(color: number): void {
        this.currency.setStyle({fill: color});
    }
};