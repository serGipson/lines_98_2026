import adapter from "../../adapter";
import { PurchaseData } from "../../adapterInterfaces";
import { SECOND } from "../constants";
import { CountedType } from "../interfaces";
import { exchanger } from "./exchanger/exchanger";
import { setPricesForItems } from "./exchanger/exchanger_items";
import { isIrreversibleGood, packGoodsInArray, receiveGoods, saveStorageSafely, sumGooods } from "./exchanger/exchangerFunctions";
import { loaderContainer } from "../view/loaderContainer";
import { localization } from "./localization";
import { menus } from "../view/menus/menus";
import { RECEIVE_WINDOW_NAME } from "../view/menus/menusList";
import { notifications } from "../view/notifications";
import { storage } from "./storages/storage";
import { DELIVERED_PURCHASES_STORAGE_KEY } from "./storages/storageItems";
import { LazyModule } from "./LazyModule";

export class Purchases extends LazyModule {
    private activePurchasesPromise: Promise<Array<PurchaseData>> | null = null;

    constructor() {
        super();
        this.loadPurchases();
        this.init();
    }

    protected _init(): Promise<any> {
        return adapter.init()
            .then(() => this.initCatalog());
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

    // Gives goods for purchases left from earlier sessions and consumes them.
    // Never rejects: errors are logged and shown to the player here.
    public receiveAndConsumePurchases(): Promise<void> {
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
                if(!purchases || !purchases.length)return [];
                return this.closePurchases(purchases);
            })
            .then((goods: Array<CountedType>) => {
                loaderContainer.hide();
                // Empty when every purchase was already given in an earlier session
                if(goods.length)menus.open(RECEIVE_WINDOW_NAME, { goods });
            })
            .catch((error: any) => {
                loaderContainer.hide();
                console.error("receiveAndConsumePurchases error", error);
                this.showErrorWindow("purchase_failed");
            });
    }

    public sumGoodsForPurchases(purchases: Array<PurchaseData>): Array<CountedType> {
        return exchanger.sumGoodsForItems(purchases.map((purchase: PurchaseData) => purchase.productID));
    }

    // Closes every purchase independently, so one broken purchase does not block the rest.
    // Returns the goods given by this call. Rejects only if nothing could be closed.
    public async closePurchases(purchases: Array<PurchaseData> | PurchaseData): Promise<Array<CountedType>> {
        if(!Array.isArray(purchases))purchases = [purchases];

        const given: Array<CountedType> = [];
        let lastError: any = null;

        for(const purchase of purchases) {
            try {
                given.push(...await this.closePurchase(purchase, exchanger.getGoodsForItem(purchase.productID)));
            } catch(err) {
                console.error("close purchase error", purchase, err);
                lastError = err;
            }
        }

        if(lastError !== null && !given.length)return Promise.reject(lastError);
        return sumGooods(given);
    }

    // Gives the goods of one purchase exactly once, then consumes it on the platform.
    // The purchase token is stored as "delivered" in the same local save as the goods,
    // so a failed consume or a restart can never give the same purchase twice.
    // A failed consume is not an error for the player: the goods are already theirs,
    // and consumption is retried the next time this purchase is closed.
    // Returns the goods given by THIS call (empty if they were given earlier).
    public async closePurchase(purchase: PurchaseData, goods: Array<CountedType> | CountedType): Promise<Array<CountedType>> {
        const token: string = purchase?.purchaseToken;
        if(!token)return Promise.reject("purchase token is missing");

        const goodsToGive: Array<CountedType> = packGoodsInArray(goods)
            .filter((good: CountedType) => !isIrreversibleGood(good) && good.count > 0);
        // Never consume a paid purchase that gives nothing: leave it for a later fix
        if(!goodsToGive.length)return Promise.reject("no goods for product " + purchase.productID);

        let given: Array<CountedType> = [];
        if(!this.isDelivered(token)) {
            receiveGoods(goodsToGive);
            storage.add(DELIVERED_PURCHASES_STORAGE_KEY, token);
            saveStorageSafely();
            given = goodsToGive;
        }

        try {
            await adapter.purchase.consumePurchase(token);
            this.forgetDelivered(token);
            saveStorageSafely();
        } catch(err) {
            console.error("consume purchase error, will retry later", token, err);
        }

        return given;
    }

    private isDelivered(token: string): boolean {
        const tokens: any = storage.get(DELIVERED_PURCHASES_STORAGE_KEY);
        return Array.isArray(tokens) && tokens.includes(token);
    }

    private forgetDelivered(token: string): void {
        const tokens: any = storage.get(DELIVERED_PURCHASES_STORAGE_KEY);
        if(!Array.isArray(tokens))return;
        storage.set(DELIVERED_PURCHASES_STORAGE_KEY, tokens.filter((t: string) => t !== token));
    }

    public getCatalog(): Promise<any> {
        return adapter.purchase.getCatalog();
    }

    private showErrorWindow(error: any): void {
        notifications.add({
            title: localization.get(error) || localization.get("error"),
            duration: SECOND * 2
        });
    }
};

export const purchases: Purchases = new Purchases();