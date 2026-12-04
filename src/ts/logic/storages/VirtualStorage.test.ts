import { describe, expect, test, vi } from "vitest";

// The real server time needs the browser.
vi.mock("../serverTime", () => ({ serverTime: { get: () => 0 } }));
import { VirtualStorage } from "./VirtualStorage";
import { BEST_SCORE_STORAGE_KEY, STORAGE_ITEMS } from "./storageItems";

describe("VirtualStorage renamed keys", () => {
    test("a save with only the old key is read into the new one", () => {
        const storage: VirtualStorage = new VirtualStorage(STORAGE_ITEMS);
        storage.boot([{ score: 250 }]);
        expect(storage.get(BEST_SCORE_STORAGE_KEY)).toBe(250);
    });

    test("the new key wins over the old one", () => {
        const storage: VirtualStorage = new VirtualStorage(STORAGE_ITEMS);
        storage.boot([{ score: 250, [BEST_SCORE_STORAGE_KEY]: 400 }]);
        expect(storage.get(BEST_SCORE_STORAGE_KEY)).toBe(400);
    });

    test("old names are asked for when loading, and only the new key is saved", () => {
        const storage: VirtualStorage = new VirtualStorage(STORAGE_ITEMS);
        expect(storage.getKeysForLoad()).toContain("score");
        expect(storage.getData()).not.toHaveProperty("score");
        expect(storage.getData()).toHaveProperty(BEST_SCORE_STORAGE_KEY);
    });
});
