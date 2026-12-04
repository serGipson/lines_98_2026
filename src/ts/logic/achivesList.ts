import { uniqueArray } from "../helpingFunctiouns";
import { Achive } from "../interfaces";
import { COINS_CURRENCY_TYPE } from "./currencies";
import { storage } from "./storages/storage";
import { ACHIVES_STORAGE_KEY, BEST_SCORE_STORAGE_KEY, GAIN_COINS_STORAGE_KEY, SPEND_COINS_STORAGE_KEY } from "./storages/storageItems";

export const ACHIVES_LIST: Record<string, Achive> = {
    "score_100": {
        target: 100,
        getProgress: () => {
            return storage.get(BEST_SCORE_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 10
            }
        ],
        icon: "goblet"
    },
    "score_1000": {
        target: 1000,
        getProgress: () => {
            return storage.get(BEST_SCORE_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 25
            }
        ],
        icon: "goblet"
    },
    "score_10000": {
        target: 10000,
        getProgress: () => {
            return storage.get(BEST_SCORE_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 50
            }
        ],
        icon: "goblet"
    },
    "score_100000": {
        target: 100000,
        getProgress: () => {
            return storage.get(BEST_SCORE_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 100
            }
        ],
        icon: "goblet"
    },
    "score_1000000": {
        target: 1000000,
        getProgress: () => {
            return storage.get(BEST_SCORE_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 250
            }
        ],
        icon: "goblet"
    },

    "gain_coins_100": {
        target: 100,
        getProgress: () => {
            return storage.get(GAIN_COINS_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 10
            }
        ],
        icon: "coins_gain"
    },
    "gain_coins_1000": {
        target: 1000,
        getProgress: () => {
            return storage.get(GAIN_COINS_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 25
            }
        ],
        icon: "coins_gain"
    },
    "gain_coins_10000": {
        target: 10000,
        getProgress: () => {
            return storage.get(GAIN_COINS_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 50
            }
        ],
        icon: "coins_gain"
    },
    "gain_coins_100000": {
        target: 100000,
        getProgress: () => {
            return storage.get(GAIN_COINS_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 100
            }
        ],
        icon: "coins_gain"
    },
    "gain_coins_1000000": {
        target: 1000000,
        getProgress: () => {
            return storage.get(GAIN_COINS_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 300
            }
        ],
        icon: "coins_gain"
    },

    "spend_coins_100": {
        target: 100,
        getProgress: () => {
            return storage.get(SPEND_COINS_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 10
            }
        ],
        icon: "coins_lose"
    },
    "spend_coins_1000": {
        target: 1000,
        getProgress: () => {
            return storage.get(SPEND_COINS_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 25
            }
        ],
        icon: "coins_lose"
    },
    "spend_coins_10000": {
        target: 10000,
        getProgress: () => {
            return storage.get(SPEND_COINS_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 50
            }
        ],
        icon: "coins_lose"
    },
    "spend_coins_100000": {
        target: 100000,
        getProgress: () => {
            return storage.get(SPEND_COINS_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 100
            }
        ],
        icon: "coins_lose"
    },
    "spend_coins_1000000": {
        target: 1000000,
        getProgress: () => {
            return storage.get(SPEND_COINS_STORAGE_KEY);  
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 300
            }
        ],
        icon: "coins_lose"
    },

    "music_off": {
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 10
            }
        ],
        icon: "soun_off"
    },
    "levels_seria_10": {
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 100
            }
        ],
        icon: "fire"
    },
    "days_10": {
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 100
            },
            {
                type: COINS_CURRENCY_TYPE,
                count: 100
            }
        ],
        icon: "calendar"
    },
    "days_seria_7": {
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 100
            }
        ],
        icon: "schedule"
    },


    "all_achives": {
        getTarget: () => {
            return getAllAchivesCount() - 1;
        },
        getProgress: () => {
            return getCompletedAchivesCount();
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 1000
            }
        ],
        icon: "crown"
    }
};

function getAllAchivesCount(): number {
    return Object.keys(ACHIVES_LIST).length;
};

function getCompletedAchivesCount(): number {
    return uniqueArray(storage.get(ACHIVES_STORAGE_KEY).filter((achiveKey: string) => !!ACHIVES_LIST[achiveKey])).length;
};