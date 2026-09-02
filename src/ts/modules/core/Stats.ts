import { cloneObject } from "../../helpingFunctiouns";

export interface StatsInterface {
    [key: string]: number;
}

export class Stats {
    private stats: StatsInterface = {};

    public addStat(key: string, value: number = 1): void {
        this.stats[key] = (this.stats[key] || 0) + value;
    }

    public clear(): void {
        this.stats = {};
    }

    public getStats(): StatsInterface {
        return cloneObject(this.stats);
    }
};