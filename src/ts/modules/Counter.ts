export class Counter {
    protected value: number = 0;

    private listeners: Array<Function> = [];

    constructor() {

    }

    public get(): number {
        return this.value;
    }

    public set(value: number): void {
        const oldValue: number = this.value;
        if(oldValue === value)return;
        this.value = value;
        this.callListeners(value - oldValue);
    }

    public add(value: number): void {
        this.set(this.get() + value);
    }

    public sub(value: number): void {
        this.add(-value);
    }

    public enough(value: number): boolean {
        return this.value >= value;
    }

    public clear(): void {
        this.value = 0;
    }

    public addListener(listener: Function): void {
        this.listeners.push(listener);
    }

    public removeListener(listener: Function): void {
        const index: number = this.listeners.indexOf(listener);
        if(index === -1)return;
        this.listeners.splice(index, 1);
    }

    private callListeners(d: number): void {
        this.listeners.forEach((listener: Function) => {
            listener(d);
        });
    }
};