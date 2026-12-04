import { describe, expect, test } from "vitest";
import { Point } from "../../interfaces";
import { LogicalField } from "./LogicField";
import { Changes } from "./interfaces";
import { fieldFromRows } from "./testHelpers";

const p = (x: number, y: number): Point => ({ x, y });

function fieldWith(rows: string[]): LogicalField {
    const field: LogicalField = new LogicalField();
    field.load({ score: 0, matrix: fieldFromRows(rows), history: [] });
    return field;
}

describe("LogicalField.move onto a small ball", () => {
    test("the moved ball is collected at once: the pushed small ball goes back", () => {
        const field: LogicalField = fieldWith([
            "1111b....",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            "........1"
        ]);

        const changes: Changes | null = field.move(p(8, 8), p(4, 0));

        expect(changes?.collect.flat()).toContainEqual(p(4, 0));
        expect(changes?.pushed).toEqual([]);
        const matrix: number[][] = field.getMatrix();
        expect(matrix[0][4]).toBe(-2);
        expect(matrix[0][5]).toBe(0);
    });

    test("the pushed ball has grown when the line is collected: it stays where it grew", () => {
        // The move makes no line; the small 1 at (3, 0) grows and completes the row,
        // the pushed small 2 grows at (5, 0).
        const field: LogicalField = fieldWith([
            "111ab....",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            "........1"
        ]);

        const changes: Changes | null = field.move(p(8, 8), p(4, 0));

        expect(changes?.collect.flat()).toContainEqual(p(4, 0));
        expect(changes?.rise).toContainEqual({ type: 2, point: p(5, 0) });
        expect(changes?.pushed).toEqual([p(4, 0), p(5, 0)]);
        const matrix: number[][] = field.getMatrix();
        expect(matrix[0][4]).toBe(0);
        expect(matrix[0][5]).toBe(2);
    });
});

describe("LogicalField.getCells", () => {
    test("describes every cell for the view", () => {
        const field: LogicalField = fieldWith([
            "1b.......",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            ".........",
            "........."
        ]);

        const cells = field.getCells();

        expect(cells[0][0]).toEqual({ type: 1, risen: true });
        expect(cells[0][1]).toEqual({ type: 2, risen: false });
        expect(cells[0][2]).toBeNull();
    });

    test("a save without history loads", () => {
        const field: LogicalField = new LogicalField();
        field.load({ score: 0, matrix: fieldFromRows(["1........"]) } as never);

        expect(field.getHistory()).toEqual([]);
        expect(field.backStep()).toBe(false);
    });
});
