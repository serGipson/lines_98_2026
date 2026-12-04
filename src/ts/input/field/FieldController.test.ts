import { describe, expect, test } from "vitest";
import { Point } from "../../interfaces";
import { Changes, FieldCells, FieldData } from "../../logic/field/interfaces";
import { fieldFromRows } from "../../logic/field/testHelpers";
import { FieldController, GameEnd, GAME_OVER_DELAY } from "./FieldController";

const p = (x: number, y: number): Point => ({ x, y });
const str = (point: Point): string => `${point.x},${point.y}`;

/** Lets the promise callbacks that are ready run. */
const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const EMPTY_ROW: string = ".........";

/** A board with one grown ball in the top-left corner and a small one next to it. */
const ONE_BALL: string[] = ["1b.......", ...Array(8).fill(EMPTY_ROW)];

/** A full board of grown balls without a line: the game is over. */
const FULL: string[] = Array.from({ length: 9 }, (_, y: number) =>
    Array.from({ length: 9 }, (_, x: number) => String((x + 2 * y) % 9 + 1)).join(""));

function save(rows: string[], history: Array<string> = []): FieldData {
    return { score: 0, matrix: fieldFromRows(rows), history };
}

/** A controller with a fake view; every call is recorded in order, e.g. "highlight 0,0". */
function setup() {
    const calls: string[] = [];
    const saves: Array<FieldData | null> = [];
    const waits: Array<{ milliseconds: number, resolve: () => void }> = [];
    let lastCells: FieldCells | null = null;

    const controller: FieldController = new FieldController({
        view: {
            redraw: (cells: FieldCells) => {
                lastCells = cells;
                calls.push("redraw");
            },
            change: (changes: Changes, cells: FieldCells) => {
                lastCells = cells;
                calls.push(`change ${str(changes.move[0])} -> ${str(changes.move[changes.move.length - 1])}`);
            },
            clearHighlight: () => calls.push("clearHighlight"),
            highlight: (point: Point) => calls.push(`highlight ${str(point)}`),
            animSelect: (point: Point) => calls.push(`animSelect ${str(point)}`),
            animWrongMove: (from: Point, to: Point) => calls.push(`animWrongMove ${str(from)} -> ${str(to)}`),
        },
        showNextBalls: (types: Array<number>) => calls.push(`nextBalls ${types.join(",")}`),
        showScore: () => {},
        collected: (count: number, afterGrowth: boolean) =>
            calls.push(`collected ${count}${afterGrowth ? " after growth" : ""}`),
        save: (data: FieldData | null) => saves.push(data),
        wait: (milliseconds: number) => new Promise((resolve) => waits.push({ milliseconds, resolve })),
    });

    /** Plays a game and records how it ended. */
    const play = (data?: FieldData) => {
        const result: { end: GameEnd | null } = { end: null };
        controller.play(data).then((end: GameEnd) => result.end = end);
        return result;
    };

    return { controller, calls, saves, waits, play, cells: () => lastCells };
}

describe("FieldController", () => {
    test("play draws the saved board and shows the next balls", () => {
        const { calls, cells, play } = setup();

        play(save(ONE_BALL));

        expect(calls).toEqual(["clearHighlight", "redraw", "nextBalls 2"]);
        expect(cells()?.[0][0]).toEqual({ type: 1, risen: true });
    });

    test("a move is played on the view and saved", () => {
        const { controller, calls, saves, play } = setup();
        play(save(ONE_BALL));
        controller.tap(p(0, 0));
        calls.length = 0;

        controller.tap(p(5, 5));

        expect(calls).toContain("change 0,0 -> 5,5");
        expect(calls.some((call: string) => call.startsWith("nextBalls"))).toBe(true);
        expect(saves.length).toBe(1);
        expect(saves[0]?.history.length).toBe(1);
        expect(calls.some((call: string) => call.startsWith("collected"))).toBe(false);
    });

    test("a move that collects lines reports its balls, the crossing one once", () => {
        const { controller, calls, play } = setup();
        play(save([
            "....1....",
            "....1....",
            "....1....",
            "....1....",
            "1111.....",
            EMPTY_ROW,
            EMPTY_ROW,
            EMPTY_ROW,
            "1........"
        ]));
        controller.tap(p(0, 8));

        controller.tap(p(4, 4));

        expect(calls.filter((call: string) => call.startsWith("collected"))).toEqual(["collected 9"]);
    });

    test("a line made by the balls that grew after the move is reported as such", () => {
        const { controller, calls, play } = setup();
        play(save(["1111a....", ...Array(7).fill(EMPTY_ROW), "2........"]));
        controller.tap(p(0, 8));

        controller.tap(p(8, 8));

        expect(calls.filter((call: string) => call.startsWith("collected"))).toEqual(["collected 5 after growth"]);
    });

    test("step back redraws the board and forgets the selection", () => {
        const { controller, calls, play } = setup();
        play(save(ONE_BALL));
        controller.tap(p(0, 0));
        controller.tap(p(5, 5));
        controller.tap(p(5, 5));
        calls.length = 0;

        controller.backStep();

        expect(calls).toContain("redraw");
        // The ball selected before is not moved by the next tap.
        calls.length = 0;
        controller.tap(p(3, 3));
        expect(calls).toEqual(["clearHighlight"]);
    });

    test("a full board ends the game after the delay and takes no moves meanwhile", async () => {
        const { controller, calls, saves, waits, play } = setup();
        const game = play(save(FULL, [JSON.stringify(fieldFromRows(ONE_BALL))]));

        expect(controller.isPlaying()).toBe(false);
        expect(waits.map((item) => item.milliseconds)).toEqual([GAME_OVER_DELAY]);

        calls.length = 0;
        controller.tap(p(0, 0));
        controller.backStep();
        expect(calls).toEqual([]);

        await flush();
        expect(game.end).toBeNull();

        waits[0].resolve();
        await flush();
        expect(game.end).toBe("finished");
        expect(saves).toEqual([null]);
    });

    test("restart while the game ends drops it, and the delay doesn't end the next game", async () => {
        const { controller, waits, play } = setup();
        const first = play(save(FULL));

        controller.restart();
        await flush();
        expect(first.end).toBe("dropped");

        const second = play(save(ONE_BALL));
        waits[0].resolve();
        await flush();
        expect(second.end).toBeNull();
        expect(controller.isPlaying()).toBe(true);
    });

    test("giving up finishes the game at once and clears the save", async () => {
        const { controller, saves, play } = setup();
        const game = play(save(ONE_BALL));

        controller.giveUp();
        await flush();

        expect(game.end).toBe("finished");
        expect(saves).toEqual([null]);
        expect(controller.isPlaying()).toBe(false);
    });

    test("a new game drops the one being played", async () => {
        const { play } = setup();
        const first = play(save(ONE_BALL));

        const second = play();
        await flush();

        expect(first.end).toBe("dropped");
        expect(second.end).toBeNull();
    });
});
