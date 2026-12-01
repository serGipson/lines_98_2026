import { animObj, Ease, packAnimToPromise, stopAnimations, Tween } from "../../animation";
import { BOTTOM, LEFT, PI, RIGHT, SECOND, TOP } from "../../constants";
import { absAngle, matchAngle } from "../../helpingFunctiouns";
import { Point } from "../../interfaces";
import { particles } from "../../modules/particles";
import { WorldTransform } from "../../modules/pixiBuilder";
import { Ripple } from "../../ui/Ripple";
import { Ball } from "./Ball";
import { BALL_RISED_SCALE, BALL_SIZE, BALL_UNRISED_SCALE, TILE_SIZE } from "./constants";

export function animMoveItemByTilesPoints(item: Ball, tilesPoints: Array<Point>): Promise<void> {
    return animMoveItem(item, tilesPoints.map((tilePoint: Point) => tilePointToPosition(tilePoint)));
};

export function animMoveItem(item: Ball, points: Array<Point>): Promise<void> {
    if(!item || points.length < 1)return Promise.resolve();

    const firstPoint: Point = points[0];
    item.position.set(firstPoint.x, firstPoint.y);

    item.parent?.addChild(item);

    if(points.length < 2)return Promise.resolve();

    const time: number = SECOND * .04,
        lastPoint: Point = points[points.length - 1],
        anim: any = Tween.get(item.position, animObj);

    points.slice(1, points.length).forEach((point: Point) => {
        anim.to({ x: point.x, y: point.y}, time);
    });

    anim.call(() => {
        item.position.set(lastPoint.x, lastPoint.y);
        animSqueeze(item, undefined, true);
    });

    return packAnimToPromise(anim);
};

export function tilePointToPosition(point: Point): Point {
    return {
        x: point.x * TILE_SIZE + TILE_SIZE * .5,
        y: point.y * TILE_SIZE + TILE_SIZE * .5
    };
};

export function animRise(item: any): Promise<any> {
    if(!item)return Promise.resolve();
    stopAnimations(item);

    const scale0: number = BALL_UNRISED_SCALE,
        scale1y: number = BALL_UNRISED_SCALE * .8,
        scale1x: number = BALL_UNRISED_SCALE * 1.2,
        scale2: number = BALL_RISED_SCALE;

    item.scale.set(scale0);
    const anim: any = Tween.get(item.scale, animObj)
        .to({x: scale1x, y: scale1y}, SECOND * .15, Ease.quadOut)
        .to({x: scale2, y: scale2}, SECOND * 1.2, Ease.elasticOut);
    return packAnimToPromise(anim);
};

export function animBorn(item: any): Promise<any> {
    if(!item)return Promise.resolve();
    stopAnimations(item);
    item.scale.set(0);
    const anim: any = Tween.get(item.scale, animObj)
        .to({x: BALL_UNRISED_SCALE, y: BALL_UNRISED_SCALE}, SECOND * 1.2, Ease.elasticOut);
    return packAnimToPromise(anim);
};

export function animWrong(item: any, side: string = RIGHT): Promise<any> {
    const isVertical: boolean = side === BOTTOM || side === TOP,
        move: any = Tween.get(item.position, animObj),
        d: number = BALL_SIZE * .36,
        scale: any = Tween.get(item.scale, animObj),
        t1: number = SECOND * .2,
        t2: number = SECOND * .9;

    move.to({[ isVertical ? "y" : "x" ]: d * (side === LEFT || side === TOP ? -1 : 1)}, t1);
    move.to({x: 0, y: 0}, t2, Ease.elasticOut);

    const scaleKeys: Array<string> = ["x", "y"];
    if(isVertical)scaleKeys.reverse();
    scale.wait(t1 * .5)
    scale.to({ [ scaleKeys[0] ]: .7, [ scaleKeys[1] ]: 1.3}, t1 * .5, Ease.quadOut);
    scale.to({x: 1, y: 1}, t2, Ease.elasticOut);

    return packAnimToPromise(move);
};

export function sideByPoints(from: Point, to: Point): string {
    const L: number = absAngle(matchAngle(from, to));
    if(L < PI * .25)return RIGHT;
    if(L < PI * .75)return BOTTOM;
    if(L < PI * 1.25)return LEFT;
    if(L < PI * 1.75)return TOP;
    return RIGHT;
};

export function animShake(item: any, time: number = SECOND): Promise<void> {
    if(!item)return Promise.resolve();
    stopAnimations(item);
    item.scale.set(1);
    const anim: any = Tween.get(item.scale, animObj)
        .to({x: 1.1, y: .9}, time, animShakeFunction);
    return packAnimToPromise(anim);
};

function animShakeFunction(x: number): number {
    return Math.sin(Math.pow(x, 1.5) * 10 * PI) * Math.pow(x, .5);
};

export function animSqueeze(item: any, time: number = SECOND, vertical: boolean = false): Promise<void> {
    if(!item)return Promise.resolve();
    stopAnimations(item);
    item.scale.set(1);
    const scaleKeys: Array<string> = ["x", "y"],
        ds: number = .15,
        t1: number = time * .1,
        t2: number = time - t1;
    if(vertical)scaleKeys.reverse();
    const anim: any = Tween.get(item.scale, animObj)
        .to({[ scaleKeys[0] ]: 1 + ds, [ scaleKeys[1] ]: 1 - ds}, t1, Ease.quadOut)
        .to({x: 1, y: 1}, t2, Ease.elasticOut);
    return packAnimToPromise(anim);
};

export function animRiseFlash(item: any, time: number = SECOND): Promise<void> {
    if(!item)return Promise.resolve();
    item.visible = true;
    item.alpha = 0;
    const anim: any = Tween.get(item, animObj)
        .to({alpha: 1}, time)
        .call(() => {
            item.visible = false;
        });
    return packAnimToPromise(anim);
};

export function animFlash(item: any, time: number = SECOND): Promise<void> {
    if(!item)return Promise.resolve();
    const t1: number = time * .15,
        t2: number = time * .1,
        t3: number = time - t1 - t2;
    item.visible = true;
    item.alpha = 0;
    const anim: any = Tween.get(item, animObj)
        .to({alpha: 1}, t1)
        .wait(t2)
        .to({alpha: 0}, t3, Ease.quadInOut)
        .call(() => {
            item.visible = false;
        });
    return packAnimToPromise(anim);
};

export function animRipple(item: any): Promise<void> {
    const ripple: Ripple = new Ripple(),
        tr: WorldTransform = particles.getWorldTransform(item);
    particles.addChild(ripple);
    ripple.position.set(tr.x, tr.y);
    return ripple.start({
        radius: BALL_SIZE * tr.s * .6,
        maxWidthFactor: 2,
        time: SECOND * .4
    });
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