import adapter from "../../adapter";
import { getNewPromiseObject } from "../helpingFunctiouns";
import { PromiseObject } from "../interfaces";
import { emitMechanicUnlocked } from "./gameEvents";

interface MechanicData {
    level: number;
    isAvailable?: () => boolean;
    callback?: () => void;
};

export const MOVES_MECHANIC_KEY: string = "moves";
export const EXTRA_MOVES_MECHANIC_KEY: string = "extra_moves";
export const EXTRA_BUBBLES_MECHANIC_KEY: string = "extra_bubbles";
export const TIPS_MECHANIC_KEY: string = "tips";
export const AUTO_COLLECT_MECHANIC_KEY: string = "auto_collect";

export const ACHIVES_MECHANIC_KEY: string = "achives";
export const LEADERBOARD_MECHANIC_KEY: string = "leaderboard";
export const SHOP_MECHANIC_KEY: string = "shop";
export const PIGGY_MECHANIC_KEY: string = "piggy";

const NOT_NOTIFIED_MECHANICS: Array<string> = [
    MOVES_MECHANIC_KEY,
    EXTRA_MOVES_MECHANIC_KEY
];

const MECHANICS_LIST: Record<string, MechanicData> = {
    [ACHIVES_MECHANIC_KEY]: {
        level: 2
    },
    [LEADERBOARD_MECHANIC_KEY]: {
        level: 3,
        isAvailable: () => adapter.leaderboards.isAvailable()
    },
    [PIGGY_MECHANIC_KEY]: {
        level: 10,
        isAvailable: () => adapter.purchase.isAvailable()
    }
};

export class Mechanics {
    public isAvailable(mechanicKey: string): boolean {
        const mechanicData: MechanicData | undefined = MECHANICS_LIST[mechanicKey];
        if(!mechanicData)return false;
        const isAvailable: boolean = mechanicData.isAvailable ? mechanicData.isAvailable() : true,
            isLevelAvailable: boolean = mechanicData.level <= this.getActualLevel();
        return isAvailable && isLevelAvailable;
    }

    public getActualMechanicsForLevel(level: number): Array<string> {
        return Object.keys(MECHANICS_LIST).filter((mechanicKey: string) => {
            if(NOT_NOTIFIED_MECHANICS.includes(mechanicKey))return false;
            return MECHANICS_LIST[mechanicKey]?.level === level && this.isAvailable(mechanicKey);
        });
    }

    public getActualLevel(): number {
        return 0;
    }

    public getMechanicsForActualLevel(): Array<string> {
        return this.getActualMechanicsForLevel(this.getActualLevel());
    }

    public async checkAndNotify(): Promise<void> {
        const mechanics: Array<string> = this.getMechanicsForActualLevel();

        while(mechanics.length > 0) {
            const promiseObject: PromiseObject = getNewPromiseObject(),
                mechanicData: MechanicData | undefined = MECHANICS_LIST[mechanics[0]];
            mechanicData?.callback?.();
            emitMechanicUnlocked({ mechanic: mechanics.shift() as string, onClose: () => promiseObject.resolve() });
            await promiseObject.promise;
        }
    }
};

export const mechanics: Mechanics = new Mechanics();