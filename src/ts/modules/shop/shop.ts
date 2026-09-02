import adapter from "../../../adapter";
import { PurchaseData } from "../../../adapterInterfaces";
import { SECOND } from "../../constants";
import { CountedType, Empty } from "../../interfaces";
import { COINS_CURRENCY_TYPE, HEARTS_CURRENCY_TYPE, MONEY_CURRENCY_TYPE, REWARD_CURRENCY_TYPE } from "../../ui/TypedCurrencyCounter";
import { achives } from "../achives";
import { ads } from "../ads";
import { coins } from "../coins";
import { coinsPanel } from "../coinsPanel";
import { events } from "../events";
import { LazyObject } from "../LazyObject";
import { lifesLogic } from "../lifesLogic";
import { loaderContainer } from "../loaderContainer";
import { localization } from "../localization";
import { menus, RECEIVE_WINDOW_NAME } from "../menus/menus";
import { PIGGY_UPDATE_EVENT } from "../menus/piggy/PiggyWidow";
import { ItemData } from "../menus/shop/Item";
import { notifications } from "../notifications";
import { sound } from "../sound";
import { PIGGY_STORAGE_KEY, storage } from "../storages/storage";
import { PIGGY_ITEM_ID, setPricesForItems, SHOP_ITEMS } from "./shop_items";

export class Shop {
    private activePurchasesPromise: Promise<Array<PurchaseData>> | null = null;
    private lazyInit: LazyObject = new LazyObject(() => {
        return adapter.init()
            .then(() => this.initCatalog());
    });

    constructor() {
        this.loadPurchases();
        this.init();
    }

    public init(): Promise<any> {
        return this.lazyInit.get();
    }

    private initCatalog(): Promise<any> {
        return this.getCatalog()
            .then((catalog: any) => {
                console.log("initCatalog", catalog);
                setPricesForItems(catalog);
            })
            .catch((error: any) => {
                console.error("initCatalog error", error);
            });
    }

    public getPrice(itemId: string): number {
        const itemData: ItemData | Empty = this.getItemData(itemId);
        if(!itemData) {
            console.error("Item not found", itemId);
            return 1;
        }
        return itemData.price.count;
    }

    public canBuyItem(itemId: string): boolean {
        const itemData: ItemData | Empty = this.getItemData(itemId);
        if(!itemData) {
            console.error("Item not found", itemId);
            return false;
        }

        if(!this.has([itemData.price])) {
            return false;
        }
        return true;
    }

    private has(goods: Array<CountedType>): boolean {
        return goods.every((good: CountedType) => {
            switch(good.type) {
                case HEARTS_CURRENCY_TYPE:
                    return lifesLogic.getLifesCount() >= good.count;
                case MONEY_CURRENCY_TYPE:
                    return adapter.purchase.isAvailable();
                case REWARD_CURRENCY_TYPE:
                    return adapter.advertising.isRewardedAvailableNow();
                case COINS_CURRENCY_TYPE:
                    return coins.has(good.count);
                default:
                    return storage.isEnough(good.type, good.count);
            }
        });
    }

    public imidiateBuy(itemId: string): Promise<any> {
        const itemData: ItemData | Empty = this.getItemData(itemId);
        if(!itemData) {
            console.error("Item not found", itemId);
            return Promise.reject("Item not found");
        }

        console.log("start buy", itemId);

        if(itemData.price.type === MONEY_CURRENCY_TYPE) {
            return this.imidiateBuyForMoney(itemId);
        }
        return this.imidiateBuyDefault(itemId);
    }

    private imidiateBuyForMoney(itemId: string): Promise<any> {
        return this.payMoney(itemId)
            .then((purchase: PurchaseData) => {
                //this.game.analytics.buyForMoney();
                //this.game.analytics.buy(itemId);
                return this.closePurchases([purchase]);
            })
            .catch((err: any) => {
                console.error("buy error", itemId, err);
                return Promise.reject("purchase_failed");
            });
    }

    private imidiateBuyDefault(itemId: string): Promise<any> {
        const itemData: ItemData | Empty = this.getItemData(itemId);
        if(!itemData) {
            console.error("Item not found", itemId);
            return Promise.reject("Item not found");
        }

        return this.pay(itemData.price)
            .then(() => {
                //this.game.analytics.buyForCoins();
                //this.game.analytics.buy(itemId);
                console.log("pay success", itemId);
                this.haveBeenBought(itemData.goods);
                return this.receive(itemData.goods);
            })
            .catch((err: any) => {
                console.error("buy error", itemId, err);
                return Promise.reject(err);
            });
    }

    private haveBeenBought(goods: Array<CountedType>): void {
        if(goods.some((good: CountedType) => good.type === HEARTS_CURRENCY_TYPE)) {
            achives.reach("extra_lifes");
        }
    }

    public imidiateReturn(itemId: string): Promise<any> {
        const itemData: ItemData | Empty = this.getItemData(itemId);
        if(!itemData) {
            console.error("Item not found", itemId);
            return Promise.reject("Item not found");
        }

        return Promise.all(itemData.goods.map((item: CountedType) => {
                return this.pay(item);
            }))
            .then(() => {
                return this.receive([itemData.price]);
            })
            .then(() => {
                if(itemData.price.type === COINS_CURRENCY_TYPE)coinsPanel.update();
                return storage.save();
            })
            .catch((err: any) => {
                console.error("return error", itemId, err);
                return Promise.reject(err);
            });
    }

    public buy(itemId: string): Promise<any> {
        const itemData: ItemData | Empty = this.getItemData(itemId);
        if(!itemData) {
            console.warn("Item not found", itemId);
            return Promise.reject("Item not found");
        }

        return this.imidiateBuy(itemId)
            .then(() => {
                menus.open(RECEIVE_WINDOW_NAME, { goods: itemData.goods, sound: { key: "buy", volume: .5 } });
            })
            .catch((error: any) => {
                console.warn("buy error", itemId, error);
                //
                //this.showErrorWindow(error);
                return Promise.reject(error);
            });
    }

    public loadPurchases(force: boolean = false): void {
        if(this.activePurchasesPromise && !force)return;
        this.activePurchasesPromise = adapter.init().then(() => {
            if(adapter.purchase.isAvailable()) {
                return adapter.purchase.getPurchases();
            }
            return [];
        });
    }

    public receiveAndConsumePurchases(): Promise<any> {
        if(!this.activePurchasesPromise || !adapter.purchase.isAvailable())return Promise.resolve();
        const promise = this.activePurchasesPromise;
        this.activePurchasesPromise = null;

        loaderContainer.show();

        return promise
            .then((purchases: Array<PurchaseData>) => {
                console.log("receiveAndConsumePurchases", {
                    purchases,
                    isAvailable: adapter.purchase.isAvailable(),
                    playerId: adapter.player.getId()
                });
                if(!purchases || !purchases.length) {
                    loaderContainer.hide();
                    return Promise.resolve();
                }

                return this.closePurchases(purchases)
                    .finally(() => {
                        loaderContainer.hide();
                    })
                    .then((goods: Array<CountedType>) => {
                        if(!goods || !goods.length)return Promise.reject("no goods");
                        menus.open(RECEIVE_WINDOW_NAME, { goods });
                    })
                    .catch((error: any) => {
                        console.error("receiveAndConsumePurchases error", error);
                        this.showErrorWindow("purchase_failed");
                        return Promise.reject(error);
                    });
            })
            .catch((error: any) => {
                loaderContainer.hide();
                return Promise.reject(error);
            });
            
    }

    public sumGoodsForPurchases(purchases: Array<PurchaseData>): Array<CountedType> {
        return this.sumGoodsForIds(purchases.map((purchase: PurchaseData) => purchase.productID));
    }

    public sumGoodsForIds(ids: Array<string>): Array<CountedType> {
        const goods: Array<CountedType> = [];
        ids.forEach((id: string) => {
            goods.push(...this.getGoodsForId(id));
        });
        return this.sumGooods(goods);
    }

    private getGoodsForId(id: string): Array<CountedType> {
        const itemData: ItemData | Empty = this.getItemData(id);
        if(!itemData) {
            console.error("Item not found", id);
            return [];
        }
        return itemData.goods.map((good: CountedType) => {
            return {
                ...good,
            };
        });
    }

    private sumGooods(goods: Array<CountedType>): Array<CountedType> {
        const summedGoods: Array<CountedType> = [];
        goods.forEach((good: CountedType) => {
            const existingGood: CountedType | Empty = summedGoods.find((g: CountedType) => g.type === good.type);
            if(existingGood) {
                existingGood.count += good.count;
            } else {
                summedGoods.push(good);
            }
        });
        return summedGoods;
    }

    private substractGoods(goods: Array<CountedType>, substractedGoods: Array<CountedType>): Array<CountedType> {
        return goods.map((good: CountedType) => {
            const existingGood: CountedType | Empty = substractedGoods.find((g: CountedType) => g.type === good.type);
            if(existingGood) {
                good.count -= existingGood.count;
            }
            return good;
        });
    }

    private showErrorWindow(error: any): Promise<any> {
        notifications.add({
            title: localization.get(error) || localization.get("error"),
            duration: SECOND * 2
        });
        return Promise.reject(error);
    }

    private pay(data: CountedType): Promise<any> {
        switch(data.type) {
            case REWARD_CURRENCY_TYPE:
                return ads.showReward();
            case COINS_CURRENCY_TYPE:
                if(!coins.has(data.count))return Promise.reject("not enough coins");
                return Promise.resolve(coins.subtract(data.count));
            default:
                return this.payStats(data);
        }
    }

    private payMoney(id: string): Promise<any> {
        if(!adapter.purchase.isAvailable())return Promise.reject("purchase is not available");
        loaderContainer.show();
        return adapter.purchase.buy(id)
            .finally(() => {
                loaderContainer.hide();
            });
    }

    private closePurchases(purchases: Array<PurchaseData>): Promise<Array<CountedType>> {
        if(this.havePiggyPurchase(purchases))this.initPiggyGoods();

        const allGoods: Array<CountedType> = this.sumGoodsForPurchases(purchases);
        this.haveBeenBought(allGoods);
        this.receive(allGoods);

        return Promise.all(purchases.map((purchase: PurchaseData) => {
                return adapter.purchase.consumePurchase(purchase.purchaseToken)
                    .then(() => {
                        if(purchase.productID === PIGGY_ITEM_ID)this.closePiggy();
                        return purchase.productID;
                    })
                    .catch(() => null);
            }))
            .then((consumedPurchases: Array<string | null>) => {
                const consumedGoods: Array<CountedType> = this.sumGoodsForIds(consumedPurchases.filter((purchase: string | null) => purchase !== null)),
                    substractedGoods: Array<CountedType> = this.substractGoods(allGoods, consumedGoods);
                this.returnGoodsSafely(substractedGoods);
                console.log({
                    allGoods,
                    consumedGoods,
                    substractedGoods
                });
                return consumedGoods;
            });
    }

    public havePiggyPurchase(purchases: Array<PurchaseData>): boolean {
        return purchases.some((purchase: PurchaseData) => purchase.productID === PIGGY_ITEM_ID);
    }

    private initPiggyGoods(): void {
        const coins: number = storage.get(PIGGY_STORAGE_KEY),
            item: ItemData | Empty = SHOP_ITEMS.find((item: ItemData) => item.id === PIGGY_ITEM_ID);
        if(!item)return;
        item.goods = [
            {
                type: COINS_CURRENCY_TYPE,
                count: coins
            }
        ];
    }

    private closePiggy(): void {
        storage.set(PIGGY_STORAGE_KEY, 0);
        storage.save();
        events.emit(PIGGY_UPDATE_EVENT);
    }

    private payStats(data: CountedType): Promise<any> {
        const type: string = data.type,
            count = Math.round(Math.abs(data.count));

        if(storage.get(type) === undefined) {
            notifications.add({
                title: localization.get("error"),
                duration: SECOND * 2
            });
            return Promise.reject("currency " + type + " not found");
        }

        if(!storage.isEnough(type, count)) {
            notifications.add({
                title: localization.get("not_enough"),
                duration: SECOND * 2
            });
            sound.play({
                key: "wrong",
                volume: .5
            });
            return Promise.reject("not enough " + type + "\n" + "need: " + count + "\n" + "have: " + storage.get(type));
        }

        storage.add(type, -count);
        storage.localSave();
        if(type === COINS_CURRENCY_TYPE)coinsPanel.update();
        return Promise.resolve();
    }

    public receive(arr: Array<CountedType>): Promise<any> {
        arr.forEach((item: CountedType) => {
            switch(item.type) {
                case HEARTS_CURRENCY_TYPE:
                    lifesLogic.addLifes(item.count);
                    break;
                case COINS_CURRENCY_TYPE:
                    coins.add(item.count);
                    break;
                default:
                    storage.add(item.type, item.count);
                    break;
            }
        });
        return storage.save();
    }

    private returnGoodsSafely(arr: Array<CountedType>): Promise<any> {
        arr.forEach((item: CountedType) => {
            const actual: number = storage.get(item.type);
            if(actual === undefined)return;
            storage.set(item.type, Math.max(0, actual - item.count));
        });
        return storage.save();
    }

    public getCatalog(): Promise<any> {
        return adapter.purchase.getCatalog();
    }

    public getItemData(id: string): ItemData | Empty {
        const item: ItemData | Empty = SHOP_ITEMS.find((item: ItemData) => item.id === id) || null;
        if(!item) {
            console.error("Item not found", id);
            return null;
        }
        const clone: ItemData = {
            ...item,
            price: {
                ...item.price
            },
            goods: item.goods.map((good: CountedType) => {
                return {
                    ...good,
                };
            })
        };
        return clone;
    }
};

export const shop: Shop = new Shop();