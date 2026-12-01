import { Empty } from "../interfaces";

export class Events {
    private pull: any = {};

    constructor() {

    }

    public on(key: string, f: Function): Function {
        this.addEvent(key);
        this.getListenersFor(key)?.push(f);
        return f;
    }

    public once(key: string, f: Function): Function {
        this.addEvent(key);
        const sub: Function = (...args) => {
            this.offFor(key, sub);
            if(f)f(...args);
        };
        this.getListenersFor(key)?.push(sub);
        return sub;
    }

    public off(f: Function): void {
        Object.keys(this.pull).forEach((key: string) => {
            this.offFor(key, f);
        });
    }

    public offFor(key: string, f: Function): void {
        const arr: Array<Function> | Empty = this.getListenersFor(key);

        if(!arr || !arr.length)return;

        const n: number = arr.indexOf(f);

        if(n !== -1)arr.splice(n, 1);
    }

    public emit(key: string, ...args): void {
        const arr: Array<Function> = this.pull[key];
        if(arr)arr.slice().forEach(f => f.apply(f, args));
    }

    public clear(): void {
        this.pull = {};
    }

    public waiter(...events: Array<string>): Promise<any> {
        return Promise.all(events.map((key: string) => {
            return new Promise((resolve: any) => {
                this.once(key, resolve);
            });
        }));
    }

    private addEvent(key: string): void {
        if(!this.pull[key])this.pull[key] = [];
    }

    private getListenersFor(key: string): Array<Function> | null | undefined {
        return this.pull[key];
    }
};

export const events = new Events();