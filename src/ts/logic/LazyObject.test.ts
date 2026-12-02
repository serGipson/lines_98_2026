import { describe, expect, test, vi } from "vitest";
import { LazyObject } from "./LazyObject";

describe("LazyObject", () => {
    test("runs init once and caches the result", async () => {
        const init = vi.fn(async () => 42);
        const lazy: LazyObject = new LazyObject(init);

        expect(await lazy.get()).toBe(42);
        expect(await lazy.get()).toBe(42);
        expect(init).toHaveBeenCalledTimes(1);
    });

    test("concurrent calls share one attempt", async () => {
        const init = vi.fn(async () => "ok");
        const lazy: LazyObject = new LazyObject(init);

        const results: any[] = await Promise.all([ lazy.get(), lazy.get(), lazy.get() ]);

        expect(results).toEqual([ "ok", "ok", "ok" ]);
        expect(init).toHaveBeenCalledTimes(1);
    });

    test("failure rejects all waiters of that attempt", async () => {
        const init = vi.fn(async () => { throw new Error("fail"); });
        const lazy: LazyObject = new LazyObject(init);

        const a: Promise<any> = lazy.get(),
            b: Promise<any> = lazy.get();

        await expect(a).rejects.toThrow("fail");
        await expect(b).rejects.toThrow("fail");
        expect(init).toHaveBeenCalledTimes(1);
    });

    test("next get() after failure retries, then caches success", async () => {
        let calls: number = 0;
        const init = vi.fn(async () => {
            calls++;
            if(calls === 1)throw new Error("fail");
            return "second";
        });
        const lazy: LazyObject = new LazyObject(init);

        await expect(lazy.get()).rejects.toThrow("fail");
        expect(await lazy.get()).toBe("second");
        expect(await lazy.get()).toBe("second");
        expect(init).toHaveBeenCalledTimes(2);
    });

    test("does not retry on its own after failure", async () => {
        const init = vi.fn(async () => { throw new Error("fail"); });
        const lazy: LazyObject = new LazyObject(init);

        await expect(lazy.get()).rejects.toThrow("fail");
        await new Promise((resolve) => setTimeout(resolve, 20));

        expect(init).toHaveBeenCalledTimes(1);
    });

    test("synchronous throw in init becomes a rejection", async () => {
        const lazy: LazyObject = new LazyObject(() => { throw new Error("sync"); });

        await expect(lazy.get()).rejects.toThrow("sync");
    });
});
