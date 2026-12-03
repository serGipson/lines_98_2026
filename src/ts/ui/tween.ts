/**
 * Small promise-based tweens for the new UI. They run on the game's update event,
 * so they stop together with the game when it is paused.
 *
 *     await tween(panel, { alpha: 1 }, { duration: 300 });
 *     await tween(panel.scale, { x: 1, y: 1 }, { duration: 400, ease: easeBackOut });
 */

export type Easing = (progress: number) => number;

export const easeLinear: Easing = (progress) => progress;
export const easeOutCubic: Easing = (progress) => 1 - Math.pow(1 - progress, 3);
export const easeInCubic: Easing = (progress) => progress * progress * progress;
export const easeInOutCubic: Easing = (progress) => progress < .5
    ? 4 * progress * progress * progress
    : 1 - Math.pow(-2 * progress + 2, 3) / 2;

const BACK_OVERSHOOT: number = 1.70158;
/** Goes a little past the end and comes back: a "pop". */
export const easeBackOut: Easing = (progress) => {
    const shifted: number = progress - 1;
    return 1 + (BACK_OVERSHOOT + 1) * shifted * shifted * shifted + BACK_OVERSHOOT * shifted * shifted;
};
/** Pulls back a little before going: the reverse of easeBackOut. */
export const easeBackIn: Easing = (progress) =>
    (BACK_OVERSHOOT + 1) * progress * progress * progress - BACK_OVERSHOOT * progress * progress;

export interface TweenOptions {
    /** Milliseconds; 0 jumps to the end on the next update. */
    duration?: number;
    /** Milliseconds to wait before starting. */
    delay?: number;
    ease?: Easing;
}

const DEFAULT_DURATION: number = 300;

type NumericKeys<T> = { [K in keyof T]: T[K] extends number ? K : never }[keyof T];
export type TweenValues<T> = Partial<Pick<T, NumericKeys<T>>>;

interface RunningTween {
    target: object;
    from: Record<string, number>;
    to: Record<string, number>;
    elapsed: number;
    delay: number;
    duration: number;
    ease: Easing;
    resolve: () => void;
    /** False once it has read its start values (after the delay). */
    waiting: boolean;
}

/** A set of running tweens moved forward by update(); the UI uses the shared `tweens`. */
export class Tweens {
    private running: Array<RunningTween> = [];

    /**
     * Changes the number fields of `target` to `values` over time.
     * A new tween of the same target and field takes over: the old one stops and resolves.
     */
    public to<T extends object>(target: T, values: TweenValues<T>, options: TweenOptions = {}): Promise<void> {
        const to: Record<string, number> = { ...(values as Record<string, number>) };
        this.stopFields(target, Object.keys(to));

        return new Promise((resolve) => {
            this.running.push({
                target,
                from: {},
                to,
                elapsed: 0,
                delay: Math.max(0, options.delay ?? 0),
                duration: Math.max(0, options.duration ?? DEFAULT_DURATION),
                ease: options.ease ?? easeOutCubic,
                resolve,
                waiting: true
            });
        });
    }

    /** Stops every tween of the target where it is now; their promises resolve. */
    public stop(target: object): void {
        this.running = this.running.filter((item) => {
            if(item.target !== target)return true;
            item.resolve();
            return false;
        });
    }

    public isRunning(target: object): boolean {
        return this.running.some((item) => item.target === target);
    }

    /** Moves every tween `deltaMs` milliseconds forward. */
    public update(deltaMs: number): void {
        if(!this.running.length)return;
        const finished: Array<RunningTween> = [];

        // A copy: a promise callback may start new tweens while this loop runs.
        this.running.slice().forEach((item) => {
            item.elapsed += deltaMs;
            if(item.elapsed < item.delay)return;

            const target: Record<string, number> = item.target as Record<string, number>;
            if(item.waiting) {
                item.waiting = false;
                Object.keys(item.to).forEach((key) => item.from[key] = target[key]);
            }

            const progress: number = item.duration > 0 ? Math.min(1, (item.elapsed - item.delay) / item.duration) : 1,
                eased: number = progress >= 1 ? 1 : item.ease(progress);
            Object.keys(item.to).forEach((key) => {
                target[key] = item.from[key] + (item.to[key] - item.from[key]) * eased;
            });

            if(progress >= 1)finished.push(item);
        });

        if(!finished.length)return;
        this.running = this.running.filter((item) => !finished.includes(item));
        finished.forEach((item) => item.resolve());
    }

    private stopFields(target: object, keys: Array<string>): void {
        this.running = this.running.filter((item) => {
            if(item.target !== target)return true;
            keys.forEach((key) => delete item.to[key]);
            if(Object.keys(item.to).length)return true;
            item.resolve();
            return false;
        });
    }
}

export const tweens: Tweens = new Tweens();

export function tween<T extends object>(target: T, values: TweenValues<T>, options?: TweenOptions): Promise<void> {
    return tweens.to(target, values, options);
}

/** A promise that resolves after `ms` milliseconds of game time (stops while paused). */
export function wait(ms: number): Promise<void> {
    return tweens.to({ time: 0 }, { time: 1 }, { duration: ms, ease: easeLinear });
}
