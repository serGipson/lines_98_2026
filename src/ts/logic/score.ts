import adapter from "../../adapter";
import { MAIN_LEADERBOARD_ID } from "../constants";
import { storage } from "./storages/storage";
import { SCORE_STORAGE_KEY } from "./storages/storageItems";

export interface ScoreResult {
    /** The best score after this game. */
    best: number;
    /** True when this game beat the previous best. */
    isRecord: boolean;
}

/** The best score of all games (also what the leaderboard shows). */
export function getBestScore(): number {
    return Number(storage.get(SCORE_STORAGE_KEY)) || 0;
}

/** Records the score of a finished game: a new best is saved and sent to the leaderboard. */
export function submitScore(score: number): ScoreResult {
    const best: number = getBestScore();
    if(score <= best)return { best, isRecord: false };

    storage.set(SCORE_STORAGE_KEY, score);
    storage.save();
    adapter.leaderboards.setScore(MAIN_LEADERBOARD_ID, score)
        .catch(() => {});
    return { best: score, isRecord: true };
}
