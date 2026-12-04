import { BEST_SCORE_LEADERBOARD_ID } from "../constants";
import { BEST_SCORE_STORAGE_KEY, TOTAL_SCORE_STORAGE_KEY } from "./storages/storageItems";

/** A leaderboard of the game: where the player's value is kept and how a finished game changes it. */
export interface LeaderboardDefinition {
    /** Leaderboard id on the platforms (it must exist there under this name). */
    id: string;
    /** Text key of its tab in the leaderboard window. */
    titleKey: string;
    /** Where the player's own value is kept. */
    storageKey: string;
    /** The value after a finished game with this score, from the value before it. */
    afterGame(value: number, score: number): number;
}

export const TOTAL_SCORE_LEADERBOARD_ID: string = "total";

/**
 * Every leaderboard, in the order of the window's tabs; the first one opens by default.
 * A new leaderboard is one more entry here (plus its storage key and tab text).
 */
export const LEADERBOARDS: ReadonlyArray<LeaderboardDefinition> = [
    {
        id: TOTAL_SCORE_LEADERBOARD_ID,
        titleKey: "leaderboard_total",
        storageKey: TOTAL_SCORE_STORAGE_KEY,
        afterGame: (value: number, score: number): number => value + score
    },
    {
        // The best score keeps the main leaderboard, which players already have entries in.
        id: BEST_SCORE_LEADERBOARD_ID,
        titleKey: "leaderboard_best",
        storageKey: BEST_SCORE_STORAGE_KEY,
        afterGame: (value: number, score: number): number => Math.max(value, score)
    }
];
