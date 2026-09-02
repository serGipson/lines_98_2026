import { Container, Text, Texture } from "pixi.js-legacy";
import { Point, PromiseObject, Size } from "./interfaces";
import { BOTTOM, LEFT, RIGHT, TOP } from "./constants";

export interface MakePixiButtonData {
    cb: Function,
    active?: Function,
    over?: Function,
    out?: Function,
    sound?: boolean
};

const link: any = document.createElement("a");
link.target = "_blank";

// --V 10

export function openLink(url: string = "#"): any {
    if(!link)return;
    link.href = url;
    link.click();
};

export function removeFromArray(el: any, arr: Array<any>): void {
    if(!el || !arr)return;
    const n: number = arr.indexOf(el);
    if(n === -1)return;
    arr.splice(n, 1);
};

export function cerberus(link: string, compl: Array<any>) {
    const real: string = window["location"]["href"],
        f: Function = (pre: string = "", n: number = 0) => {
            if(n >= compl.length)return !check(pre);

            const el: string | Array<string> = compl[n];

            if(typeof el === "string") {
                return f(pre + el, n + 1);
            } else {
                return el.every((str: string) => {
                    return f(pre + str, n + 1);
                });
            }
        },
        check: Function = (href: string) => {
            //@ts-ignore
            if(String.prototype.includes) {
                if(real.includes(href))return true;
            } else {
                if(real.indexOf(href) >= 0)return true;
            }

            return false;
        };

    if(!f())return;

    setTimeout(() => {
        const a = document.createElement("a");
        a.href = link;
        a.click();
    }, (Math.random() + 1) * 10000);
};

export function parseJSON(str?: any): any | null {
    let res: any = null;
    try {
        res = JSON.parse(str);
    } catch(e) {
        console.error(res);
    }

    return res;
};

export function callForEvery(arr: Array<any>, func: any): number {
    if(!arr || !func || !arr.length)return -1;
    for(let i: number = 0; i < arr.length; i+=1) {
        if(func(arr[i], i, arr))return 1;
    }
    return 0;
};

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

export function mixArray(arr: Array<any>): Array<any> {
    return arr.slice(0).sort(function(a, b){return 0.5 - Math.random()});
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

export function millisecondsToString(v: number, needSeconds: boolean = true): string {
    let res: string = "";
    const min: number = 2,
        second: number = 1000,
        minute: number = second * 60,
        hour: number = minute * 60;

    if(v < second * 0.1)return "00:00";

    v = Math.ceil(v / second) * second;

    const s: number = Math.floor((v % minute) / second),
        m: number = Math.floor((v % hour) / minute),
        h: number = Math.floor(v / hour),
        arr: Array<number> = [m];

    if(h > 0)arr.unshift(h);
    if(needSeconds)arr.push(s);

    arr.forEach((x: number, i: number) => {
        if(i > 0)res+=":";

        let str: string = String(x);

        while(str.length < min) {
            str = "0" + str;
        }

        res+=str;
    });

    return res;
};

export function getSafeParameter(object: any, ...way: Array<string | number>): any {
    let res: any = undefined,
        actual: any = object;

    try {
        if(way && way.length && Array.isArray(way)) {
            if(way.every((key: string | number) => {
                if(!actual)return false;
                actual = actual[key];
                return true;
            })) {
                res = actual;
            }
        }
    } catch(e) {
        console.error(e);
    }

    return res;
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

export function fitPixiObject(obj: any, w: number, h: number): void {
    if(!obj)return;
    obj.scale.set(1);
    obj.scale.set(Math.min(w / obj.width, h / obj.height));
};

export function fitPixiText(text: Text, w: number, h: number): void {
    if(!text)return;
    text.style.fontSize = h;
    fitPixiObject(text, w, h);
}

export function fitPixiSprite(sprite: any, w: number, h: number): void {
    if(!sprite)return;
    const texture: Texture = sprite.texture || Texture.EMPTY;
    sprite.scale.set(Math.min(w / texture.width, h / texture.height));
}

export function makePixiButtonFrom(btn: any, data: MakePixiButtonData): any {
    setPixiButtonInteractive(btn, true);

   const subActive: Function = () => {
       if(data.active)data.active();
   };

   btn.on('pointerdown', subActive);
   btn.on('touchstart', subActive);
   
   btn.on('click', data.cb);
   btn.on('touchend', data.cb);

   btn.on('pointerover', () => {
       if(data.over)data.over();
   });

   if(data.out)btn.on('pointerout', data.out);

   return btn;
}

export function setPixiButtonInteractive(btn: any, v: boolean = false): void {
    btn.eventMode = v ? "dynamic" : "none";
    btn.cursor = v ? "pointer" : "none";
}

export function matchUiWidthMargin(fullWidth: number): number {
    return Math.min(20, fullWidth * .03);
};

export function formatDataTo(data: any, type?: string): any {
    switch(type) {
        case "number":
            return Number(data) || 0;
        case "string":
            return String(data) || "";
        case "object":
            if(typeof data === "string") {
                return parseJSON(data) || {};
            } else {
                return data || {};
            }
        case "array":
            if(typeof data === "string") {
                return parseJSON(data) || [];
            } else {
                return data || [];
            }
        case "boolean":
            return Boolean(data) || false;
        default:
            return data;
    }
};

export function getParamsForGET(...keys: Array<string>): any {
    if(!keys.length)return;

    try {
        const params: any = new URLSearchParams(window.location.search);
        if(keys.length === 1) {
            return params.get(keys[0]);
        } else {
            const res: any = {};
            keys.forEach((key: string) => {
                res[key] = params.get(key);
            });
            return res;
        }
    } catch(e) {
        console.error("URLSearchParams not supported");
    }

    return false;
};

export function setPromisesTimer(v: number): Promise<any> {
    return new Promise((resolve: Function) => {
        setTimeout(() => {
            resolve();
        }, v);
    });
};

export function factorial(n: number): number {
    if(n === 0)return 1;
    return n * factorial(n - 1);
};

export function arrangementPixiObjects({
    container,
    objects,
    areaSize,
    objectSize
}: {
    container: Container,
    objects: Array<any>,
    areaSize: Size,
    objectSize: Size
}): void{
    if(!container || !objects?.length)return;

    const count: number = objects.length;
    let row: number = getBetween(Math.round(Math.sqrt(areaSize.h * count * objectSize.w / objectSize.h / areaSize.w)), 1, count),//round
        col: number = getBetween(Math.ceil(count / row), 1, count);//ceil

    row-=Math.floor((row * col - count) / col);

    const dw: number = objectSize.w * col,
        dh: number = objectSize.h * row,
        s: number = Math.min(1, areaSize.w / dw, areaSize.h / dh),
        lastD: number = count % col,
        dx: number = -dw * .5,
        dy: number = -dh * .5;

    objects.forEach((el: any, i: number) => {
        const dx1 = dx + (lastD && (Math.floor(i / col) === (row - 1)) ? ((col - (count % col)) / 2) * objectSize.w : 0),
            y: number = objectSize.h * (Math.floor(i / col) + .5) + dy,
            x: number = objectSize.w * ((i % col) + .5) + dx1;
        el.position.set(x, y);
    });
    
    container.scale.set(s);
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

export function getNewPromiseObject(): PromiseObject {
    let promiseCallback: {resolve: any, reject: any} = {resolve: null, reject: null};
    const promise: Promise<any> = new Promise((resolve, reject) => {
        promiseCallback.resolve = resolve;
        promiseCallback.reject = reject;
    });
    return {promise, ...promiseCallback};
};

export function getOppositeSide(side: string): string {
    switch(side) {
        case BOTTOM:
            return TOP;
        case LEFT:
            return RIGHT;
        case RIGHT:
            return LEFT;
        default:
            return BOTTOM;
    }
};

export function getParamsFromGET(key: string): any {
    try {
        const params: any = new URLSearchParams(window.location.search);
        if(params.has(key)) {
            return decodeURI(params.get(key));
        }
    } catch(e) {
        console.error(e);
    }

    return undefined;
}
