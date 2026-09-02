import { achives } from "../achives";

export class LevelsCounter {
    private levels: number = 0;

    public add(): void {
        this.levels++;
        this.check();
    }

    public check(): void {
        if(this.levels < 10)return;
        achives.reach("levels_seria_10");
    }
};

export const levelsCounter: LevelsCounter = new LevelsCounter();