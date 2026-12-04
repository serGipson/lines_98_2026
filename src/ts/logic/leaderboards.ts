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

/** Leaderboard ids on the platforms: the scores of all games added up, and the best score of a game. */
export const SUM_SCORE_LEADERBOARD_ID: string = "sum_score";
export const BEST_SCORE_LEADERBOARD_ID: string = "best_score";

/**
 * Every leaderboard, in the order of the window's tabs; the first one opens by default.
 * A new leaderboard is one more entry here (plus its storage key and tab text).
 */
export const LEADERBOARDS: ReadonlyArray<LeaderboardDefinition> = [
    {
        id: SUM_SCORE_LEADERBOARD_ID,
        titleKey: "leaderboard_total",
        storageKey: TOTAL_SCORE_STORAGE_KEY,
        afterGame: (value: number, score: number): number => value + score
    },
    {
        id: BEST_SCORE_LEADERBOARD_ID,
        titleKey: "leaderboard_best",
        storageKey: BEST_SCORE_STORAGE_KEY,
        afterGame: (value: number, score: number): number => Math.max(value, score)
    }
];
