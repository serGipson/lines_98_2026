/**
 * Helper functions with no DOM or PixiJS dependencies.
 * Safe to import from game logic and from unit tests running in plain Node.
 */

import { Point } from "./interfaces";

export function getRnd(min: number = 0, max: number = 1, decimals: number = 4) {
    const str = (Math.random() * (max - min) + min).toFixed(decimals);
    return parseFloat(str);
};

export function getRndInteger(min: number, max: number): number {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1) ) + min;
};

export function cloneObject(obj: any): any {
    if(!obj)return obj;

    if(typeof obj !== "object")return obj;

    try {
        if(Array.isArray(obj)) {
            return obj.map(cloneObject);
        } else {
            return Object.keys(obj).reduce((res: any, key: string) => {
                res[key] = cloneObject(obj[key]);
                return res;
            }, {});
        }
    } catch(e) {
        return obj
    }
};

export function matchCenter(p1: Point, p2: Point): Point {
    if(!p1 || !p2)return {x: 0, y: 0};
    return {x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2};
};

export function matchDistance(p1: Point, p2: Point): number {
    if(!p1 || !p2)return 0;
    return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
};

export function matchAngle(p1: Point, p2: Point): number {
    if(!p1 || !p2)return 0;
    return Math.atan2(p2.y - p1.y, p2.x - p1.x);
};

/** A shuffled copy: every order is equally likely (Fisher–Yates). */
export function mixArray<T>(array: Array<T>): Array<T> {
    const result: Array<T> = array.slice(0);
    for(let index = result.length - 1; index > 0; index--) {
        const other: number = Math.floor(Math.random() * (index + 1));
        [result[index], result[other]] = [result[other], result[index]];
    }
    return result;
};

export function uniqueArray(arr: Array<any>): Array<any> {
    return arr.reduce((acc: Array<any>, el: any) => {
        if(!acc.includes(el))acc.push(el);
        return acc;
    }, []);
};

export function compareArrays(a: Array<any>, b: Array<any>): boolean {
    if(!a || !b)return false;
    if(a.length !== b.length)return false;
    return a.every((el: any, i: number) => el === b[i]);
};

export function isBetween(v: number, a: number, b: number, d: number = 0.001): boolean {
    const min: number = Math.min(a, b) - d,
        max: number = Math.max(a, b) + d;
    return (v >= min && v <= max);
};

export function getBetween(v: number, a: number, b: number): number {
    const min: number = Math.min(a, b),
        max: number = Math.max(a, b);

    return Math.min(Math.max(min, v || 0), max);
};

export function absAngle(L: number): number {
    const B: number = L % (Math.PI * 2);
    if(B > 0) {
        return B;
    } else {
        return Math.PI * 2 + B;
    }
};

export function factorial(n: number): number {
    if(n === 0)return 1;
    return n * factorial(n - 1);
};

export function clonePoint(point: Point): Point {
    return {x: point.x, y: point.y};
};

export function addPoints(...points: Array<Point>): Point {
    return points.reduce((acc: Point, point: Point) => {
        return {x: acc.x + point.x, y: acc.y + point.y};
    }, {x: 0, y: 0});
};

export function subPoints(...points: Array<Point>): Point {
    return points.reduce((acc: Point, point: Point, index: number) => {
        if(index === 0) return clonePoint(point);
        return {x: acc.x - point.x, y: acc.y - point.y};
    }, {x: 0, y: 0});
};

export function equalsPoints(...points: Array<Point>): boolean {
    const p0: Point = points[0];
    return points.every((p: Point) => {
        return p.x === p0.x && p.y === p0.y;
    });
};

export function multiplePoints(point1: Point, point2: Point): Point {
    return {x: point1.x * point2.x, y: point1.y * point2.y};
}
