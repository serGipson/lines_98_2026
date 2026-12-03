import { describe, expect, test } from "vitest";
import { Pool } from "./pool";

describe("Pool", () => {
    test("creates objects when it has none and reuses the ones put back", () => {
        let created: number = 0;
        const pool: Pool<{ id: number }> = new Pool(() => ({ id: created++ }));
        const first = pool.get(),
            second = pool.get();
        expect([first.id, second.id]).toEqual([0, 1]);

        pool.put(first);
        expect(pool.get()).toBe(first);
        expect(created).toBe(2);
    });

    test("cleans an object when it is put back, and keeps it once", () => {
        const cleaned: Array<string> = [],
            pool: Pool<{ name: string }> = new Pool(() => ({ name: "" }), (item) => cleaned.push(item.name)),
            item = { name: "ball" };
        pool.put(item);
        pool.put(item);
        expect(cleaned).toEqual(["ball"]);
        expect(pool.size).toBe(1);
    });
});
