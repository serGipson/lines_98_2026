import adapter from "../../../adapter";
import { SECOND } from "../../constants";
import { CountedType, Empty } from "../../interfaces";
import { COINS_CURRENCY_TYPE, MONEY_CURRENCY_TYPE, REWARD_CURRENCY_TYPE } from "../../view/ui/TypedCurrencyCounter";
import { ads } from "../ads";
import { coins } from "../coins";
import { coinsPanel } from "../../view/coinsPanel";
import { localization } from "../localization";
import { notifications } from "../../view/notifications";
import { sound } from "../../view/audio/sound";
import { storage } from "../storages/storage";

export function hasGoods(goods: CountedType | Array<CountedType>): boolean {
    return packGoodsInArray(goods).every((good: CountedType) => {
        switch(good.type) {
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
};

export function takeGoods(goods: Array<CountedType> | CountedType, itemId?: string): Promise<any> {
    return Promise.all(packGoodsInArray(goods).map((good: CountedType) => {
        switch(good.type) {
            case REWARD_CURRENCY_TYPE:
                return ads.showReward();
            case COINS_CURRENCY_TYPE:
                return takeCoins(good.count);
            case MONEY_CURRENCY_TYPE:
                return payMoney(itemId);
            default:
                return takeStats(good);
        }
    }));
};

// The loader is owned by the caller (exchanger), so it is not toggled here.
function payMoney(itemId?: string): Promise<any> {
    if(!itemId)return Promise.reject("item id is required");
    if(!adapter.purchase.isAvailable())return Promise.reject("purchase is not available");
    return adapter.purchase.buy(itemId);
}

function takeCoins(count: number): Promise<any> {
    if(!coins.has(count))return Promise.reject("not enough coins");
    coins.subtract(count);
    return Promise.resolve();
};

function takeStats(data: CountedType): Promise<any> {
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
};

export function receiveGoods(goods: Array<CountedType> | CountedType): void {
    packGoodsInArray(goods).forEach((item: CountedType) => {
        switch(item.type) {
            case COINS_CURRENCY_TYPE:
                coins.add(item.count);
                break;
            case REWARD_CURRENCY_TYPE:
            case MONEY_CURRENCY_TYPE:
                break;
            default:
                storage.add(item.type, item.count);
                break;
        }
    });
};

// Saves locally right away (inside storage.save) and remotely in the background.
// A failed remote save must not break an exchange, so it is only logged.
export function saveStorageSafely(): void {
    try {
        storage.save().catch((err: any) => console.error("remote save error", err));
    } catch(err) {
        console.error("save error", err);
    }
};

// Goods that cannot be given back once taken (real money, a watched ad).
export function isIrreversibleGood(good: CountedType): boolean {
    return good.type === MONEY_CURRENCY_TYPE || good.type === REWARD_CURRENCY_TYPE;
};

// Returns a new array of new objects; the input is never mutated.
export function cloneGoods(goods: Array<CountedType> | CountedType): Array<CountedType> | CountedType {
    if(Array.isArray(goods))return goods.map((good: CountedType) => ({ ...good }));
    return { ...goods };
};

// Normalizes goods to an array with one entry per type. Returns new objects.
export function packGoodsInArray(goods: Array<CountedType> | CountedType): Array<CountedType> {
    if(!Array.isArray(goods))goods = [goods];
    return sumGooods(goods);
};

// Merges entries of the same type. Returns new objects; the input is never mutated.
export function sumGooods(goods: Array<CountedType>): Array<CountedType> {
    const summedGoods: Array<CountedType> = [];
    goods.forEach((good: CountedType) => {
        const existingGood: CountedType | Empty = summedGoods.find((g: CountedType) => g.type === good.type);
        if(existingGood) {
            existingGood.count += good.count;
        } else {
            summedGoods.push({ ...good });
        }
    });
    return summedGoods;
};

// Returns new objects; neither input is mutated.
export function substractGoods(goods: Array<CountedType>, substractedGoods: Array<CountedType>): Array<CountedType> {
    return goods.map((good: CountedType) => {
        const existingGood: CountedType | Empty = substractedGoods.find((g: CountedType) => g.type === good.type);
        return {
            ...good,
            count: existingGood ? good.count - existingGood.count : good.count
        };
    });
};
