import { DAY, SECOND } from "../constants";
import { achives } from "./achives";
import { serverTime } from "./serverTime";
import { storage } from "./storages/storage";
import { DAYS_HISTORY_STORAGE_KEY } from "./storages/storageItems";

const MAX_HISTORY_LENGTH: number = 50;

class DaysCounter {
    public init(): void {
        this.update();
    }

    public getToday(): number {
        return timeToAbsoluteDayNumber(this.getTime());
    }

    public getTime(): number {
        return serverTime.get();
    }

    public getTimeToNextDay(): number {
        const today: number = this.getToday(),
            tomorrow: number = today + 1;
        return tomorrow * DAY - this.getTime();
    }

    public update(): void {
        const history: Array<number> = this.getHistory();
        let changed: boolean = false;

        if(history.length >= 10) {
            achives.reach("days_10");
            changed = true;
        }
        if(this.matchMaxSeria(history) > 6) {
            achives.reach("days_seria_7");
            changed = true;
        }

        if(changed)storage.save();

        setTimeout(() => {
            this.update();
        }, this.getTimeToNextDay() + SECOND);
    }

    public getHistory(): Array<number> {
        const today: number = this.getToday(),
            history: Array<number> = storage.get(DAYS_HISTORY_STORAGE_KEY);

        if(!history.includes(today))history.push(today);

        while(history.length > MAX_HISTORY_LENGTH)history.shift();

        storage.set(DAYS_HISTORY_STORAGE_KEY, history);
        storage.localSave();
        
        return history;
    }

    public matchMaxSeria(history: Array<number>): number {
        let maxSeria: number = 0;
        let seria: number = 0;
        const reversedHistory: Array<number> = history.slice(0).reverse();

        for(let i: number = 0; i < reversedHistory.length - 1; i++) {
            const a: number = reversedHistory[i],
                b: number = reversedHistory[i + 1];

            if(Math.abs(a - b) === 1) {
                seria++;
            } else {
                maxSeria = Math.max(maxSeria, seria);
                seria = 0;
            }
        }

        return maxSeria;
    }
};

function timeToAbsoluteDayNumber(time: number): number {
    return Math.floor(time / DAY);
};

export const daysCounter: DaysCounter = new DaysCounter();