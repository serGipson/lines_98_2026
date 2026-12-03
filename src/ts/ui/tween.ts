/**
 * Small promise-based tweens for the new UI. They run on the game's update event,
 * so they stop together with the game when it is paused.
 *
 *     await tween(panel, { alpha: 1 }, { duration: 300 });
 *     await tween(panel.scale, { x: 1, y: 1 }, { duration: 400, ease: easeBackOut });
 *     await sequence(ball.scale, [
 *         [{ x: 1.2, y: .8 }, { duration: 150, ease: easeOutQuad }],
 *         [{ x: 1, y: 1 }, { duration: 1200, ease: easeOutElastic }]
 *     ]);
 *
 * Every promise resolves with true when the tween played to the end and with false
 * when it was stopped (tweens.stop) or taken over by a newer tween of the same fields.
 */

export type Easing = (progress: number) => number;

export const easeLinear: Easing = (progress) => progress;
export const easeInQuad: Easing = (progress) => progress * progress;
export const easeOutQuad: Easing = (progress) => 1 - (1 - progress) * (1 - progress);
export const easeInOutQuad: Easing = (progress) => progress < .5
    ? 2 * progress * progress
    : 1 - Math.pow(-2 * progress + 2, 2) / 2;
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

const ELASTIC_PERIOD: number = .3;
/** Overshoots and wobbles a few times before it settles: a "jelly" end. */
export const easeOutElastic: Easing = (progress) => {
    if(progress <= 0 || progress >= 1)return progress;
    const shift: number = ELASTIC_PERIOD / 4;
    return Math.pow(2, -10 * progress) * Math.sin((progress - shift) * 2 * Math.PI / ELASTIC_PERIOD) + 1;
};

export interface TweenOptions {
    /** Milliseconds; 0 jumps to the end on the next update. */
    duration?: number;
    /** Milliseconds to wait before starting. */
    delay?: number;
    ease?: Easing;
    /** Called after every change of the values (e.g. to redraw a Graphics from them). */
    onUpdate?: () => void;
}

const DEFAULT_DURATION: number = 300;

type NumericKeys<T> = { [K in keyof T]: T[K] extends number ? K : never }[keyof T];
export type TweenValues<T> = Partial<Pick<T, NumericKeys<T>>>;

/** One step of a sequence: the values and how to get there ("delay" waits before the step). */
export type SequenceStep<T> = [TweenValues<T>, TweenOptions?];

interface RunningTween {
    target: object;
    from: Record<string, number>;
    to: Record<string, number>;
    elapsed: number;
    delay: number;
    duration: number;
    ease: Easing;
    onUpdate?: () => void;
    resolve: (finished: boolean) => void;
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
    public to<T extends object>(target: T, values: TweenValues<T>, options: TweenOptions = {}): Promise<boolean> {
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
                onUpdate: options.onUpdate,
                resolve,
                waiting: true
            });
        });
    }

    /**
     * Tweens the target through the steps one after another. Stopping the target's tweens
     * (or a newer tween of the same fields) ends the whole sequence; it resolves with false then.
     */
    public async sequence<T extends object>(target: T, steps: Array<SequenceStep<T>>): Promise<boolean> {
        for(const [values, options] of steps) {
            if(!await this.to(target, values, options))return false;
        }
        return true;
    }

    /** Stops every tween of the target where it is now; their promises resolve. */
    public stop(target: object): void {
        this.running = this.running.filter((item) => {
            if(item.target !== target)return true;
            item.resolve(false);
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
                // The ease decides the end too: a shake ends where it started, not at `to`.
                eased: number = item.ease(progress);
            Object.keys(item.to).forEach((key) => {
                target[key] = item.from[key] + (item.to[key] - item.from[key]) * eased;
            });
            item.onUpdate?.();

            if(progress >= 1)finished.push(item);
        });

        if(!finished.length)return;
        this.running = this.running.filter((item) => !finished.includes(item));
        finished.forEach((item) => item.resolve(true));
    }

    private stopFields(target: object, keys: Array<string>): void {
        this.running = this.running.filter((item) => {
            if(item.target !== target)return true;
            keys.forEach((key) => delete item.to[key]);
            if(Object.keys(item.to).length)return true;
            item.resolve(false);
            return false;
        });
    }
}

export const tweens: Tweens = new Tweens();

export function tween<T extends object>(target: T, values: TweenValues<T>, options?: TweenOptions): Promise<boolean> {
    return tweens.to(target, values, options);
}

/** Tweens the target through the steps one after another; see Tweens.sequence. */
export function sequence<T extends object>(target: T, steps: Array<SequenceStep<T>>): Promise<boolean> {
    return tweens.sequence(target, steps);
}

/** A promise that resolves after `ms` milliseconds of game time (stops while paused). */
export function wait(ms: number): Promise<void> {
    return tweens.to({ time: 0 }, { time: 1 }, { duration: ms, ease: easeLinear }).then(() => undefined);
}
