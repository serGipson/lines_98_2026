import adapter from "../../adapter";
import type { Entry } from "../../adapterInterfaces";
import { SECOND } from "../constants";

/** One leaderboard's entries are asked for at most this often; in between the last answer is reused. */
export const LEADERBOARD_REQUEST_INTERVAL: number = 30 * SECOND;

interface LastRequest {
    time: number;
    entries: Promise<Array<Entry>>;
}

/**
 * Asks for the entries of leaderboards, each at most once per `interval`. A request made
 * sooner gets the last one's answer (or waits for it while it is still on its way); a failed
 * request counts too, so a failing platform isn't asked more often either.
 */
export class LeaderboardRequests {
    private readonly last: Map<string, LastRequest> = new Map();

    constructor(
        private readonly load: (leaderboardId: string) => Promise<Array<Entry>>,
        private readonly interval: number = LEADERBOARD_REQUEST_INTERVAL,
        private readonly now: () => number = Date.now
    ) {}

    public getEntries(leaderboardId: string): Promise<Array<Entry>> {
        const time: number = this.now(),
            last: LastRequest | undefined = this.last.get(leaderboardId);
        if(last && time - last.time < this.interval)return last.entries;

        const entries: Promise<Array<Entry>> = this.load(leaderboardId);
        this.last.set(leaderboardId, { time, entries });
        return entries;
    }
}

export const leaderboardRequests: LeaderboardRequests = new LeaderboardRequests(
    (leaderboardId: string) => adapter.leaderboards.getEntries(leaderboardId)
);
