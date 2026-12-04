import { Achive } from "../interfaces";
import { COINS_CURRENCY_TYPE } from "./currencies";
import { storage } from "./storages/storage";
import { BEST_SCORE_STORAGE_KEY, MOST_BALLS_PER_MOVE_STORAGE_KEY } from "./storages/storageItems";

/** An achievement for a saved record (a number in storage) reaching `target`. */
function recordAchive(storageKey: string, icon: string, target: number, coins: number): Achive {
    return {
        target,
        getProgress: () => Number(storage.get(storageKey)) || 0,
        prize: [{ type: COINS_CURRENCY_TYPE, count: coins }],
        icon
    };
}

/** The best score of one game reaching `target` (texts: achive_[best_score_<target>]_...). */
function bestScoreAchive(target: number, coins: number): Achive {
    return recordAchive(BEST_SCORE_STORAGE_KEY, "goblet", target, coins);
}

/** `target` balls collected in one move (texts: achive_[balls_per_move_<target>]_...). */
function ballsPerMoveAchive(target: number, coins: number): Achive {
    return recordAchive(MOST_BALLS_PER_MOVE_STORAGE_KEY, "star", target, coins);
}

/** Collect a line made by the balls that grew after a move (reached by the game, see achives.reach). */
export const STRATEGIST_ACHIVE: string = "strategist";

export const ACHIVES_LIST: Record<string, Achive> = {
    "best_score_5": bestScoreAchive(5, 10),
    "best_score_50": bestScoreAchive(50, 25),
    "best_score_100": bestScoreAchive(100, 50),
    "best_score_200": bestScoreAchive(200, 100),
    "best_score_500": bestScoreAchive(500, 250),
    "best_score_1000": bestScoreAchive(1000, 500),
    "best_score_2000": bestScoreAchive(2000, 750),
    "best_score_3000": bestScoreAchive(3000, 1000),
    "best_score_6000": bestScoreAchive(6000, 2000),

    "balls_per_move_6": ballsPerMoveAchive(6, 20),
    "balls_per_move_7": ballsPerMoveAchive(7, 30),
    "balls_per_move_8": ballsPerMoveAchive(8, 40),
    "balls_per_move_9": ballsPerMoveAchive(9, 50),
    "balls_per_move_10": ballsPerMoveAchive(10, 75),
    "balls_per_move_11": ballsPerMoveAchive(11, 100),
    "balls_per_move_12": ballsPerMoveAchive(12, 150),
    "balls_per_move_13": ballsPerMoveAchive(13, 300),

    [STRATEGIST_ACHIVE]: {
        target: 1,
        prize: [{ type: COINS_CURRENCY_TYPE, count: 100 }],
        icon: "star"
    }
};
