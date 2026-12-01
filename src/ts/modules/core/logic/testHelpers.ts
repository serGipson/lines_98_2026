/**
 * Helpers for unit tests of the field logic. Not used by the game itself.
 */

import { Point } from "../../../interfaces";

/**
 * Builds a field matrix from rows of characters, so tests can draw the board:
 *   "."      empty cell (0)
 *   "1".."9" grown ball of that type (1..9)
 *   "a".."i" small, not yet grown ball of type 1..9 (stored as -1..-9)
 */
export function fieldFromRows(rows: string[]): number[][] {
    return rows.map((row: string) => [...row.replace(/\s/g, "")].map(parseCell));
}

function parseCell(char: string): number {
    if(char === ".")return 0;
    if(char >= "1" && char <= "9")return Number(char);
    if(char >= "a" && char <= "i")return -(char.charCodeAt(0) - "a".charCodeAt(0) + 1);
    throw new Error(`Unknown field cell "${char}"`);
}

/** Sorts points (row by row) so results can be compared regardless of order. */
export function sortPoints(points: Point[]): Point[] {
    return [...points].sort((a: Point, b: Point) => a.y - b.y || a.x - b.x);
}

/** Points of a straight line: `count` cells from `start` in `direction`. */
export function line(start: Point, direction: Point, count: number): Point[] {
    return Array.from({ length: count }, (_, i: number) => ({ x: start.x + direction.x * i, y: start.y + direction.y * i }));
}
