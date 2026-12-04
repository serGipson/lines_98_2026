import { beforeEach, describe, expect, test, vi } from "vitest";

const state = vi.hoisted(() => ({
    stored: {} as Record<string, unknown>,
    setScore: vi.fn(() => Promise.resolve()),
    save: vi.fn(() => Promise.resolve())
}));

vi.mock("../../adapter", () => ({ default: { leaderboards: { setScore: state.setScore } } }));
vi.mock("./storages/storage", () => ({
    storage: {
        get: (key: string) => state.stored[key],
        set: (key: string, value: unknown) => state.stored[key] = value,
        save: state.save
    }
}));

import { getBestScore, submitBallsPerMove, submitScore } from "./score";
import { TOTAL_SCORE_LEADERBOARD_ID } from "./leaderboards";
import { BEST_SCORE_LEADERBOARD_ID } from "../constants";
import { BEST_SCORE_STORAGE_KEY, MOST_BALLS_PER_MOVE_STORAGE_KEY, TOTAL_SCORE_STORAGE_KEY } from "./storages/storageItems";

beforeEach(() => {
    state.stored = { [BEST_SCORE_STORAGE_KEY]: 100, [TOTAL_SCORE_STORAGE_KEY]: 1000 };
    state.setScore.mockClear();
    state.save.mockClear();
});

describe("submitScore", () => {
    test("a better score becomes the best one and goes to the leaderboard", () => {
        expect(submitScore(150)).toEqual({ best: 150, isRecord: true });
        expect(getBestScore()).toBe(150);
        expect(state.save).toHaveBeenCalledTimes(1);
        expect(state.setScore).toHaveBeenCalledWith(BEST_SCORE_LEADERBOARD_ID, 150);
    });

    test("an equal or lower score keeps the best one", () => {
        expect(submitScore(100)).toEqual({ best: 100, isRecord: false });
        expect(submitScore(20)).toEqual({ best: 100, isRecord: false });
        expect(getBestScore()).toBe(100);
        expect(state.setScore).not.toHaveBeenCalledWith(BEST_SCORE_LEADERBOARD_ID, expect.anything());
    });

    test("every game's score is added to the total", () => {
        submitScore(150);
        submitScore(20);
        expect(state.stored[TOTAL_SCORE_STORAGE_KEY]).toBe(1170);
        expect(state.setScore).toHaveBeenCalledWith(TOTAL_SCORE_LEADERBOARD_ID, 1150);
        expect(state.setScore).toHaveBeenLastCalledWith(TOTAL_SCORE_LEADERBOARD_ID, 1170);
        expect(state.save).toHaveBeenCalledTimes(2);
    });

    test("a game without points changes nothing", () => {
        submitScore(0);
        expect(state.save).not.toHaveBeenCalled();
        expect(state.setScore).not.toHaveBeenCalled();
    });

    test("nothing stored counts as 0", () => {
        state.stored = {};
        expect(submitScore(0)).toEqual({ best: 0, isRecord: false });
        expect(submitScore(5)).toEqual({ best: 5, isRecord: true });
        expect(state.stored[TOTAL_SCORE_STORAGE_KEY]).toBe(5);
    });
});

describe("submitBallsPerMove", () => {
    test("more balls than ever in one move become the record and are saved", () => {
        state.stored = {};
        expect(submitBallsPerMove(5)).toBe(true);
        expect(submitBallsPerMove(9)).toBe(true);
        expect(state.stored[MOST_BALLS_PER_MOVE_STORAGE_KEY]).toBe(9);
        expect(state.save).toHaveBeenCalledTimes(2);
    });

    test("as many or fewer balls keep the record", () => {
        state.stored = { [MOST_BALLS_PER_MOVE_STORAGE_KEY]: 9 };
        expect(submitBallsPerMove(9)).toBe(false);
        expect(submitBallsPerMove(5)).toBe(false);
        expect(state.stored[MOST_BALLS_PER_MOVE_STORAGE_KEY]).toBe(9);
        expect(state.save).not.toHaveBeenCalled();
    });
});
