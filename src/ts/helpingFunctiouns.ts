import { Container, Text, Texture } from "pixi.js";
import { PromiseObject, Size } from "./interfaces";
import { BOTTOM, LEFT, RIGHT, TOP } from "./constants";
import { getBetween } from "./pureFunctions";

// Pure helpers moved to pureFunctions.ts; re-exported so existing imports keep working.
export * from "./pureFunctions";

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
    let row: number = getBetween(Math.round(Math.sqrt(areaSize.height * count * objectSize.width / objectSize.height / areaSize.width)), 1, count),//round
        col: number = getBetween(Math.ceil(count / row), 1, count);//ceil

    row-=Math.floor((row * col - count) / col);

    const dw: number = objectSize.width * col,
        dh: number = objectSize.height * row,
        s: number = Math.min(1, areaSize.width / dw, areaSize.height / dh),
        lastD: number = count % col,
        dx: number = -dw * .5,
        dy: number = -dh * .5;

    objects.forEach((el: any, i: number) => {
        const dx1 = dx + (lastD && (Math.floor(i / col) === (row - 1)) ? ((col - (count % col)) / 2) * objectSize.width : 0),
            y: number = objectSize.height * (Math.floor(i / col) + .5) + dy,
            x: number = objectSize.width * ((i % col) + .5) + dx1;
        el.position.set(x, y);
    });
    
    container.scale.set(s);
};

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
