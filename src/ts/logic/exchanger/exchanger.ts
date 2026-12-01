import { PurchaseData } from "../../../adapterInterfaces";
import { cloneObject } from "../../helpingFunctiouns";
import { CountedType, Empty } from "../../interfaces";
import { loaderContainer } from "../../view/loaderContainer";
import { menus } from "../../view/menus/menus";
import { RECEIVE_WINDOW_NAME } from "../../view/menus/menusList";
import { purchases } from "../purchases";
import { storage } from "../storages/storage";
import { EXCHANGER_ITEMS, ItemData } from "./exchanger_items";
import { hasGoods, packGoodsInArray, receiveGoods, sumGooods, takeGoods } from "./exchangerFunctions";

export interface ExchageData {
    from: Array<CountedType> | CountedType;
    to: Array<CountedType> | CountedType;
    showReceiveWindow: boolean;
    itemId?: string;
};

export class Exchanger {
    public getItemData(id: string): ItemData | Empty {
        const item: ItemData | Empty = EXCHANGER_ITEMS.find((item: ItemData) => item.id === id) || null;
        if(!item) {
            console.error("Item not found", id);
            return null;
        }
        const clone: ItemData = {
            ...item,
            price: {
                ...item.price
            },
            goods: packGoodsInArray(item.goods).map((good: CountedType) => {
                return {
                    ...good,
                };
            })
        };
        return clone;
    }

    public getItemPrice(itemId: string): Array<CountedType> | CountedType {
        const itemData: ItemData | Empty = this.getItemData(itemId);
        if(!itemData)return [];
        return cloneObject(itemData.price);
    }

    public canExchangeItem(itemId: string): boolean {
        const itemData: ItemData | Empty = this.getItemData(itemId);
        if(!itemData)return false;

        if(!hasGoods(itemData.price)) {
            return false;
        }
        return true;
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
        return packGoodsInArray(itemData.goods).map((good: CountedType) => {
            return {
                ...good,
            };
        });
    }

    public async exchange(data: ExchageData): Promise<any> {
        const { from, to, showReceiveWindow, itemId } = data;

        if(!hasGoods(from))return Promise.reject("Not enough goods");

        loaderContainer.show();

        receiveGoods(to);

        let purchase: PurchaseData | Empty = null;

        try {
            purchase = await this.takeAllOrNothing(from, itemId);
        } catch(err) {
            console.error("take all or nothing error", err);
            await takeGoods(to);
            loaderContainer.hide();
            return Promise.reject(err);
        }

        storage.save();

        try {
            if(purchase) await purchases.closePurchases([purchase]);
        } catch(err) {
            console.error("close purchase error", err);
            await receiveGoods(from);
            await takeGoods(to);
            storage.save();
            loaderContainer.hide();
            return Promise.reject(err);
        }

        loaderContainer.hide();

        if(showReceiveWindow)menus.open(RECEIVE_WINDOW_NAME, { goods: to, sound: { key: "buy", volume: .5 } });
    }

    public exchangeByItem(itemId: string, withReceiveWindow: boolean = true): Promise<any> {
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

    private async takeAllOrNothing(goods: Array<CountedType> | CountedType, itemId?: string): Promise<any> {
        goods = packGoodsInArray(goods);

        const payed: Array<CountedType> = [];
        let purchase: PurchaseData | Empty = null;

        try {
            for(const good of goods) {
                const result: Array<any> = await takeGoods(good, itemId);
                purchase = purchase || result[0];
                payed.push(good);
            }
        } catch(err) {
            receiveGoods(payed);
            return Promise.reject(err);
        }

        return purchase;
    }
};

export const exchanger: Exchanger = new Exchanger();