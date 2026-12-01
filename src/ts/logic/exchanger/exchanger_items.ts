import { CatalogItem } from "../../../adapterInterfaces";
import { HOUR } from "../../constants";
import { CountedType } from "../../interfaces";
import { COINS_CURRENCY_TYPE, MONEY_CURRENCY_TYPE } from "../../view/ui/TypedCurrencyCounter";

export interface ItemData {
    id: string;
    price: CountedType | Array<CountedType>;
    goods: CountedType | Array<CountedType>;
    weight?: number;
    discount?: number;
    image?: {
        texture: string;
        frame?: string;
    },
    fitType?: string;
    maxHeightRatio?: number;
};

export const COINS_SMALL_ITEM_ID: string = "coins_small";
export const COINS_MEDIUM_ITEM_ID: string = "coins_medium";
export const COINS_LARGE_ITEM_ID: string = "coins_large";

export const COINS_FREE_ITEM_ID: string = "coins_free";

export const EXCHANGER_ITEMS: Array<ItemData> = [
    {
        id: COINS_FREE_ITEM_ID,
        price: {
            count: HOUR * 6,
            type: "time"
        },
        goods: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 50
            }
        ],
        image: {
            texture: "shop",
            frame: "coins_free"
        },
        weight: 1,
        maxHeightRatio: .33
    },
    {
        id: COINS_SMALL_ITEM_ID,
        price: {
            count: 49,
            type: MONEY_CURRENCY_TYPE
        },
        goods: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 1000
            }
        ],
        weight: 1,
        image: {
            texture: "shop",
            frame: "coins_small"
        },
        maxHeightRatio: .33
    },
    {
        id: COINS_MEDIUM_ITEM_ID,
        price: {
            count: 199,
            type: MONEY_CURRENCY_TYPE
        },
        goods: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 5000
            }
        ],
        weight: 1,
        image: {
            texture: "shop",
            frame: "coins_medium"
        },
        maxHeightRatio: .33,
        discount: 20
    },
    {
        id: COINS_LARGE_ITEM_ID,
        price: {
            count: 499,
            type: MONEY_CURRENCY_TYPE
        },
        goods: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 15000
            }
        ],
        weight: 1,
        image: {
            texture: "shop",
            frame: "coins_large"
        },
        maxHeightRatio: .33,
        discount: 32
    }
];

export function setPricesForItems(catalog: any): void {
    if(!catalog)return;
    
    const items: Array<ItemData> = EXCHANGER_ITEMS;

    Object.keys(catalog).forEach((id: string) => {
        const item: CatalogItem = catalog[id];
        const itemData: ItemData | undefined = items.find((i: ItemData) => i.id === id);
        if(!itemData)return;
        itemData.price = {
            type: MONEY_CURRENCY_TYPE,
            count: Number(item.price)
        };
    });
}