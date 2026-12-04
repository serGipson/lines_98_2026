import { describe, expect, test, vi } from "vitest";

vi.mock("../../adapter", () => ({ default: {} }));

import type { Entry } from "../../adapterInterfaces";
import { LeaderboardRequests } from "./leaderboardRequests";

const entry = (score: number): Entry => ({ score, rank: 1, id: "a", avatar: "", title: "A" });

function setup() {
    let time: number = 0;
    const load = vi.fn((id: string) => Promise.resolve([entry(id === "total" ? 100 : 5)]));
    const requests: LeaderboardRequests = new LeaderboardRequests(load, 30000, () => time);
    return { requests, load, wait: (milliseconds: number) => time += milliseconds };
}

describe("LeaderboardRequests", () => {
    test("asks a leaderboard again only after the interval", async () => {
        const { requests, load, wait } = setup();
        await requests.getEntries("total");
        wait(29999);
        expect(await requests.getEntries("total")).toEqual([entry(100)]);
        expect(load).toHaveBeenCalledTimes(1);
        wait(1);
        await requests.getEntries("total");
        expect(load).toHaveBeenCalledTimes(2);
    });

    test("every leaderboard has its own interval", async () => {
        const { requests, load } = setup();
        await requests.getEntries("total");
        expect(await requests.getEntries("main")).toEqual([entry(5)]);
        expect(load).toHaveBeenCalledTimes(2);
    });

    test("a request on its way is shared", () => {
        const { requests, load } = setup();
        expect(requests.getEntries("total")).toBe(requests.getEntries("total"));
        expect(load).toHaveBeenCalledTimes(1);
    });

    test("a failed request counts too", async () => {
        const { requests, load, wait } = setup();
        load.mockImplementationOnce(() => Promise.reject(new Error("offline")));
        await expect(requests.getEntries("total")).rejects.toThrow("offline");
        wait(1000);
        await expect(requests.getEntries("total")).rejects.toThrow("offline");
        expect(load).toHaveBeenCalledTimes(1);
    });

    test("an answer found out of date is asked for again at once", async () => {
        const { requests, load } = setup();
        await requests.getEntries("total");
        const hasScore = (score: number) => (entries: Array<Entry>) => entries[0].score === score;

        await requests.getEntries("total", hasScore(100));
        expect(load).toHaveBeenCalledTimes(1);

        load.mockImplementationOnce(() => Promise.resolve([entry(120)]));
        expect(await requests.getEntries("total", hasScore(120))).toEqual([entry(120)]);
        expect(load).toHaveBeenCalledTimes(2);

        await requests.getEntries("total", hasScore(120));
        expect(load).toHaveBeenCalledTimes(2);
    });
});
