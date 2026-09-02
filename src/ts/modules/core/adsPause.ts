import { IN_LEVEL_ADS_MIN_INTERVAL_FLAG } from "../../../adapterConstants";
import { MINUTE } from "../../constants";
import { getNewPromiseObject } from "../../helpingFunctiouns";
import { ads } from "../ads";
import { flags } from "../flags";
import { ADS_PAUSE_WINDOW_NAME, menus } from "../menus/menus";
import { pauseCore } from "../pause";

export class AdsPause {
    private lastTime: number = 0;
    private interval: number = (Number(flags.get(IN_LEVEL_ADS_MIN_INTERVAL_FLAG)) || 0) * MINUTE;

    public start(): void {
        this.updateLastTime();
    }

    public trigger(): void {
        if(!this.isReady())return;

        pauseCore.pause();

        this.callAds()
            .finally(() => {
                pauseCore.resume();
                this.updateLastTime();
            });
    }

    public isReady(): boolean {
        if(!this.interval)return false;
        return (Date.now() - this.lastTime) >= this.interval;
    }

    private updateLastTime(): void {
        this.lastTime = Date.now();
    }

    private callAds(): Promise<void> {
        return ads.showFullscreen();
        
        const { promise, resolve } = getNewPromiseObject();
        menus.open(ADS_PAUSE_WINDOW_NAME, resolve);
        return promise;
    }
};

export const adsPause: AdsPause = new AdsPause();