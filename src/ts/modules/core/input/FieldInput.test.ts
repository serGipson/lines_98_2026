import { describe, expect, test } from "vitest";
import { Point } from "../../../interfaces";
import { FieldInput, GridSize, positionToCell } from "./FieldInput";

const GRID: GridSize = { rows: 9, cols: 9, cellSize: 100 };

describe("positionToCell", () => {
    test("maps a position inside a cell to that cell", () => {
        expect(positionToCell({ x: 50, y: 50 }, GRID)).toEqual({ x: 0, y: 0 });
        expect(positionToCell({ x: 250, y: 730 }, GRID)).toEqual({ x: 2, y: 7 });
    });

    test("a position on a shared edge belongs to the right/bottom cell", () => {
        expect(positionToCell({ x: 100, y: 200 }, GRID)).toEqual({ x: 1, y: 2 });
    });

    test("covers the whole grid, last cell included", () => {
        expect(positionToCell({ x: 0, y: 0 }, GRID)).toEqual({ x: 0, y: 0 });
        expect(positionToCell({ x: 899.9, y: 899.9 }, GRID)).toEqual({ x: 8, y: 8 });
    });

    test("returns null outside the grid", () => {
        expect(positionToCell({ x: -1, y: 50 }, GRID)).toBeNull();
        expect(positionToCell({ x: 50, y: -0.1 }, GRID)).toBeNull();
        expect(positionToCell({ x: 900, y: 50 }, GRID)).toBeNull();
        expect(positionToCell({ x: 50, y: 900 }, GRID)).toBeNull();
    });

    test("supports non-square grids", () => {
        const grid: GridSize = { rows: 2, cols: 3, cellSize: 10 };
        expect(positionToCell({ x: 25, y: 15 }, grid)).toEqual({ x: 2, y: 1 });
        expect(positionToCell({ x: 15, y: 25 }, grid)).toBeNull();
    });
});

/** Minimal stand-in for a PixiJS container: stores listeners and input settings. */
function fakeContainer() {
    const listeners: Record<string, Function> = {};
    return {
        eventMode: "auto",
        cursor: "auto",
        hitArea: null as { contains(x: number, y: number): boolean } | null,
        on(event: string, listener: Function) { listeners[event] = listener; },
        /** Simulates a pointer press at a grid-local position. */
        press(local: Point) { listeners["pointerdown"]?.({ getLocalPosition: () => local }); },
    };
}

describe("FieldInput", () => {
    test("makes the grid container interactive with a grid-sized hit area", () => {
        const target = fakeContainer();
        new FieldInput(target as any, GRID);

        expect(target.eventMode).toBe("static");
        expect(target.cursor).toBe("pointer");
        expect(target.hitArea?.contains(450, 450)).toBe(true);
        expect(target.hitArea?.contains(950, 450)).toBe(false);
    });

    test("reports the tapped cell", () => {
        const target = fakeContainer(),
            input: FieldInput = new FieldInput(target as any, GRID),
            taps: Point[] = [];
        input.setTapCallback((point: Point) => taps.push(point));

        target.press({ x: 150, y: 820 });
        target.press({ x: 0, y: 0 });

        expect(taps).toEqual([{ x: 1, y: 8 }, { x: 0, y: 0 }]);
    });

    test("ignores presses outside the grid", () => {
        const target = fakeContainer(),
            input: FieldInput = new FieldInput(target as any, GRID),
            taps: Point[] = [];
        input.setTapCallback((point: Point) => taps.push(point));

        target.press({ x: 905, y: 10 });

        expect(taps).toEqual([]);
    });
});
