import { Counter } from "./Counter";

export class NaturalCounter extends Counter {
    public set(v: number): void {
        const integer: number = Math.round(v);
        if(integer !== v)console.warn("NaturalCounter.set: value is not integer. original value: " + v + ", rounded value: " + integer);
        super.set(Math.max(0, integer));
    }
};