import { Item, PRICE_HEIGHT, PRICE_WIDTH } from "./Item";
import { events } from "../../events";
import { loader } from "../../loader";
import { colors, TEXT_COLOR } from "../../colors";
import { COINS_CURRENCY_TYPE } from "../../../ui/TypedCurrencyCounter";
import { PIGGY_STORAGE_KEY, storage } from "../../storages/storage";
import { PIGGY_ITEM_ID } from "../../shop/shop_items";
import { PIGGY_UPDATE_EVENT } from "../piggy/PiggyWidow";
import { menus, PIGGY_WINDOW_NAME } from "../menus";

export class PiggyItem extends Item {
    constructor() {
        super(PIGGY_ITEM_ID);
        console.log("piggy item");

        this.setCallback(() => {
            menus.open(PIGGY_WINDOW_NAME);
        });

        this.update();
        events.on(PIGGY_UPDATE_EVENT, () => {
            this.update();
        });

        this.goods.setStyle({
            fill: colors.get(TEXT_COLOR)
        });
    }

    protected resizePrice(): void {
        if(!this.price)return;
        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight();

        this.price.setSize(PRICE_WIDTH, PRICE_HEIGHT);
        this.price.position.set(fullWidth * .3, fullHeight * .5 - PRICE_HEIGHT * .7);
    }

    protected resizeGoods(): void {
        if(!this.goods)return;
        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight();

        this.goods.setSize(fullWidth * .35, fullHeight * .35);
        this.goods.position.set(fullWidth * .15, fullHeight * -.08);

        this.sprite.setSize(fullWidth * .3, fullHeight * .6);
        this.sprite.position.set(fullWidth * -.3, fullHeight * .04);

        this.goods.setMaxHeightRatio(.33);
    }

    public update(): void {
        this.goods.set([
            {
                type: COINS_CURRENCY_TYPE,
                count: storage.get(PIGGY_STORAGE_KEY)
            }
        ]);
    }

    public set(itemId: string): void {
        super.set(itemId);
        this.back.texture = loader.getTexture("shop", "panel_pig");
    }
}
