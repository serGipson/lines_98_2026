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

import { getBestScore, submitScore } from "./score";
import { SCORE_STORAGE_KEY } from "./storages/storageItems";

beforeEach(() => {
    state.stored = { [SCORE_STORAGE_KEY]: 100 };
    state.setScore.mockClear();
    state.save.mockClear();
});

describe("submitScore", () => {
    test("a better score becomes the best one and goes to the leaderboard", () => {
        expect(submitScore(150)).toEqual({ best: 150, isRecord: true });
        expect(getBestScore()).toBe(150);
        expect(state.save).toHaveBeenCalledTimes(1);
        expect(state.setScore).toHaveBeenCalledWith(expect.any(String), 150);
    });

    test("an equal or lower score changes nothing", () => {
        expect(submitScore(100)).toEqual({ best: 100, isRecord: false });
        expect(submitScore(20)).toEqual({ best: 100, isRecord: false });
        expect(state.save).not.toHaveBeenCalled();
        expect(state.setScore).not.toHaveBeenCalled();
    });

    test("no stored best counts as 0", () => {
        state.stored = {};
        expect(submitScore(0)).toEqual({ best: 0, isRecord: false });
        expect(submitScore(5)).toEqual({ best: 5, isRecord: true });
    });
});
