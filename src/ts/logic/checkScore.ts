import adapter from "../../adapter";
import { COMPARE_SCORE_TYPE } from "../../adapterConstants";
import { flags } from "./flags";
import { LeaderboardDefinition, LEADERBOARDS } from "./leaderboards";
import { LazyObject } from "./LazyObject";
import { storage } from "./storages/storage";

export const CHECK_SCORE_MAXIMUM_TYPE: string = "maximum";
export const CHECK_SCORE_SERVER_TYPE: string = "server";

/**
 * Brings every leaderboard's saved value and the platform's one together at the start
 * (the player may have played on another device): by the flag, the bigger one or the server's.
 */
export async function checkScore(): Promise<void> {
    await storage.init();
    const compareType: string = flags.get(COMPARE_SCORE_TYPE) || CHECK_SCORE_MAXIMUM_TYPE;
    const changes: Array<boolean> = await Promise.all(LEADERBOARDS.map((leaderboard: LeaderboardDefinition) =>
        checkLeaderboard(leaderboard, compareType)));
    if(changes.includes(true))storage.save();
};

/** True when the saved value changed. */
async function checkLeaderboard(leaderboard: LeaderboardDefinition, compareType: string): Promise<boolean> {
    const serverScore: number = await adapter.leaderboards.getScore(leaderboard.id),
        storageScore: number = Number(storage.get(leaderboard.storageKey)) || 0,
        score: number = compareType === CHECK_SCORE_SERVER_TYPE ? serverScore : Math.max(serverScore, storageScore);

    if(serverScore < score) {
        adapter.leaderboards.setScore(leaderboard.id, score)
            .catch(() => {});
    }
    if(storageScore === score)return false;
    storage.set(leaderboard.storageKey, score);
    return true;
}

export const lazyCheckScore = new LazyObject(() => {
    return checkScore();
});
