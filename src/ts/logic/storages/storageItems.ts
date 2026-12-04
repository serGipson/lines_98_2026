import { ARRAY_TYPE, NUMBER_TYPE, OBJECT_TYPE, STRING_TYPE } from "./constants";

export const USER_ID_STORAGE_KEY: string = "user_id";
export const FIRST_START_STORAGE_KEY: string = "first_start";
export const LAST_START_STORAGE_KEY: string = "last_start";
export const TIME_IN_GAME_STORAGE_KEY: string = "time_in_game";

export const MUSIC_VOLUME_STORAGE_KEY: string = "music_volume";
export const SOUND_VOLUME_STORAGE_KEY: string = "sound_volume";

export const LEVEL_PROGRESS_STORAGE_KEY: string = "level_progress";
/** The best score of a game (the "best" leaderboard). */
export const BEST_SCORE_STORAGE_KEY: string = "best_score";
/** The scores of all finished games added up (the "total" leaderboard). */
export const TOTAL_SCORE_STORAGE_KEY: string = "total_score";
/** The most balls collected in one move, over all games. */
export const MOST_BALLS_PER_MOVE_STORAGE_KEY: string = "most_balls_per_move";

/** The avatar the player chose (a frame of the "avatars" spritesheet); "" = none chosen. */
export const PLAYER_AVATAR_STORAGE_KEY: string = "player_avatar";

export const ACHIVES_STORAGE_KEY: string = "achives";
export const REACHED_ACHIVES_STORAGE_KEY: string = "reached_achives";
export const SHOWN_ACHIVES_STORAGE_KEY: string = "shown_achives";

export const SPEND_COINS_STORAGE_KEY: string = "spend_coins";
export const GAIN_COINS_STORAGE_KEY: string = "gain_coins";

export const DAYS_HISTORY_STORAGE_KEY: string = "days_history";

// Tokens of platform purchases whose goods were already given but which are not consumed yet.
// Guards against giving the same purchase twice when consumption fails or the game restarts.
export const DELIVERED_PURCHASES_STORAGE_KEY: string = "delivered_purchases";

/**
 * Keys that were renamed: the new key -> its old name. A save that has only the old key is read
 * into the new one; only the new key is written from then on.
 */
export const RENAMED_STORAGE_KEYS: Record<string, string> = {
    [BEST_SCORE_STORAGE_KEY]: "score"
};

export const STORAGE_ITEMS: any = {
    [USER_ID_STORAGE_KEY]: {type: STRING_TYPE, value: ""},
    [FIRST_START_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},
    [LAST_START_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},
    [TIME_IN_GAME_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},

    [MUSIC_VOLUME_STORAGE_KEY]: {type: NUMBER_TYPE, value: 1},
    [SOUND_VOLUME_STORAGE_KEY]: {type: NUMBER_TYPE, value: 1},

    [LEVEL_PROGRESS_STORAGE_KEY]: {type: OBJECT_TYPE, value: {}},
    [BEST_SCORE_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},
    [TOTAL_SCORE_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},
    [MOST_BALLS_PER_MOVE_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},

    [PLAYER_AVATAR_STORAGE_KEY]: {type: STRING_TYPE, value: ""},

    [ACHIVES_STORAGE_KEY]: {type: ARRAY_TYPE, value: []},
    [REACHED_ACHIVES_STORAGE_KEY]: {type: ARRAY_TYPE, value: []},
    [SHOWN_ACHIVES_STORAGE_KEY]: {type: ARRAY_TYPE, value: []},

    [SPEND_COINS_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},
    [GAIN_COINS_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},

    [DAYS_HISTORY_STORAGE_KEY]: {type: ARRAY_TYPE, value: []},

    [DELIVERED_PURCHASES_STORAGE_KEY]: {type: ARRAY_TYPE, value: []}
};