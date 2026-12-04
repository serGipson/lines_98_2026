import adapter from "../../adapter";
import type { Entry } from "../../adapterInterfaces";
import { LeaderboardDefinition, TOTAL_SCORE_LEADERBOARD_ID } from "./leaderboards";
import { storage } from "./storages/storage";

/**
 * Made-up entries, so the leaderboard window isn't empty where the platform has no leaderboards
 * (dev builds). The player is among them with their own saved value.
 */

const NAMES: Array<string> = [
    "Alex", "Марина", "Dmytro", "Kate", "Олег", "Sam", "Ирина", "Max",
    "Lena", "Viktor", "Nina", "Pavel", "Sofia", "Igor", "Anna"
];

/** The first place's value and how much each next place has less, per leaderboard. */
const SCALES: Record<string, { top: number, step: number }> = {
    [TOTAL_SCORE_LEADERBOARD_ID]: { top: 48650, step: 2870 },
    default: { top: 3120, step: 185 }
};

/** The player's id among the made-up entries: the real one, or a stand-in where there is none (dev). */
export function getTestPlayerId(): string {
    return adapter.player.getId() || "test_player";
}

export function getTestLeaderboardEntries(leaderboard: LeaderboardDefinition): Array<Entry> {
    const scale = SCALES[leaderboard.id] ?? SCALES.default,
        others: Array<Entry> = NAMES.map((title: string, index: number) => ({
            // Uneven steps, so the list looks real; the same every time.
            score: Math.max(0, scale.top - scale.step * index - (index * 37) % 90),
            rank: 0,
            id: `test_${index}`,
            avatar: "",
            title
        })),
        player: Entry = {
            score: Number(storage.get(leaderboard.storageKey)) || 0,
            rank: 0,
            id: getTestPlayerId(),
            avatar: adapter.player.getAvatar(),
            title: adapter.player.getName()
        };

    return [...others, player]
        .sort((first: Entry, second: Entry) => second.score - first.score)
        .map((entry: Entry, index: number) => ({ ...entry, rank: index + 1 }));
}
