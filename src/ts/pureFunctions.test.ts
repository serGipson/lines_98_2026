import { describe, expect, test } from "vitest";
import { mixArray } from "./pureFunctions";

describe("mixArray", () => {
    test("returns a shuffled copy with the same items", () => {
        const source: Array<number> = [1, 2, 3, 4, 5];

        const mixed: Array<number> = mixArray(source);

        expect(source).toEqual([1, 2, 3, 4, 5]);
        expect([...mixed].sort()).toEqual(source);
    });

    test("every item is equally likely to come first", () => {
        const size: number = 20,
            runs: number = 40000,
            firstCounts: Array<number> = new Array(size).fill(0);
        for(let run = 0; run < runs; run++) {
            firstCounts[mixArray([...Array(size).keys()])[0]]++;
        }

        const expected: number = runs / size;
        firstCounts.forEach((count: number) => {
            // A fair shuffle stays well within 15% here; sorting with a random comparator did not.
            expect(Math.abs(count - expected) / expected).toBeLessThan(.15);
        });
    });
});
