import { MINUTE } from "../constants";
import { lazyStorageLoad } from "../lazyLoaders";
import { serverTime } from "./serverTime";
import { DEPOSIT_HEARTS_STORAGE_KEY, EXTRA_LIFES_STORAGE_KEY, LIFES_STORAGE_KEY, storage } from "./storages/storage";

export const MAX_LIFES_COUNT: number = 5;
const RESTORE_LIFE_TIME: number = MINUTE * 30;

export class LifesLogic {
    constructor() {
        this.checkDepositLife();
    }

    private async checkDepositLife(): Promise<void> {
        await lazyStorageLoad.get();

        const depositLife: number = storage.get(DEPOSIT_HEARTS_STORAGE_KEY);
        if(depositLife === 0)return;
        this.subLife();
        this.restoreDepositLife();
        storage.save();
    }

    public depositLife(): void {
        storage.set(DEPOSIT_HEARTS_STORAGE_KEY, 1);
    }

    public restoreDepositLife(): void {
        if(storage.get(DEPOSIT_HEARTS_STORAGE_KEY) === 0)return;
        storage.set(DEPOSIT_HEARTS_STORAGE_KEY, 0);
    }

    public getLifesCount(): number {
        return MAX_LIFES_COUNT - this.getLifesData().length + storage.get(EXTRA_LIFES_STORAGE_KEY);
    }

    private getLifesData(): Array<number> {
        return storage.get(LIFES_STORAGE_KEY).filter((time: number) => serverTime.get() < (time + RESTORE_LIFE_TIME));
    }

    public subLife(): void {
        if(storage.get(EXTRA_LIFES_STORAGE_KEY) > 0) {
            storage.add(EXTRA_LIFES_STORAGE_KEY, -1);
        } else {
            storage.set(LIFES_STORAGE_KEY, [ ...this.getLifesData(), serverTime.get()]);
        }
    }

    public getTimeToRestoreLife(): number {
        const lifes: Array<number> = this.getLifesData();
        if(lifes.length === 0)return 0;
        return lifes[0] + RESTORE_LIFE_TIME - serverTime.get();
    }

    public addLifes(count: number = 1): void {
        for(let i: number = 0; i < count; i++) {
            this.addLife();
        }
        storage.save();
    }

    private addLife(): void {
        const lifesData: Array<number> = this.getLifesData();
        if(!lifesData.length) {
            this.addExtraLife();
            return;
        }

        lifesData.shift();
        storage.set(LIFES_STORAGE_KEY, lifesData);
    }

    private addExtraLife(): void {
        storage.add(EXTRA_LIFES_STORAGE_KEY, 1);
    }
};

export const lifesLogic: LifesLogic = new LifesLogic();