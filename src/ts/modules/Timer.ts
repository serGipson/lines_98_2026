import { getNewPromiseObject } from "../helpingFunctiouns";
import { PromiseObject } from "../interfaces";
import { events } from "../modules/events";
import { serverTime } from "./serverTime";

export class Timer {
    private endTime: number = 0;
    private active: boolean = false;

    private updateCallback: any = null;

    private finishPromise: PromiseObject | null = null;

    constructor() {
        this.initEvents();
    }

    public isActive(): boolean {
        return this.active;
    }

    public start(time: number, updateCallback: any = null): Promise<void> {
        this.updateCallback = updateCallback;
        this.finishPromise = getNewPromiseObject();
        this.endTime = this.getNow() + time;
        this.play();
        return this.finishPromise.promise;
    }

    public play(): void {
        this.active = true;
    }

    public pause(): void {
        this.active = false;
    }

    public stop(): void {
        this.pause();
        this.endTime = 0;
        this.callUpdateCallback();
        this.callFinishCallback(false);
    }

    private initEvents(): void {
        events.on("update", this.update.bind(this));
    }

    private update(): void {
        if(!this.isActive())return;
        this.callUpdateCallback();
        if(this.isFinished()) {
            this.callFinishCallback(true);
            this.stop();
        }
    }

    private callUpdateCallback(): void {
        this.updateCallback?.(this.getRemainingTime());
    }

    private callFinishCallback(isSuccess: boolean = false): void {
        if(!this.finishPromise)return;
        const promiseObject: PromiseObject | null = this.finishPromise;
        this.finishPromise = null;
        promiseObject[isSuccess ? "resolve" : "reject"]();
    }

    public getRemainingTime(): number {
        return Math.max(0, this.endTime - this.getNow());
    }

    private isFinished(): boolean {
        return this.endTime < this.getNow();
    }

    private getNow(): number {
        return serverTime.get();
    }
};