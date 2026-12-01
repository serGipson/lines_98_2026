import { describe, expect, test } from "vitest";
import { Point } from "../../../interfaces";
import { DIAGONAL_DIRECTION, HORIZONTAL_DIRECTION, VERTICAL_DIRECTION } from "./constants";
import { findMatches } from "./findMatches";
import { fieldFromRows, line, sortPoints } from "./testHelpers";

const ANTI_DIAGONAL_DIRECTION: Point = { x: -1, y: 1 };

/** findMatches result with every group sorted, for order-independent comparison. */
function matchesOf(rows: string[]): Point[][] {
    return findMatches(fieldFromRows(rows)).map(sortPoints);
}

describe("findMatches", () => {
    test("finds nothing on an empty field", () => {
        expect(matchesOf([
            ".....",
            ".....",
            ".....",
            ".....",
            ".....",
        ])).toEqual([]);
    });

    test("ignores lines shorter than 5", () => {
        expect(matchesOf([
            "1111.",
            "2....",
            "2....",
            "2....",
            "2....",
        ])).toEqual([]);
    });

    test("finds a horizontal line of 5", () => {
        expect(matchesOf([
            ".....",
            "33333",
            ".....",
        ])).toEqual([line({ x: 0, y: 1 }, HORIZONTAL_DIRECTION, 5)]);
    });

    test("finds a vertical line of 5", () => {
        expect(matchesOf([
            ".4.",
            ".4.",
            ".4.",
            ".4.",
            ".4.",
        ])).toEqual([line({ x: 1, y: 0 }, VERTICAL_DIRECTION, 5)]);
    });

    test("finds a diagonal line of 5", () => {
        expect(matchesOf([
            "5....",
            ".5...",
            "..5..",
            "...5.",
            "....5",
        ])).toEqual([line({ x: 0, y: 0 }, DIAGONAL_DIRECTION, 5)]);
    });

    test("finds an anti-diagonal line of 5", () => {
        expect(matchesOf([
            "....6",
            "...6.",
            "..6..",
            ".6...",
            "6....",
        ])).toEqual([sortPoints(line({ x: 4, y: 0 }, ANTI_DIAGONAL_DIRECTION, 5))]);
    });

    test("returns a line longer than 5 as one group with all its balls", () => {
        expect(matchesOf([
            "7777777..",
        ])).toEqual([line({ x: 0, y: 0 }, HORIZONTAL_DIRECTION, 7)]);
    });

    test("does not count balls of another color", () => {
        expect(matchesOf([
            "11211",
        ])).toEqual([]);
    });

    test("does not count small (not yet grown) balls of the same color", () => {
        expect(matchesOf([
            "1111a",
        ])).toEqual([]);
    });

    test("joins crossing lines into one group", () => {
        const matches: Point[][] = matchesOf([
            "..8..",
            "..8..",
            "88888",
            "..8..",
            "..8..",
        ]);

        expect(matches).toHaveLength(1);
        expect(matches[0]).toEqual(sortPoints([
            ...line({ x: 0, y: 2 }, HORIZONTAL_DIRECTION, 5),
            { x: 2, y: 0 }, { x: 2, y: 1 }, { x: 2, y: 3 }, { x: 2, y: 4 },
        ]));
    });

    test("keeps separate lines as separate groups", () => {
        const matches: Point[][] = matchesOf([
            "11111",
            ".....",
            "22222",
        ]);

        expect(matches).toHaveLength(2);
        expect(matches).toContainEqual(line({ x: 0, y: 0 }, HORIZONTAL_DIRECTION, 5));
        expect(matches).toContainEqual(line({ x: 0, y: 2 }, HORIZONTAL_DIRECTION, 5));
    });
});
