import adapter from "../../adapter";
import { LeaderboardDefinition, LEADERBOARDS } from "./leaderboards";
import { storage } from "./storages/storage";
import { BEST_SCORE_STORAGE_KEY, MOST_BALLS_PER_MOVE_STORAGE_KEY } from "./storages/storageItems";

export interface ScoreResult {
    /** The best score after this game. */
    best: number;
    /** True when this game beat the previous best. */
    isRecord: boolean;
}

/** The best score of all games (also what the "best" leaderboard shows). */
export function getBestScore(): number {
    return Number(storage.get(BEST_SCORE_STORAGE_KEY)) || 0;
}

/**
 * Records the score of a finished game (the end of a level): every leaderboard's value is
 * updated (the total grows, the best may be beaten), saved and sent to the platform.
 */
export function submitScore(score: number): ScoreResult {
    const best: number = getBestScore();
    let changed: boolean = false;

    LEADERBOARDS.forEach((leaderboard: LeaderboardDefinition) => {
        const value: number = Number(storage.get(leaderboard.storageKey)) || 0,
            next: number = leaderboard.afterGame(value, score);
        if(next === value)return;
        changed = true;
        storage.set(leaderboard.storageKey, next);
        adapter.leaderboards.setScore(leaderboard.id, next)
            .catch(() => {});
    });
    if(changed)storage.save();

    return score > best ? { best: score, isRecord: true } : { best, isRecord: false };
}

/** Keeps the most balls collected in one move; true when this move beat it (it is saved then). */
export function submitBallsPerMove(count: number): boolean {
    const most: number = Number(storage.get(MOST_BALLS_PER_MOVE_STORAGE_KEY)) || 0;
    if(count <= most)return false;
    storage.set(MOST_BALLS_PER_MOVE_STORAGE_KEY, count);
    storage.save();
    return true;
}
