import { beforeEach, describe, expect, test, vi } from "vitest";

const state = vi.hoisted(() => ({
    getServerTime: vi.fn((): Promise<number> => Promise.resolve(0))
}));

vi.mock("../../adapter", () => ({
    default: { init: () => Promise.resolve(), getServerTime: state.getServerTime }
}));
vi.mock("./events", () => ({ events: { on: () => {} } }));
vi.mock("./flags", () => ({ flags: { get: () => true } }));

import { MIN_RETRY_INTERVAL_MS, ServerTime } from "./serverTime";

/** A device clock the test moves by hand. */
function clock(start: number) {
    let time: number = start;
    return { now: () => time, move: (milliseconds: number) => time += milliseconds };
}

beforeEach(() => {
    state.getServerTime.mockReset();
});

describe("ServerTime", () => {
    test("goes on from the platform's time with the device clock", async () => {
        state.getServerTime.mockResolvedValue(5_000_000);
        const device = clock(1_000), time = new ServerTime(device.now);
        await time.update();

        device.move(300);

        expect(time.get()).toBe(5_000_300);
    });

    test("is the device time until the platform answers", async () => {
        state.getServerTime.mockRejectedValue(new Error("blocked"));
        const device = clock(7_000), time = new ServerTime(device.now);
        await time.update();

        expect(time.get()).toBe(7_000);
    });

    test("a failing platform is asked once a minute at most, not on every call", async () => {
        state.getServerTime.mockRejectedValue(new Error("blocked"));
        const device = clock(1_000), time = new ServerTime(device.now);
        await time.update();
        await time.update();
        device.move(MIN_RETRY_INTERVAL_MS - 1);
        await time.update();
        expect(state.getServerTime).toHaveBeenCalledTimes(1);

        device.move(1);
        await time.update();
        expect(state.getServerTime).toHaveBeenCalledTimes(2);
    });
});
