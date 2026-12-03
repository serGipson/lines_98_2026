import { describe, expect, test } from "vitest";
import { easeBackOut, easeLinear, Tweens } from "./tween";

describe("Tweens", () => {
    test("moves fields from the current value to the target", async () => {
        const tweens: Tweens = new Tweens(),
            target = { alpha: 0, x: 10 };
        let done: boolean = false;
        tweens.to(target, { alpha: 1, x: 20 }, { duration: 100, ease: easeLinear }).then(() => done = true);

        tweens.update(50);
        expect(target).toEqual({ alpha: .5, x: 15 });

        tweens.update(60);
        expect(target).toEqual({ alpha: 1, x: 20 });
        await Promise.resolve();
        expect(done).toBe(true);
        expect(tweens.isRunning(target)).toBe(false);
    });

    test("reads the start value after the delay", () => {
        const tweens: Tweens = new Tweens(),
            target = { alpha: 0 };
        tweens.to(target, { alpha: 1 }, { duration: 100, delay: 100, ease: easeLinear });

        target.alpha = .5;
        tweens.update(100);
        expect(target.alpha).toBe(.5);
        tweens.update(50);
        expect(target.alpha).toBe(.75);
    });

    test("a new tween of the same field takes over and the old one resolves", async () => {
        const tweens: Tweens = new Tweens(),
            target = { alpha: 0, x: 0 };
        let firstDone: boolean = false;
        tweens.to(target, { alpha: 1 }, { duration: 100, ease: easeLinear }).then(() => firstDone = true);
        tweens.update(50);

        tweens.to(target, { alpha: 0 }, { duration: 100, ease: easeLinear });
        await Promise.resolve();
        expect(firstDone).toBe(true);

        tweens.update(50);
        expect(target.alpha).toBe(.25);
    });

    test("tweens of other fields of the same target keep running", () => {
        const tweens: Tweens = new Tweens(),
            target = { alpha: 0, x: 0 };
        tweens.to(target, { alpha: 1 }, { duration: 100, ease: easeLinear });
        tweens.to(target, { x: 100 }, { duration: 100, ease: easeLinear });
        tweens.update(100);
        expect(target).toEqual({ alpha: 1, x: 100 });
    });

    test("stop() leaves values where they are and resolves", async () => {
        const tweens: Tweens = new Tweens(),
            target = { alpha: 0 };
        let done: boolean = false;
        tweens.to(target, { alpha: 1 }, { duration: 100, ease: easeLinear }).then(() => done = true);
        tweens.update(30);
        tweens.stop(target);
        tweens.update(100);
        await Promise.resolve();
        expect(target.alpha).toBeCloseTo(.3);
        expect(done).toBe(true);
    });

    test("zero duration jumps to the end", () => {
        const tweens: Tweens = new Tweens(),
            target = { alpha: 0 };
        tweens.to(target, { alpha: 1 }, { duration: 0 });
        tweens.update(0);
        expect(target.alpha).toBe(1);
    });

    test("easeBackOut overshoots and ends at 1", () => {
        expect(easeBackOut(0)).toBeCloseTo(0);
        expect(easeBackOut(.7)).toBeGreaterThan(1);
        expect(easeBackOut(1)).toBeCloseTo(1);
    });
});
