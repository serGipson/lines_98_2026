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
    item.animSqueeze(true);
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

    const squashed: Point = { x: BALL_UNRISED_SCALE * 1.2, y: BALL_UNRISED_SCALE * .8 };

    item.scale.set(BALL_UNRISED_SCALE);
    return sequence(item.scale, [
        [squashed, { duration: SECOND * .15, ease: easeOutQuad }],
        [{ x: BALL_RISED_SCALE, y: BALL_RISED_SCALE }, { duration: SECOND * 1.2, ease: easeOutElastic }]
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
        jumpTime: number = SECOND * .2,
        wobbleTime: number = SECOND * .9,
        squeezed: Point = isVertical ? { x: 1.3, y: .7 } : { x: .7, y: 1.3 };

    tweens.stop(item.position);
    tweens.stop(item.scale);
    sequence(item.scale, [
        [squeezed, { delay: jumpTime * .5, duration: jumpTime * .5, ease: easeOutQuad }],
        [{ x: 1, y: 1 }, { duration: wobbleTime, ease: easeOutElastic }]
    ]);
    return sequence(item.position, [
        [isVertical ? { y: distance } : { x: distance }, { duration: jumpTime, ease: easeLinear }],
        [{ x: 0, y: 0 }, { duration: wobbleTime, ease: easeOutElastic }]
    ]);
};

export function sideByPoints(from: Point, to: Point): string {
    const angle: number = absAngle(matchAngle(from, to));
    if(angle < PI * .25)return RIGHT;
    if(angle < PI * .75)return BOTTOM;
    if(angle < PI * 1.25)return LEFT;
    if(angle < PI * 1.75)return TOP;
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
    const squeeze: number = .15,
        squeezeTime: number = time * .1,
        wobbleTime: number = time - squeezeTime,
        squeezed: Point = vertical ? { x: 1 - squeeze, y: 1 + squeeze } : { x: 1 + squeeze, y: 1 - squeeze };
    return sequence(item.scale, [
        [squeezed, { duration: squeezeTime, ease: easeOutQuad }],
        [{ x: 1, y: 1 }, { duration: wobbleTime, ease: easeOutElastic }]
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
    const showTime: number = time * .15,
        holdTime: number = time * .1,
        fadeTime: number = time - showTime - holdTime;
    item.visible = true;
    item.alpha = 0;
    const finished: boolean = await sequence(item, [
        [{ alpha: 1 }, { duration: showTime, ease: easeLinear }],
        [{ alpha: 0 }, { delay: holdTime, duration: fadeTime, ease: easeInOutQuad }]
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

export function animCollectParts(item: Container): Promise<void> {
    const transform: WorldTransform = particles.getWorldTransform(item),
        partSize: number = BALL_SIZE * transform.s * .1;
    particles.anim({
        x: transform.x,
        y: transform.y,
        count: 15,
        alpha: 1,
        size: {min: partSize, max: partSize * 2},
        time: {min: SECOND * .7, max: SECOND * 1.2},
        radius: 0,
        speed: {min: partSize * 5, max: partSize * 27},
        slowdown: 1.5,
        end: {
            alpha: 1,
            size: 0
        }
    });
    return Promise.resolve();
};