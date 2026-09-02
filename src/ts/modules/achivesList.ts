import { uniqueArray } from "../helpingFunctiouns";
import { Achive } from "../interfaces";
import { AUTO_COLLECT_CURRENCY_TYPE, COINS_CURRENCY_TYPE, EXTRA_BUBBLES_CURRENCY_TYPE, HEARTS_CURRENCY_TYPE, HINT_CURRENCY_TYPE } from "../ui/TypedCurrencyCounter";
import { ACHIVES_STORAGE_KEY, GAIN_COINS_STORAGE_KEY, LEVEL_STORAGE_KEY, SCORE_STORAGE_KEY, SPEND_COINS_STORAGE_KEY, storage } from "./storages/storage";

export const ACHIVES_LIST: Record<string, Achive> = {
    "level_1": {
        target: 1,
        getProgress: () => {
            return storage.get(LEVEL_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 10
            },
            {
                type: HEARTS_CURRENCY_TYPE,
                count: 1
            }
        ],
        icon: "star"
    },
    "level_10": {
        target: 10,
        getProgress: () => {
            return storage.get(LEVEL_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 50
            }
        ],
        icon: "star"
    },
    "level_100": {
        target: 100,
        getProgress: () => {
            return storage.get(LEVEL_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 150
            },
            {
                type: EXTRA_BUBBLES_CURRENCY_TYPE,
                count: 1
            }
        ],
        icon: "star"
    },
    "level_1000": {
        target: 1000,
        getProgress: () => {
            return storage.get(LEVEL_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 500
            },
            {
                type: EXTRA_BUBBLES_CURRENCY_TYPE,
                count: 1
            },
            {
                type: HINT_CURRENCY_TYPE,
                count: 1
            },
            {
                type: AUTO_COLLECT_CURRENCY_TYPE,
                count: 1
            }
        ],
        icon: "star"
    },
    "level_10000": {
        target: 10000,
        getProgress: () => {
            return storage.get(LEVEL_STORAGE_KEY);
        },
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 1500
            },
            {
                type: HEARTS_CURRENCY_TYPE,
                count: 5
            },
            {
                type: EXTRA_BUBBLES_CURRENCY_TYPE,
                count: 3
            },
            {
                type: HINT_CURRENCY_TYPE,
                count: 3
            },
            {
                type: AUTO_COLLECT_CURRENCY_TYPE,
                count: 3
            }
        ],
        icon: "star"
    },

    "score_100": {
        target: 100,
        getProgress: () => {
            return storage.get(SCORE_STORAGE_KEY);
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
            return storage.get(SCORE_STORAGE_KEY);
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
            return storage.get(SCORE_STORAGE_KEY);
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
            return storage.get(SCORE_STORAGE_KEY);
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
            return storage.get(SCORE_STORAGE_KEY);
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
                type: HEARTS_CURRENCY_TYPE,
                count: 1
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
                type: EXTRA_BUBBLES_CURRENCY_TYPE,
                count: 1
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
                type: HINT_CURRENCY_TYPE,
                count: 1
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
                type: AUTO_COLLECT_CURRENCY_TYPE,
                count: 1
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
                type: EXTRA_BUBBLES_CURRENCY_TYPE,
                count: 1
            },
            {
                type: HINT_CURRENCY_TYPE,
                count: 1
            },
            {
                type: AUTO_COLLECT_CURRENCY_TYPE,
                count: 1
            }
        ],
        icon: "coins_lose"
    },

    "only_auto_collect": {
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 25
            }
        ],
        icon: "lazy"
    },
    "use_all_boosters": {
        prize: [
            {
                type: EXTRA_BUBBLES_CURRENCY_TYPE,
                count: 1
            }
        ],
        icon: "present"
    },
    "no_one_correct_move": {
        prize: [
            {
                type: HEARTS_CURRENCY_TYPE,
                count: 1
            }
        ],
        icon: "stone"
    },
    "extra_continue": {
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 25
            }
        ],
        icon: "heart_pink"
    },
    "extra_lifes": {
        prize: [
            {
                type: HEARTS_CURRENCY_TYPE,
                count: 1
            }
        ],
        icon: "heart"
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
    "excellent_level": {
        prize: [
            {
                type: HINT_CURRENCY_TYPE,
                count: 1
            }
        ],
        icon: "darts"
    },
    "recursion": {
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 50
            }
        ],
        icon: "matryoshka"
    },
    "2x2": {
        prize: [
            {
                type: COINS_CURRENCY_TYPE,
                count: 50
            }
        ],
        icon: "puzzle"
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
                type: HEARTS_CURRENCY_TYPE,
                count: 1
            }
        ],
        icon: "calendar"
    },
    "days_seria_7": {
        prize: [
            {
                type: EXTRA_BUBBLES_CURRENCY_TYPE,
                count: 1
            },
            {
                type: HINT_CURRENCY_TYPE,
                count: 1
            },
            {
                type: AUTO_COLLECT_CURRENCY_TYPE,
                count: 1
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
            },
            {
                type: HEARTS_CURRENCY_TYPE,
                count: 5
            },
            {
                type: EXTRA_BUBBLES_CURRENCY_TYPE,
                count: 3
            },
            {
                type: HINT_CURRENCY_TYPE,
                count: 3
            },
            {
                type: AUTO_COLLECT_CURRENCY_TYPE,
                count: 3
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