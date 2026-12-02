import { PurchaseData } from "../../../adapterInterfaces";
import { CountedType, Empty } from "../../interfaces";
import { loaderContainer } from "../../view/loaderContainer";
import { menus } from "../../view/menus/menus";
import { RECEIVE_WINDOW_NAME } from "../../view/menus/menusList";
import { MONEY_CURRENCY_TYPE, REWARD_CURRENCY_TYPE } from "../../view/ui/TypedCurrencyCounter";
import { purchases } from "../purchases";
import { EXCHANGER_ITEMS, ItemData } from "./exchanger_items";
import { cloneGoods, hasGoods, isIrreversibleGood, packGoodsInArray, receiveGoods, saveStorageSafely, sumGooods, takeGoods } from "./exchangerFunctions";

export interface ExchageData {
    from: Array<CountedType> | CountedType;
    to: Array<CountedType> | CountedType;
    showReceiveWindow: boolean;
    itemId?: string;
};

// Order in which the price is taken: everything that can be given back goes first,
// so a failed ad or payment at the end can still be rolled back.
function takeOrder(good: CountedType): number {
    switch(good.type) {
        case REWARD_CURRENCY_TYPE:
            return 1;
        case MONEY_CURRENCY_TYPE:
            return 2;
        default:
            return 0;
    }
}

export class Exchanger {
    private inProgress: boolean = false;

    public isBusy(): boolean {
        return this.inProgress;
    }

    // Returns a deep copy, so callers can never change EXCHANGER_ITEMS.
    public getItemData(id: string): ItemData | Empty {
        const item: ItemData | Empty = EXCHANGER_ITEMS.find((item: ItemData) => item.id === id) || null;
        if(!item) {
            console.error("Item not found", id);
            return null;
        }
        return {
            ...item,
            image: item.image ? { ...item.image } : undefined,
            price: cloneGoods(item.price),
            goods: packGoodsInArray(item.goods)
        };
    }

    public getItemPrice(itemId: string): Array<CountedType> | CountedType {
        const itemData: ItemData | Empty = this.getItemData(itemId);
        if(!itemData)return [];
        return itemData.price;
    }

    public canExchangeItem(itemId: string): boolean {
        const itemData: ItemData | Empty = this.getItemData(itemId);
        if(!itemData)return false;
        return hasGoods(itemData.price);
    }

    public sumGoodsForItems(ids: Array<string>): Array<CountedType> {
        const goods: Array<CountedType> = [];
        ids.forEach((id: string) => {
            goods.push(...this.getGoodsForItem(id));
        });
        return sumGooods(goods);
    }

    public getGoodsForItem(id: string): Array<CountedType> {
        const itemData: ItemData | Empty = this.getItemData(id);
        if(!itemData)return [];
        return packGoodsInArray(itemData.goods);
    }

    // Takes the whole price, then gives the goods. Goods are never given before the price is paid.
    // If any part of the price fails, the parts already taken are given back and nothing is received.
    // Only one exchange runs at a time; a second call while one is running is rejected.
    public async exchange(data: ExchageData): Promise<void> {
        if(this.inProgress)return Promise.reject("Exchange is already in progress");

        const from: Array<CountedType> = packGoodsInArray(data.from),
            to: Array<CountedType> = packGoodsInArray(data.to);

        if(!to.some((good: CountedType) => !isIrreversibleGood(good) && good.count > 0)) {
            return Promise.reject("Nothing to receive");
        }
        if(!hasGoods(from))return Promise.reject("Not enough goods");

        this.inProgress = true;
        loaderContainer.show();

        try {
            const purchase: PurchaseData | Empty = await this.takeAllOrNothing(from, data.itemId);
            await this.give(from, to, purchase);
        } finally {
            this.inProgress = false;
            loaderContainer.hide();
        }

        if(data.showReceiveWindow)menus.open(RECEIVE_WINDOW_NAME, { goods: to, sound: { key: "buy", volume: .5 } });
    }

    public exchangeByItem(itemId: string, withReceiveWindow: boolean = true): Promise<void> {
        console.log("start exchange by item", itemId);

        const itemData: ItemData | Empty = this.getItemData(itemId);
        if(!itemData)return Promise.reject("Item not found");

        return this.exchange({
            from: itemData.price,
            to: itemData.goods,
            showReceiveWindow: withReceiveWindow,
            itemId: itemId
        });
    }

    private async give(from: Array<CountedType>, to: Array<CountedType>, purchase: PurchaseData | Empty): Promise<void> {
        if(!purchase) {
            receiveGoods(to);
            saveStorageSafely();
            return;
        }

        // Paid with real money: the goods go through the purchase ledger,
        // which guarantees that one purchase is never given twice.
        try {
            await purchases.closePurchase(purchase, to);
        } catch(err) {
            // The payment stays unconsumed on the platform and will be closed on the next start.
            // Give back the parts of the price that can be given back.
            console.error("close purchase error", err);
            receiveGoods(from);
            saveStorageSafely();
            throw err;
        }
    }

    private async takeAllOrNothing(goods: Array<CountedType>, itemId?: string): Promise<PurchaseData | Empty> {
        const ordered: Array<CountedType> = [ ...goods ].sort((a: CountedType, b: CountedType) => takeOrder(a) - takeOrder(b)),
            taken: Array<CountedType> = [];
        let purchase: PurchaseData | Empty = null;

        try {
            for(const good of ordered) {
                const result: Array<any> = await takeGoods(good, itemId);
                if(good.type === MONEY_CURRENCY_TYPE)purchase = result[0] || null;
                taken.push(good);
            }
        } catch(err) {
            console.error("take all or nothing error", err);
            // receiveGoods() skips money and ads, which cannot be given back
            receiveGoods(taken);
            saveStorageSafely();
            throw err;
        }

        if(goods.some((good: CountedType) => good.type === MONEY_CURRENCY_TYPE) && !purchase) {
            // Paid, but the platform returned no purchase data; it will be closed on the next start.
            receiveGoods(taken);
            saveStorageSafely();
            throw "Purchase data is missing";
        }

        return purchase;
    }
};

export const exchanger: Exchanger = new Exchanger();
