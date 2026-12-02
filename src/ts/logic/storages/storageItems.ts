import { ARRAY_TYPE, NUMBER_TYPE, OBJECT_TYPE, STRING_TYPE } from "./constants";

export const USER_ID_STORAGE_KEY: string = "user_id";
export const FIRST_START_STORAGE_KEY: string = "first_start";
export const LAST_START_STORAGE_KEY: string = "last_start";
export const TIME_IN_GAME_STORAGE_KEY: string = "time_in_game";

export const MUSIC_VOLUME_STORAGE_KEY: string = "music_volume";
export const SOUND_VOLUME_STORAGE_KEY: string = "sound_volume";

export const LEVEL_PROGRESS_STORAGE_KEY: string = "level_progress";
export const SCORE_STORAGE_KEY: string = "score";

export const ACHIVES_STORAGE_KEY: string = "achives";
export const REACHED_ACHIVES_STORAGE_KEY: string = "reached_achives";
export const SHOWN_ACHIVES_STORAGE_KEY: string = "shown_achives";

export const SPEND_COINS_STORAGE_KEY: string = "spend_coins";
export const GAIN_COINS_STORAGE_KEY: string = "gain_coins";

export const DAYS_HISTORY_STORAGE_KEY: string = "days_history";

// Tokens of platform purchases whose goods were already given but which are not consumed yet.
// Guards against giving the same purchase twice when consumption fails or the game restarts.
export const DELIVERED_PURCHASES_STORAGE_KEY: string = "delivered_purchases";

export const STORAGE_ITEMS: any = {
    [USER_ID_STORAGE_KEY]: {type: STRING_TYPE, value: ""},
    [FIRST_START_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},
    [LAST_START_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},
    [TIME_IN_GAME_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},

    [MUSIC_VOLUME_STORAGE_KEY]: {type: NUMBER_TYPE, value: 1},
    [SOUND_VOLUME_STORAGE_KEY]: {type: NUMBER_TYPE, value: 1},

    [LEVEL_PROGRESS_STORAGE_KEY]: {type: OBJECT_TYPE, value: {}},
    [SCORE_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},

    [ACHIVES_STORAGE_KEY]: {type: ARRAY_TYPE, value: []},
    [REACHED_ACHIVES_STORAGE_KEY]: {type: ARRAY_TYPE, value: []},
    [SHOWN_ACHIVES_STORAGE_KEY]: {type: ARRAY_TYPE, value: []},

    [SPEND_COINS_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},
    [GAIN_COINS_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},

    [DAYS_HISTORY_STORAGE_KEY]: {type: ARRAY_TYPE, value: []},

    [DELIVERED_PURCHASES_STORAGE_KEY]: {type: ARRAY_TYPE, value: []}
};