import { CatalogItem } from "../../../adapterInterfaces";
import { HOUR } from "../../constants";
import { COINS_CURRENCY_TYPE, HEARTS_CURRENCY_TYPE, MONEY_CURRENCY_TYPE, REWARD_CURRENCY_TYPE } from "../../ui/TypedCurrencyCounter";
import { ItemData } from "../menus/shop/Item";
import { AUTO_COLLECT_STORAGE_KEY, EXTRA_BUBBLES_STORAGE_KEY, HINT_STORAGE_KEY } from "../storages/storage";

export const COINS_SMALL_ITEM_ID: string = "coins_small";
export const COINS_MEDIUM_ITEM_ID: string = "coins_medium";
export const COINS_LARGE_ITEM_ID: string = "coins_large";

export const PIGGY_ITEM_ID: string = "piggy";

export const EXTRA_BUBBLES_ITEM_ID: string = EXTRA_BUBBLES_STORAGE_KEY;
export const HINT_ITEM_ID: string = HINT_STORAGE_KEY;
export const AUTO_COLLECT_ITEM_ID: string = AUTO_COLLECT_STORAGE_KEY;

export const HEART_ITEM_ID: string = "heart";
export const HEART_5_ITEM_ID: string = HEART_ITEM_ID + "x5";

export const EXTRA_BUBBLES_5_ITEM_ID: string = EXTRA_BUBBLES_ITEM_ID + "x5";
export const HINT_5_ITEM_ID: string = HINT_ITEM_ID + "x5";
export const AUTO_COLLECT_5_ITEM_ID: string = AUTO_COLLECT_ITEM_ID + "x5";

export const BONUSES_SET_ITEM_ID: string = "bonuses_set";

export const BEGINNERS_SET_ITEM_ID: string = "beginners_set";
export const DEFAULT_SET_ITEM_ID: string = "default_set";

export const COINS_FREE_ITEM_ID: string = "coins_free";

export const SHOP_ITEMS: Array<ItemData> = [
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
        id: BEGINNERS_SET_ITEM_ID,
        price: {
            count: 49,
            type: MONEY_CURRENCY_TYPE
        },
        goods: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 500
            },
            {
                type: EXTRA_BUBBLES_STORAGE_KEY,
                count: 2
            },
            {
                type: HINT_STORAGE_KEY,
                count: 2
            },
            {
                type: AUTO_COLLECT_STORAGE_KEY,
                count: 2
            },
            {
                type: HEARTS_CURRENCY_TYPE,
                count: 5
            }
        ],
        weight: 3,
        discount: 50
    },
    {
        id: DEFAULT_SET_ITEM_ID,
        price: {
            count: 149,
            type: MONEY_CURRENCY_TYPE
        },
        goods: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 1500
            },
            {
                type: EXTRA_BUBBLES_STORAGE_KEY,
                count: 5
            },
            {
                type: HINT_STORAGE_KEY,
                count: 5
            },
            {
                type: AUTO_COLLECT_STORAGE_KEY,
                count: 5
            },
            {
                type: HEARTS_CURRENCY_TYPE,
                count: 10
            }
        ],
        weight: 3,
        discount: 15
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
    },
    {
        id: PIGGY_ITEM_ID,
        price: {
            count: 79,
            type: MONEY_CURRENCY_TYPE
        },
        goods: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 3000,

            }
        ],
        weight: 3,
        image: {
            texture: "shop",
            frame: "pig"
        },
    },
    {
        id: EXTRA_BUBBLES_ITEM_ID,
        price: {
            count: 67,
            type: COINS_CURRENCY_TYPE
        },
        goods: [
            {
                type: EXTRA_BUBBLES_STORAGE_KEY,
                count: 1
            }
        ],
        weight: 1
    },
    {
        id: EXTRA_BUBBLES_5_ITEM_ID,
        price: {
            count: 300,
            type: COINS_CURRENCY_TYPE
        },
        goods: [
            {
                type: EXTRA_BUBBLES_STORAGE_KEY,
                count: 5
            }
        ],
        weight: 1,
        discount: 10
    },
    {
        id: HINT_ITEM_ID,
        price: {
            count: 100,
            type: COINS_CURRENCY_TYPE
        },
        goods: [
            {
                type: HINT_STORAGE_KEY,
                count: 1
            }
        ],
        weight: 1
    },
    {
        id: HINT_5_ITEM_ID,
        price: {
            count: 450,
            type: COINS_CURRENCY_TYPE
        },
        goods: [
            {
                type: HINT_STORAGE_KEY,
                count: 5
            }
        ],
        weight: 1,
        discount: 10
    },
    {
        id: AUTO_COLLECT_ITEM_ID,
        price: {
            count: 167,
            type: COINS_CURRENCY_TYPE
        },
        goods: [
            {
                type: AUTO_COLLECT_STORAGE_KEY,
                count: 1
            }
        ],
        weight: 1
    },
    {
        id: AUTO_COLLECT_5_ITEM_ID,
        price: {
            count: 750,
            type: COINS_CURRENCY_TYPE
        },
        goods: [
            {
                type: AUTO_COLLECT_STORAGE_KEY,
                count: 5
            }
        ],
        weight: 1,
        discount: 10
    },
    {
        id: HEART_ITEM_ID,
        price: {
            count: 67,
            type: COINS_CURRENCY_TYPE
        },
        goods: [
            {
                type: HEARTS_CURRENCY_TYPE,
                count: 1
            }
        ],
        weight: 1
    },
    {
        id: HEART_5_ITEM_ID,
        price: {
            count: 300,
            type: COINS_CURRENCY_TYPE
        },
        goods: [
            {
                type: HEARTS_CURRENCY_TYPE,
                count: 5
            }
        ],
        weight: 1,
        discount: 10
    }
];

export function setPricesForItems(catalog: any): void {
    if(!catalog)return;
    
    const items: Array<ItemData> = SHOP_ITEMS;

    Object.keys(catalog).forEach((id: string) => {
        const item: CatalogItem = catalog[id];
        const itemData: ItemData | undefined = items.find((i: ItemData) => i.id === id);
        if(!itemData)return;
        itemData.price.count = Number(item.price);
    });
}