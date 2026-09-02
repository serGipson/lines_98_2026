import { MAX_FPS } from "./constants";
import { AnimData } from "./interfaces";

const crjs: any = window["createjs"],
    Tween: any = crjs.Tween,
    Ease: any = crjs.Ease,
    animObj: object = {loop: false, override: true};

crjs.Ticker.timingMode = crjs.Ticker.RAF;
crjs.Ticker.maxFPS = MAX_FPS;

export {crjs, Tween, animObj, Ease};

export function animShowScale(data: AnimData): Promise<any> {
    const obj: any = data.object,
        t: number = data.time !== undefined ? data.time : 500;
    if(!obj)return Promise.resolve();

    return new Promise((resolve: Function) => {
        obj.scale.set(0);
        Tween.get(obj.scale, animObj)
            .wait(data.wait || 0)
            .to({x: 1, y: 1}, t, Ease.backOut)
            .call(() => {
                resolve();
            });
    });
}

export function animHideScale(data: AnimData): Promise<any> {
    const obj: any = data.object,
        t: number = data.time !== undefined ? data.time : 300;
    if(!obj)return Promise.resolve();

    return new Promise((resolve: Function) => {
        Tween.get(obj.scale, animObj)
            .wait(data.wait || 0)
            .to({x: 0, y: 0}, t, Ease.backIn)
            .call(() => {
                resolve();
            });
    });
}

export function animShowAlpha(data: AnimData): Promise<any> {
    const obj: any = data.object,
        t: number = data.time !== undefined ? data.time : 500;
    if(!obj)return Promise.resolve();

    obj.visible = true;
    obj.alpha = 0;

    return new Promise((resolve: Function) => {
        Tween.get(obj, animObj)
            .wait(data.wait || 0)
            .to({alpha: 1}, t)
            .call(() => {
                resolve();
            });
    });
};

export function animHideAlpha(data: AnimData): Promise<any> {
    const obj: any = data.object,
        t: number = data.time !== undefined ? data.time : 500;
    if(!obj)return Promise.resolve();

    return new Promise((resolve: Function) => {
        Tween.get(obj, animObj)
            .wait(data.wait || 0)
            .to({alpha: 0}, t)
            .call(() => {
                obj.visible = false;
                resolve();
            });
    });
};

export function packAnimToPromise(anim: any): Promise<any> {
    return new Promise((resolve: Function) => {
        anim.call(resolve);
    });
};

export function stopAnimations(item: any): void {
    Tween.removeTweens(item);
};