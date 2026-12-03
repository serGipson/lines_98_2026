import { MAX_FPS } from "./constants";

const crjs: any = window["createjs"],
    Tween: any = crjs.Tween,
    Ease: any = crjs.Ease,
    animObj: object = {loop: false, override: true};

crjs.Ticker.timingMode = crjs.Ticker.RAF;
crjs.Ticker.maxFPS = MAX_FPS;

export {crjs, Tween, animObj, Ease};

export function packAnimToPromise(anim: any): Promise<any> {
    return new Promise((resolve: Function) => {
        anim.call(resolve);
    });
};

export function stopAnimations(item: any): void {
    Tween.removeTweens(item);
};