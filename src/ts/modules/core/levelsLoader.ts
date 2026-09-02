import { LazyObject } from "../LazyObject";
import { loader } from "../loader";
import { localization } from "../localization";

export class LevelsLoader {
    private lazyInit: LazyObject = new LazyObject(() => {
        return this.loadConfig();
    });

    constructor() {
        this.init();
    }

    public init(): Promise<void> {
        return this.lazyInit.init();
    }

    public async load(levelNumber: number): Promise<any> {
        await this.init();

        const fileName: string = this.getFileUrlByLevelNumber(levelNumber);

        return loader.load([fileName])
            .then((resources) => {
                const fileData: any = resources[fileName];
                return fileData[this.getLocalLevelNumber(levelNumber)];
            })
            .catch((error) => {
                console.error(error);
                return null;
            });
    }

    private loadConfig(): Promise<any> {
        return loader.loadResources(["levelsConfig"]);
    }

    private getFileUrlByLevelNumber(levelNumber: number): string {
        const realLevelNumber = this.getRealLevelNumber(levelNumber);
        return "./json/localizations/" + localization.getLang() + "/levels/levels_" + (Math.floor(realLevelNumber / this.getConfig().step) + 1) + ".json";
    }

    private getLocalLevelNumber(levelNumber: number): number {
        return this.getRealLevelNumber(levelNumber) % this.getConfig().step;
    }

    private getRealLevelNumber(levelNumber: number): number {
        const { step, count } = this.getConfig(),
            min: number = step,
            minCount: number = count - min;

        if(levelNumber < count) {
            return levelNumber;
        } else {
            return min + (levelNumber - count) % minCount;
        }
    }

    private getConfig(): any {
        return loader.getResource("levelsConfig");
    }
};

export const levelsLoader = new LevelsLoader();