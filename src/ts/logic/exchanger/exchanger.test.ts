import { beforeEach, describe, expect, test, vi } from "vitest";

// In-memory doubles for the platform adapter, storage, coins, ads and UI.
const state = vi.hoisted(() => ({
    coins: 0,
    stats: {} as Record<string, any>,
    buy: null as any,
    consume: null as any,
    // Purchases calls getPurchases() at import time, before beforeEach runs
    getPurchases: (() => Promise.resolve([])) as any,
    showReward: null as any,
    remoteSave: null as any,
    loaderVisible: false,
}));

vi.mock("../../../adapter", () => ({
    default: {
        init: () => Promise.resolve(),
        purchase: {
            isAvailable: () => true,
            buy: (id: string) => state.buy(id),
            consumePurchase: (token: string) => state.consume(token),
            getPurchases: () => state.getPurchases(),
            getCatalog: () => Promise.resolve(null),
        },
        advertising: { isRewardedAvailableNow: () => true },
        player: { getId: () => "player" },
    }
}));
vi.mock("../../view/ui/TypedCurrencyCounter", () => ({
    COINS_CURRENCY_TYPE: "coins", MONEY_CURRENCY_TYPE: "money", REWARD_CURRENCY_TYPE: "reward"
}));
vi.mock("../ads", () => ({ ads: { showReward: () => state.showReward() } }));
vi.mock("../coins", () => ({
    coins: {
        has: (n: number) => state.coins >= n,
        add: (n: number) => { state.coins += n; },
        subtract: (n: number) => { state.coins -= n; },
    }
}));
vi.mock("../storages/storage", () => ({
    storage: {
        get: (k: string) => structuredClone(state.stats[k]),
        set: (k: string, v: any) => { if(k in state.stats)state.stats[k] = structuredClone(v); },
        isEnough: (k: string, v: number) => k in state.stats && state.stats[k] >= v,
        add: (k: string, v: any) => {
            if(!(k in state.stats))return;
            if(Array.isArray(state.stats[k]))state.stats[k].push(v);
            else state.stats[k] += v;
        },
        localSave: () => {},
        save: () => state.remoteSave(),
    }
}));
vi.mock("../../view/coinsPanel", () => ({ coinsPanel: { update: () => {} } }));
vi.mock("../../view/loaderContainer", () => ({
    loaderContainer: {
        show: () => { state.loaderVisible = true; },
        hide: () => { state.loaderVisible = false; },
    }
}));
vi.mock("../localization", () => ({ localization: { get: (k: string) => k } }));
vi.mock("../../view/notifications", () => ({ notifications: { add: () => {} } }));
vi.mock("../../view/audio/sound", () => ({ sound: { play: () => {} } }));
vi.mock("../../view/menus/menus", () => ({ menus: { open: vi.fn() } }));
vi.mock("../../view/menus/menusList", () => ({ RECEIVE_WINDOW_NAME: "receive" }));

import { exchanger } from "./exchanger";
import { COINS_SMALL_ITEM_ID, EXCHANGER_ITEMS } from "./exchanger_items";
import { packGoodsInArray, substractGoods, sumGooods } from "./exchangerFunctions";
import { purchases } from "../purchases";
import { DELIVERED_PURCHASES_STORAGE_KEY } from "../storages/storageItems";
import { menus } from "../../view/menus/menus";

// coins_small: 1000 coins for real money
const SMALL_PACK: number = 1000;

let tokenCounter: number = 0;

beforeEach(() => {
    state.coins = 0;
    state.stats = { gems: 0, [DELIVERED_PURCHASES_STORAGE_KEY]: [] };
    state.buy = (id: string) => Promise.resolve({ productID: id, purchaseToken: "t" + (++tokenCounter) });
    state.consume = () => Promise.resolve();
    state.getPurchases = () => Promise.resolve([]);
    state.showReward = () => Promise.resolve();
    state.remoteSave = () => Promise.resolve();
    state.loaderVisible = false;
    vi.mocked(menus.open).mockClear();
});

describe("exchange for real money", () => {
    test("gives the goods exactly once and consumes the purchase", async () => {
        const consume = vi.fn(() => Promise.resolve());
        state.consume = consume;

        await exchanger.exchangeByItem(COINS_SMALL_ITEM_ID, false);

        expect(state.coins).toBe(SMALL_PACK);
        expect(consume).toHaveBeenCalledTimes(1);
        expect(state.stats[DELIVERED_PURCHASES_STORAGE_KEY]).toEqual([]);
        expect(state.loaderVisible).toBe(false);
    });

    test("gives nothing until the payment succeeds", async () => {
        let coinsDuringPayment: number = -1;
        state.buy = (id: string) => {
            coinsDuringPayment = state.coins;
            return Promise.resolve({ productID: id, purchaseToken: "t" + (++tokenCounter) });
        };

        await exchanger.exchangeByItem(COINS_SMALL_ITEM_ID, false);

        expect(coinsDuringPayment).toBe(0);
    });

    test("a cancelled payment keeps the original error and hides the loader", async () => {
        state.buy = () => Promise.reject("payment cancelled");

        await expect(exchanger.exchangeByItem(COINS_SMALL_ITEM_ID, false)).rejects.toBe("payment cancelled");

        expect(state.coins).toBe(0);
        expect(state.loaderVisible).toBe(false);
        expect(exchanger.isBusy()).toBe(false);
    });

    test("a failed consume keeps the goods and remembers the purchase as delivered", async () => {
        state.buy = (id: string) => Promise.resolve({ productID: id, purchaseToken: "pending" });
        state.consume = () => Promise.reject("consume failed");

        await exchanger.exchangeByItem(COINS_SMALL_ITEM_ID, false);

        expect(state.coins).toBe(SMALL_PACK);
        expect(state.stats[DELIVERED_PURCHASES_STORAGE_KEY]).toEqual([ "pending" ]);
    });

    test("a failed remote save does not break the exchange or give goods twice", async () => {
        state.remoteSave = () => Promise.reject("network");

        await exchanger.exchangeByItem(COINS_SMALL_ITEM_ID, false);

        expect(state.coins).toBe(SMALL_PACK);
    });

    test("opens the receive window only after success", async () => {
        await exchanger.exchangeByItem(COINS_SMALL_ITEM_ID, true);
        expect(menus.open).toHaveBeenCalledTimes(1);

        state.buy = () => Promise.reject("payment cancelled");
        await exchanger.exchangeByItem(COINS_SMALL_ITEM_ID, true).catch(() => {});
        expect(menus.open).toHaveBeenCalledTimes(1);
    });
});

describe("closing purchases on start", () => {
    test("a purchase delivered in an earlier session is consumed but not given again", async () => {
        state.stats[DELIVERED_PURCHASES_STORAGE_KEY] = [ "old" ];
        const consume = vi.fn(() => Promise.resolve());
        state.consume = consume;

        const given = await purchases.closePurchases([ { productID: COINS_SMALL_ITEM_ID, purchaseToken: "old" } ]);

        expect(given).toEqual([]);
        expect(state.coins).toBe(0);
        expect(consume).toHaveBeenCalledWith("old");
        expect(state.stats[DELIVERED_PURCHASES_STORAGE_KEY]).toEqual([]);
    });

    test("the same purchase closed twice is given once", async () => {
        state.consume = () => Promise.reject("consume failed");
        const purchase = { productID: COINS_SMALL_ITEM_ID, purchaseToken: "twice" };

        await purchases.closePurchases([ purchase ]);
        await purchases.closePurchases([ purchase ]);

        expect(state.coins).toBe(SMALL_PACK);
    });

    test("an unknown product is not consumed and does not block other purchases", async () => {
        const consume = vi.fn(() => Promise.resolve());
        state.consume = consume;
        vi.spyOn(console, "error").mockImplementation(() => {});

        const given = await purchases.closePurchases([
            { productID: "unknown", purchaseToken: "u1" },
            { productID: COINS_SMALL_ITEM_ID, purchaseToken: "k1" }
        ]);

        expect(given).toEqual([ { type: "coins", count: SMALL_PACK } ]);
        expect(consume).toHaveBeenCalledTimes(1);
        expect(consume).toHaveBeenCalledWith("k1");
        vi.mocked(console.error).mockRestore();
    });

    test("receiveAndConsumePurchases never rejects", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        state.getPurchases = () => Promise.resolve([ { productID: "unknown", purchaseToken: "u2" } ]);
        purchases.loadPurchases(true);

        await expect(purchases.receiveAndConsumePurchases()).resolves.toBeUndefined();
        expect(state.loaderVisible).toBe(false);
        vi.mocked(console.error).mockRestore();
    });
});

describe("exchange for in-game goods", () => {
    test("takes the price and gives the goods", async () => {
        state.coins = 30;

        await exchanger.exchange({ from: { type: "coins", count: 30 }, to: { type: "gems", count: 2 }, showReceiveWindow: false });

        expect(state.coins).toBe(0);
        expect(state.stats.gems).toBe(2);
    });

    test("rejects when the price cannot be paid and changes nothing", async () => {
        state.coins = 5;

        await expect(exchanger.exchange({ from: { type: "coins", count: 30 }, to: { type: "gems", count: 2 }, showReceiveWindow: false }))
            .rejects.toBe("Not enough goods");

        expect(state.coins).toBe(5);
        expect(state.stats.gems).toBe(0);
    });

    test("a failed ad gives back the coins taken before it", async () => {
        state.coins = 10;
        state.showReward = () => Promise.reject("ad failed");

        await expect(exchanger.exchange({
            // the ad is listed first on purpose: reversible goods must still be taken first
            from: [ { type: "reward", count: 1 }, { type: "coins", count: 10 } ],
            to: { type: "gems", count: 1 },
            showReceiveWindow: false
        })).rejects.toBe("ad failed");

        expect(state.coins).toBe(10);
        expect(state.stats.gems).toBe(0);
        expect(state.loaderVisible).toBe(false);
    });

    test("coins are taken before the ad is shown", async () => {
        state.coins = 10;
        let coinsDuringAd: number = -1;
        state.showReward = () => { coinsDuringAd = state.coins; return Promise.resolve(); };

        await exchanger.exchange({
            from: [ { type: "reward", count: 1 }, { type: "coins", count: 10 } ],
            to: { type: "gems", count: 1 },
            showReceiveWindow: false
        });

        expect(coinsDuringAd).toBe(0);
        expect(state.stats.gems).toBe(1);
    });

    test("rejects an exchange that gives nothing", async () => {
        state.coins = 10;
        await expect(exchanger.exchange({ from: { type: "coins", count: 10 }, to: [], showReceiveWindow: false }))
            .rejects.toBe("Nothing to receive");
        expect(state.coins).toBe(10);
    });

    test("a second exchange while one is running is rejected", async () => {
        let finishPayment: (value: any) => void = () => {};
        state.buy = (id: string) => new Promise((resolve) => {
            finishPayment = () => resolve({ productID: id, purchaseToken: "t" + (++tokenCounter) });
        });

        const first: Promise<void> = exchanger.exchangeByItem(COINS_SMALL_ITEM_ID, false);
        await expect(exchanger.exchangeByItem(COINS_SMALL_ITEM_ID, false)).rejects.toBe("Exchange is already in progress");

        finishPayment(null);
        await first;
        expect(state.coins).toBe(SMALL_PACK);
        expect(exchanger.isBusy()).toBe(false);
    });
});

describe("goods helpers do not mutate their input", () => {
    test("packGoodsInArray / sumGooods", () => {
        const prize = [ { type: "coins", count: 5 }, { type: "coins", count: 5 } ];

        expect(packGoodsInArray(prize)).toEqual([ { type: "coins", count: 10 } ]);
        expect(sumGooods(prize)).toEqual([ { type: "coins", count: 10 } ]);
        expect(prize).toEqual([ { type: "coins", count: 5 }, { type: "coins", count: 5 } ]);
    });

    test("substractGoods", () => {
        const goods = [ { type: "coins", count: 10 } ];

        expect(substractGoods(goods, [ { type: "coins", count: 3 } ])).toEqual([ { type: "coins", count: 7 } ]);
        expect(goods[0].count).toBe(10);
    });

    test("getItemData returns a copy and keeps array prices as arrays", () => {
        EXCHANGER_ITEMS.push({ id: "test_array_price", price: [ { type: "coins", count: 1 } ], goods: { type: "gems", count: 1 } });
        try {
            const data: any = exchanger.getItemData("test_array_price");
            expect(Array.isArray(data.price)).toBe(true);

            data.price[0].count = 999;
            data.goods[0].count = 999;
            const original = EXCHANGER_ITEMS[EXCHANGER_ITEMS.length - 1] as any;
            expect(original.price[0].count).toBe(1);
            expect(original.goods.count).toBe(1);
        } finally {
            EXCHANGER_ITEMS.pop();
        }
    });
});
