import { describe, expect, test } from "vitest";
import { easeBackOut, easeLinear, easeOutElastic, Tweens } from "./tween";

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

    test("resolves with true when finished and false when stopped", async () => {
        const tweens: Tweens = new Tweens(),
            finished: Promise<boolean> = tweens.to({ x: 0 }, { x: 1 }, { duration: 10 }),
            stoppedTarget = { x: 0 },
            stopped: Promise<boolean> = tweens.to(stoppedTarget, { x: 1 }, { duration: 100 });
        tweens.update(20);
        tweens.stop(stoppedTarget);
        expect(await finished).toBe(true);
        expect(await stopped).toBe(false);
    });

    test("onUpdate runs after every change", () => {
        const tweens: Tweens = new Tweens(),
            target = { x: 0 },
            seen: Array<number> = [];
        tweens.to(target, { x: 1 }, { duration: 100, ease: easeLinear, onUpdate: () => seen.push(target.x) });
        tweens.update(50);
        tweens.update(50);
        expect(seen).toEqual([.5, 1]);
    });

    test("a sequence plays its steps one after another", async () => {
        const tweens: Tweens = new Tweens(),
            target = { x: 0 };
        const done: Promise<boolean> = tweens.sequence(target, [
            [{ x: 10 }, { duration: 100, ease: easeLinear }],
            [{ x: 0 }, { duration: 100, delay: 50, ease: easeLinear }]
        ]);
        tweens.update(100);
        expect(target.x).toBe(10);
        await Promise.resolve();
        await Promise.resolve();
        tweens.update(50);
        expect(target.x).toBe(10);
        tweens.update(50);
        expect(target.x).toBe(5);
        tweens.update(50);
        expect(await done).toBe(true);
        expect(target.x).toBe(0);
    });

    test("stopping the target ends the whole sequence", async () => {
        const tweens: Tweens = new Tweens(),
            target = { x: 0 };
        const done: Promise<boolean> = tweens.sequence(target, [
            [{ x: 10 }, { duration: 100, ease: easeLinear }],
            [{ x: 0 }, { duration: 100, ease: easeLinear }]
        ]);
        tweens.update(50);
        tweens.stop(target);
        expect(await done).toBe(false);
        tweens.update(100);
        expect(target.x).toBe(5);
        expect(tweens.isRunning(target)).toBe(false);
    });

    test("easeOutElastic starts at 0, overshoots and ends at 1", () => {
        expect(easeOutElastic(0)).toBe(0);
        expect(Math.max(...[.05, .1, .15, .2].map(easeOutElastic))).toBeGreaterThan(1);
        expect(easeOutElastic(1)).toBe(1);
    });

    test("the ease decides the end value too", () => {
        const tweens: Tweens = new Tweens(),
            target = { x: 1 };
        // Goes to 2 and back: ends where it started.
        tweens.to(target, { x: 2 }, { duration: 100, ease: (progress) => Math.sin(progress * Math.PI) });
        tweens.update(100);
        expect(target.x).toBeCloseTo(1);
    });
});
