import { beforeEach, describe, expect, test } from "vitest";
import { Point } from "../../../interfaces";
import { cleanPathCache, findPath } from "./findPath";
import { fieldFromRows } from "./testHelpers";

/** Checks that the path is continuous: every step moves exactly one cell horizontally or vertically. */
function expectValidSteps(path: Point[]): void {
    for(let i: number = 1; i < path.length; i++) {
        const dx: number = Math.abs(path[i].x - path[i - 1].x),
            dy: number = Math.abs(path[i].y - path[i - 1].y);
        expect(dx + dy, `step ${i - 1} -> ${i}`).toBe(1);
    }
}

describe("findPath", () => {
    beforeEach(() => {
        cleanPathCache();
    });

    test("returns the shortest path on an empty field, from start to target inclusive", () => {
        const field: number[][] = fieldFromRows([
            "1........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
        ]);
        const from: Point = { x: 0, y: 0 },
            to: Point = { x: 4, y: 3 };

        const path: Point[] = findPath(field, from, to);

        expect(path[0]).toEqual(from);
        expect(path[path.length - 1]).toEqual(to);
        expect(path).toHaveLength(4 + 3 + 1);
        expectValidSteps(path);
    });

    test("returns just the start point when start and target are the same", () => {
        const field: number[][] = fieldFromRows([
            "...",
            ".1.",
            "...",
        ]);

        expect(findPath(field, { x: 1, y: 1 }, { x: 1, y: 1 })).toEqual([{ x: 1, y: 1 }]);
    });

    test("does not move diagonally", () => {
        const field: number[][] = fieldFromRows([
            "1..",
            "...",
            "...",
        ]);

        const path: Point[] = findPath(field, { x: 0, y: 0 }, { x: 1, y: 1 });

        expect(path).toHaveLength(3);
        expectValidSteps(path);
    });

    test("goes around grown balls", () => {
        const field: number[][] = fieldFromRows([
            "1.2..",
            "..2..",
            "..2..",
            ".....",
            ".....",
        ]);

        const path: Point[] = findPath(field, { x: 0, y: 0 }, { x: 4, y: 0 });

        expectValidSteps(path);
        expect(path.some((p: Point) => p.x === 2 && p.y <= 2)).toBe(false);
        // Down to row 3, across, and back up: 3 + 4 + 3 steps.
        expect(path).toHaveLength(11);
    });

    test("can pass over small (not yet grown) balls", () => {
        const field: number[][] = fieldFromRows([
            "1a.",
            "2b.",
            "3c.",
        ]);

        const path: Point[] = findPath(field, { x: 0, y: 0 }, { x: 2, y: 0 });

        expect(path).toEqual([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }]);
    });

    test("returns an empty path when the target is walled off", () => {
        const field: number[][] = fieldFromRows([
            "1.2..",
            "..2..",
            "222..",
            ".....",
        ]);

        expect(findPath(field, { x: 0, y: 0 }, { x: 4, y: 3 })).toEqual([]);
    });

    test("returns an empty path when the target cell holds a grown ball", () => {
        const field: number[][] = fieldFromRows([
            "1.2",
            "...",
            "...",
        ]);

        expect(findPath(field, { x: 0, y: 0 }, { x: 2, y: 0 })).toEqual([]);
    });
});
