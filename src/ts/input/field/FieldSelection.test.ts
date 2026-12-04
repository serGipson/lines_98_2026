import { describe, expect, test } from "vitest";
import { Point } from "../../interfaces";
import { FieldSelection } from "./FieldSelection";
import { isThereRaisedBall } from "../../logic/field/logicFunctions";
import { fieldFromRows } from "../../logic/field/testHelpers";

const p = (x: number, y: number): Point => ({ x, y });
const str = (point: Point): string => `${point.x},${point.y}`;

/**
 * FieldSelection wired to a board drawn with fieldFromRows() and to a fake controller.
 * Every handler call is recorded in order, e.g. "highlight 1,0".
 */
function setup(rows: string[], { canMove = true }: { canMove?: boolean } = {}) {
    let field: number[][] = fieldFromRows(rows);
    const calls: string[] = [];

    const selection: FieldSelection = new FieldSelection({
        hasRisenBall: (point: Point) => isThereRaisedBall(field, point),
        tryMove: (from: Point, to: Point) => {
            calls.push(`tryMove ${str(from)} -> ${str(to)}`);
            return canMove;
        },
        clearHighlight: () => calls.push("clearHighlight"),
        highlight: (point: Point) => calls.push(`highlight ${str(point)}`),
        animSelect: (point: Point) => calls.push(`animSelect ${str(point)}`),
        animWrongMove: (from: Point, to: Point) => calls.push(`animWrongMove ${str(from)} -> ${str(to)}`),
    });

    return {
        selection,
        calls,
        /** Replaces the board, e.g. to simulate a step back. */
        setField: (newRows: string[]) => { field = fieldFromRows(newRows); },
        /** Taps a cell and returns only the calls made by this tap. */
        tap: (point: Point): string[] => {
            calls.length = 0;
            selection.tap(point);
            return [...calls];
        },
    };
}

describe("FieldSelection", () => {
    test("tapping a grown ball selects it", () => {
        const { tap, selection } = setup([
            ".1.",
            "...",
        ]);

        expect(tap(p(1, 0))).toEqual(["clearHighlight", "animSelect 1,0", "highlight 1,0"]);
        expect(selection.getSelected()).toEqual(p(1, 0));
    });

    test("tapping an empty cell with nothing selected only clears the highlight", () => {
        const { tap, selection } = setup([
            ".1.",
            "...",
        ]);

        expect(tap(p(0, 1))).toEqual(["clearHighlight"]);
        expect(selection.getSelected()).toBeNull();
    });

    test("tapping a small (not yet grown) ball with nothing selected does nothing", () => {
        const { tap } = setup([
            ".1a",
        ]);

        expect(tap(p(2, 0))).toEqual(["clearHighlight"]);
    });

    test("tapping a cell with a ball selected moves the ball there and clears the selection", () => {
        const { tap, selection } = setup([
            ".1.",
            "...",
        ]);
        tap(p(1, 0));

        expect(tap(p(0, 1))).toEqual(["clearHighlight", "tryMove 1,0 -> 0,1"]);
        expect(selection.getSelected()).toBeNull();
    });

    test("a ball can be moved onto a small ball", () => {
        const { tap } = setup([
            ".1a",
        ]);
        tap(p(1, 0));

        expect(tap(p(2, 0))).toEqual(["clearHighlight", "tryMove 1,0 -> 2,0"]);
    });

    test("an impossible move shows feedback and keeps the ball selected", () => {
        const { tap, selection } = setup([
            ".1.",
            "...",
        ], { canMove: false });
        tap(p(1, 0));

        expect(tap(p(2, 1))).toEqual([
            "clearHighlight",
            "tryMove 1,0 -> 2,1",
            "animWrongMove 1,0 -> 2,1",
            "highlight 1,0",
        ]);
        expect(selection.getSelected()).toEqual(p(1, 0));
    });

    test("tapping another grown ball switches the selection without trying to move", () => {
        const { tap, selection } = setup([
            "1.2",
        ]);
        tap(p(0, 0));

        expect(tap(p(2, 0))).toEqual(["clearHighlight", "animSelect 2,0", "highlight 2,0"]);
        expect(selection.getSelected()).toEqual(p(2, 0));
    });

    test("tapping the selected ball again selects it again", () => {
        const { tap, selection } = setup([
            "1..",
        ]);
        tap(p(0, 0));

        expect(tap(p(0, 0))).toEqual(["clearHighlight", "animSelect 0,0", "highlight 0,0"]);
        expect(selection.getSelected()).toEqual(p(0, 0));
    });

    test("a selection whose ball is gone (e.g. after a step back) is ignored", () => {
        const { tap, setField, selection } = setup([
            "1..",
        ]);
        tap(p(0, 0));
        setField([
            "..1",
        ]);

        expect(selection.getSelected()).toBeNull();
        expect(tap(p(1, 0))).toEqual(["clearHighlight"]);
    });

    test("reset forgets the selection: a ball in the same cell of a new board is not moved", () => {
        const { tap, setField, selection, calls } = setup([
            "1..",
        ]);
        tap(p(0, 0));
        calls.length = 0;

        selection.reset();
        setField([
            "2..",
        ]);

        expect(calls).toEqual(["clearHighlight"]);
        expect(selection.getSelected()).toBeNull();
        expect(tap(p(1, 0))).toEqual(["clearHighlight"]);
    });
});
