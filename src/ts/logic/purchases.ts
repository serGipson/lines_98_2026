import adapter from "../../adapter";
import { PurchaseData } from "../../adapterInterfaces";
import { SECOND } from "../constants";
import { CountedType } from "../interfaces";
import { exchanger } from "./exchanger/exchanger";
import { setPricesForItems } from "./exchanger/exchanger_items";
import { receiveGoods, substractGoods, sumGooods, takeGoods } from "./exchanger/exchangerFunctions";
import { LazyObject } from "./LazyObject";
import { loaderContainer } from "../view/loaderContainer";
import { localization } from "./localization";
import { menus } from "../view/menus/menus";
import { RECEIVE_WINDOW_NAME } from "../view/menus/menusList";
import { notifications } from "../view/notifications";
import { storage } from "./storages/storage";

export class Purchases {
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
        return exchanger.sumGoodsForItems(purchases.map((purchase: PurchaseData) => purchase.productID));
    }

    public async closePurchases(purchases: Array<PurchaseData> | PurchaseData): Promise<Array<CountedType>> {
        if(!Array.isArray(purchases))purchases = [purchases];

        const allGoods: Array<CountedType> = this.sumGoodsForPurchases(purchases),
            substractedGoods: Array<CountedType> = [];

        await receiveGoods(allGoods);
        await storage.save();

        for(const purchase of purchases) {
            try {
                await adapter.purchase.consumePurchase(purchase.purchaseToken);
            } catch(err) {
                const goods: Array<CountedType> = exchanger.getGoodsForItem(purchase.productID);
                takeGoods(goods);
                substractedGoods.push(...goods);
            }
        }

        return substractGoods(allGoods, sumGooods(substractedGoods));
    }

    public getCatalog(): Promise<any> {
        return adapter.purchase.getCatalog();
    }

    private showErrorWindow(error: any): Promise<any> {
        notifications.add({
            title: localization.get(error) || localization.get("error"),
            duration: SECOND * 2
        });
        return Promise.reject(error);
    }
};

export const purchases: Purchases = new Purchases();