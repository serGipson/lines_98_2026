import adapter from "../../adapter";
import { COMPARE_SCORE_TYPE } from "../../adapterConstants";
import { MAIN_LEADERBOARD_ID } from "../constants";
import { lazyStorageLoad } from "../lazyLoaders";
import { flags } from "./flags";
import { LazyObject } from "./LazyObject";
import { storage } from "./storages/storage";
import { SCORE_STORAGE_KEY } from "./storages/storageItems";

export const CHECK_SCORE_MAXIMUM_TYPE: string = "maximum";
export const CHECK_SCORE_SERVER_TYPE: string = "server";

export async function checkScore(): Promise<void> {
    await lazyStorageLoad.get();
    const serverScore: number = await adapter.leaderboards.getScore(MAIN_LEADERBOARD_ID),
        storageScore: number = storage.get(SCORE_STORAGE_KEY),
        compareType: string = flags.get(COMPARE_SCORE_TYPE) || CHECK_SCORE_MAXIMUM_TYPE,
        score: number = compareType === CHECK_SCORE_SERVER_TYPE ? serverScore : Math.max(serverScore, storageScore);

    if(storageScore !== score) {
        storage.set(SCORE_STORAGE_KEY, score);
        storage.save();
    }

    if(serverScore < score) {
        adapter.leaderboards.setScore(MAIN_LEADERBOARD_ID, score)
            .catch(() => {});
    }
};

export const lazyCheckScore = new LazyObject(() => {
    return checkScore();
});