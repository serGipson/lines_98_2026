import { BOTTOM, LEFT, PI, RIGHT, SECOND, TOP } from "../../constants";
import { Container } from "pixi.js";
import { absAngle, matchAngle } from "../../helpingFunctiouns";
import { Point } from "../../interfaces";
import { particles, WorldTransform } from "../particles";
import { Ripple } from "../ui/Ripple";
import { Ball } from "./Ball";
import {
    easeInOutQuad,
    easeLinear,
    easeOutElastic,
    easeOutQuad,
    Easing,
    sequence,
    SequenceStep,
    tweens
} from "../../ui/tween";
import { BALL_RISED_SCALE, BALL_SIZE, BALL_UNRISED_SCALE, TILE_SIZE } from "./constants";

export function animMoveItemByTilesPoints(item: Ball, tilesPoints: Array<Point>): Promise<void> {
    return animMoveItem(item, tilesPoints.map((tilePoint: Point) => tilePointToPosition(tilePoint)));
};

export async function animMoveItem(item: Ball, points: Array<Point>): Promise<void> {
    if(!item || points.length < 1)return;

    const firstPoint: Point = points[0];
    item.position.set(firstPoint.x, firstPoint.y);

    item.parent?.addChild(item);

    if(points.length < 2)return;

    const time: number = SECOND * .04,
        steps: Array<SequenceStep<Point>> = points.slice(1).map((point: Point) => [
            { x: point.x, y: point.y },
            { duration: time, ease: easeLinear }
        ]);

    if(!await sequence(item.position, steps))return;
    animSqueeze(item, undefined, true);
};

export function tilePointToPosition(point: Point): Point {
    return {
        x: point.x * TILE_SIZE + TILE_SIZE * .5,
        y: point.y * TILE_SIZE + TILE_SIZE * .5
    };
};

export function animRise(item: Container): Promise<boolean> {
    if(!item)return Promise.resolve(false);
    tweens.stop(item.scale);

    const scale0: number = BALL_UNRISED_SCALE,
        scale1y: number = BALL_UNRISED_SCALE * .8,
        scale1x: number = BALL_UNRISED_SCALE * 1.2,
        scale2: number = BALL_RISED_SCALE;

    item.scale.set(scale0);
    return sequence(item.scale, [
        [{ x: scale1x, y: scale1y }, { duration: SECOND * .15, ease: easeOutQuad }],
        [{ x: scale2, y: scale2 }, { duration: SECOND * 1.2, ease: easeOutElastic }]
    ]);
};

export function animBorn(item: Container): Promise<boolean> {
    if(!item)return Promise.resolve(false);
    tweens.stop(item.scale);
    item.scale.set(0);
    return sequence(item.scale, [
        [{ x: BALL_UNRISED_SCALE, y: BALL_UNRISED_SCALE }, { duration: SECOND * 1.2, ease: easeOutElastic }]
    ]);
};

/** The ball jumps toward the side it can't go to and wobbles back. */
export function animWrong(item: Container, side: string = RIGHT): Promise<boolean> {
    const isVertical: boolean = side === BOTTOM || side === TOP,
        distance: number = BALL_SIZE * .36 * (side === LEFT || side === TOP ? -1 : 1),
        t1: number = SECOND * .2,
        t2: number = SECOND * .9,
        squeezed: Point = isVertical ? { x: 1.3, y: .7 } : { x: .7, y: 1.3 };

    tweens.stop(item.position);
    tweens.stop(item.scale);
    sequence(item.scale, [
        [squeezed, { delay: t1 * .5, duration: t1 * .5, ease: easeOutQuad }],
        [{ x: 1, y: 1 }, { duration: t2, ease: easeOutElastic }]
    ]);
    return sequence(item.position, [
        [isVertical ? { y: distance } : { x: distance }, { duration: t1, ease: easeLinear }],
        [{ x: 0, y: 0 }, { duration: t2, ease: easeOutElastic }]
    ]);
};

export function sideByPoints(from: Point, to: Point): string {
    const L: number = absAngle(matchAngle(from, to));
    if(L < PI * .25)return RIGHT;
    if(L < PI * .75)return BOTTOM;
    if(L < PI * 1.25)return LEFT;
    if(L < PI * 1.75)return TOP;
    return RIGHT;
};

export function animShake(item: Container, time: number = SECOND): Promise<boolean> {
    if(!item)return Promise.resolve(false);
    tweens.stop(item.scale);
    item.scale.set(1);
    return sequence(item.scale, [[{ x: 1.1, y: .9 }, { duration: time, ease: easeShake }]]);
};

/** Swings around the start, faster and wider toward the end. */
const easeShake: Easing = (progress) => Math.sin(Math.pow(progress, 1.5) * 10 * PI) * Math.pow(progress, .5);

export function animSqueeze(item: Container, time: number = SECOND, vertical: boolean = false): Promise<boolean> {
    if(!item)return Promise.resolve(false);
    tweens.stop(item.scale);
    item.scale.set(1);
    const ds: number = .15,
        t1: number = time * .1,
        t2: number = time - t1,
        squeezed: Point = vertical ? { x: 1 - ds, y: 1 + ds } : { x: 1 + ds, y: 1 - ds };
    return sequence(item.scale, [
        [squeezed, { duration: t1, ease: easeOutQuad }],
        [{ x: 1, y: 1 }, { duration: t2, ease: easeOutElastic }]
    ]);
};

export async function animRiseFlash(item: Container, time: number = SECOND): Promise<boolean> {
    if(!item)return false;
    item.visible = true;
    item.alpha = 0;
    if(!await sequence(item, [[{ alpha: 1 }, { duration: time, ease: easeLinear }]]))return false;
    item.visible = false;
    return true;
};

export async function animFlash(item: Container, time: number = SECOND): Promise<boolean> {
    if(!item)return false;
    const t1: number = time * .15,
        t2: number = time * .1,
        t3: number = time - t1 - t2;
    item.visible = true;
    item.alpha = 0;
    const finished: boolean = await sequence(item, [
        [{ alpha: 1 }, { duration: t1, ease: easeLinear }],
        [{ alpha: 0 }, { delay: t2, duration: t3, ease: easeInOutQuad }]
    ]);
    if(finished)item.visible = false;
    return finished;
};

export async function animRipple(item: Container): Promise<void> {
    const ripple: Ripple = new Ripple(),
        transform: WorldTransform = particles.getWorldTransform(item);
    particles.addChild(ripple);
    ripple.position.set(transform.x, transform.y);
    await ripple.start({
        radius: BALL_SIZE * transform.s * .6,
        maxWidthFactor: 2,
        time: SECOND * .4
    });
    ripple.destroy({ children: true });
};

export function animCollectParts(item: any): Promise<void> {
    const tr: WorldTransform = particles.getWorldTransform(item),
        r: number = BALL_SIZE * tr.s * .1;
    particles.anim({
        x: tr.x,
        y: tr.y,
        count: 15,
        alpha: 1,
        size: {min: r, max: r * 2},
        time: {min: SECOND * .7, max: SECOND * 1.2},
        radius: 0,
        speed: {min: r * 5, max: r * 27},
        slowdown: 1.5,
        end: {
            alpha: 1,
            size: 0
        }
    });
    return Promise.resolve();
};