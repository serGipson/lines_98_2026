import adapter from "../../adapter";
import type { Entry } from "../../adapterInterfaces";
import { SECOND } from "../constants";

/** One leaderboard's entries are asked for at most this often; in between the last answer is reused. */
export const LEADERBOARD_REQUEST_INTERVAL: number = 30 * SECOND;

interface LastRequest {
    time: number;
    entries: Promise<Array<Entry>>;
    /** The answer, once it came (a failed request has none). */
    answer?: Array<Entry>;
}

/**
 * Asks for the entries of leaderboards, each at most once per `interval`. A request made
 * sooner gets the last one's answer (or waits for it while it is still on its way); a failed
 * request counts too, so a failing platform isn't asked more often either.
 * An answer the caller finds out of date (`isActual` says no: e.g. the player's own value in it
 * is not the one the game has) is asked for again at once.
 */
export class LeaderboardRequests {
    private readonly last: Map<string, LastRequest> = new Map();

    constructor(
        private readonly load: (leaderboardId: string) => Promise<Array<Entry>>,
        private readonly interval: number = LEADERBOARD_REQUEST_INTERVAL,
        private readonly now: () => number = Date.now
    ) {}

    public getEntries(leaderboardId: string, isActual: (entries: Array<Entry>) => boolean = () => true): Promise<Array<Entry>> {
        const time: number = this.now(),
            last: LastRequest | undefined = this.last.get(leaderboardId),
            isOutdated: boolean = !!last?.answer && !isActual(last.answer);
        if(last && time - last.time < this.interval && !isOutdated)return last.entries;

        const request: LastRequest = { time, entries: this.load(leaderboardId) };
        request.entries.then((answer: Array<Entry>) => request.answer = answer, () => {});
        this.last.set(leaderboardId, request);
        return request.entries;
    }
}

export const leaderboardRequests: LeaderboardRequests = new LeaderboardRequests(
    (leaderboardId: string) => adapter.leaderboards.getEntries(leaderboardId)
);
