import { PromiseObject } from "./interfaces";

// Pure helpers moved to pureFunctions.ts; re-exported so existing imports keep working.
export * from "./pureFunctions";

export function parseJSON(str?: any): any | null {
    let res: any = null;
    try {
        res = JSON.parse(str);
    } catch(e) {
        console.error(res);
    }

    return res;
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

export function setPromisesTimer(v: number): Promise<any> {
    return new Promise((resolve: Function) => {
        setTimeout(() => {
            resolve();
        }, v);
    });
};

export function getNewPromiseObject(): PromiseObject {
    let promiseCallback: {resolve: any, reject: any} = {resolve: null, reject: null};
    const promise: Promise<any> = new Promise((resolve, reject) => {
        promiseCallback.resolve = resolve;
        promiseCallback.reject = reject;
    });
    return {promise, ...promiseCallback};
};
