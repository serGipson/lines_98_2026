import { Events } from "./events";
import { storage } from "./storages/storage";
import { GAIN_COINS_STORAGE_KEY, SPEND_COINS_STORAGE_KEY } from "./storages/storageItems";

const CHANGE_EVENT: string = "change";

export class Coins {
    private events: Events = new Events();

    constructor() {
        storage.events.on(SPEND_COINS_STORAGE_KEY, this.changeEvent.bind(this));
        storage.events.on(GAIN_COINS_STORAGE_KEY, this.changeEvent.bind(this));
    }

    public get(): number {
        return storage.get(GAIN_COINS_STORAGE_KEY) - storage.get(SPEND_COINS_STORAGE_KEY);
    }

    public add(count: number): void {
        this.change(count);
    }

    public subtract(count: number): void {
        this.change(-count);
    }

    public change(count: number): void {
        if(count === 0)return;
        if(count < 0) {
            storage.add(SPEND_COINS_STORAGE_KEY, Math.abs(count));
        } else {
            storage.add(GAIN_COINS_STORAGE_KEY, count);
        }
    }

    public has(count: number): boolean {
        return this.get() >= count;
    }

    public on(callback: (count: number) => void): void {
        this.events.on(CHANGE_EVENT, callback);
    }

    public off(callback: (count: number) => void): void {
        this.events.offFor(CHANGE_EVENT, callback);
    }

    private changeEvent(count: number): void {
        this.events.emit(CHANGE_EVENT, count);
    }
};

export const coins: Coins = new Coins();