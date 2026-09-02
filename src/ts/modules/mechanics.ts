import adapter from "../../adapter";
import { PI, SECOND } from "../constants";
import { getNewPromiseObject } from "../helpingFunctiouns";
import { Point, PromiseObject } from "../interfaces";
import { BoosterButton } from "../ui/buttons/BoosterButton";
import { bottomPanel } from "./bottomPanel";
import { coinsPanel } from "./coinsPanel";
import { handInfo } from "./handInfo";
import { localization } from "./localization";
import { menus, OPEN_NEW_MECHANIC_WINDOW_NAME } from "./menus/menus";
import { stepsCounter } from "./stepsCounter";
import { LEVEL_STORAGE_KEY, storage } from "./storages/storage";

interface InfoData {
    getPoint: () => Point;
    angle?: number;
    duration?: number;
    stats?: any;
};

interface MechanicData {
    level: number;
    isAvailable?: () => boolean;
    info?: InfoData;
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

function getPointForMoves(radiusFactor: number = 1): Point {
    const width: number = stepsCounter.getWidth(),
        height: number = stepsCounter.getHeight(),
        radius: number = Math.min(width, height) * .5,
        x0: number = stepsCounter.x,
        y0: number = stepsCounter.y;
    return {
        x: x0 + width * .5 + radius * radiusFactor,
        y: y0 + height * .5
    };
};

function getPointForBooster(booster: string): Point {
    const button: BoosterButton | undefined = bottomPanel.getBoosterButton(booster),
        globalPoint: Point = button?.getGlobalPosition() || {x: 0, y: 0},
        height: number = button?.getHeight() || 0;

    return {
        x: globalPoint.x,
        y: globalPoint.y - (height * .4)
    };
};

const MECHANICS_LIST: Record<string, MechanicData> = {
    [MOVES_MECHANIC_KEY]: {
        level: 2,
        info: {
            stats: {
                steps: 1
            },
            getPoint: () => getPointForMoves(.7),
            angle: 0,
            duration: SECOND * 10
        }
    },
    [EXTRA_MOVES_MECHANIC_KEY]: {
        level: 3,
        info: {
            stats: {
                correctSteps: 1
            },
            getPoint: () => getPointForMoves(),
            angle: 0,
            duration: SECOND * 10
        }
    },
    [EXTRA_BUBBLES_MECHANIC_KEY]: {
        level: 4,
        info: {
            getPoint: () => getPointForBooster(EXTRA_BUBBLES_MECHANIC_KEY),
            angle: -PI * .5,
            duration: SECOND * 10
        }
    },
    [TIPS_MECHANIC_KEY]: {
        level: 6,
        info: {
            getPoint: () => getPointForBooster(TIPS_MECHANIC_KEY),
            angle: -PI * .5,
            duration: SECOND * 10
        }
    },
    [AUTO_COLLECT_MECHANIC_KEY]: {
        level: 8,
        info: {
            getPoint: () => getPointForBooster(AUTO_COLLECT_MECHANIC_KEY),
            angle: -PI * .5,
            duration: SECOND * 10
        }
    },

    [ACHIVES_MECHANIC_KEY]: {
        level: 2
    },
    [SHOP_MECHANIC_KEY]: {
        level: 5,
        callback: () => {
            coinsPanel.shopIsAvailable();
        }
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
    public tryShowInfo(levelNumber: number, stats?: any): void {
        this.showInfo(this.findMechanicKeyForInfo(levelNumber, stats));
    }

    private findMechanicKeyForInfo(levelNumber: number, stats?: any): string | undefined {
        for(const mechanicKey in MECHANICS_LIST) {
            const mechanicData: MechanicData | undefined = MECHANICS_LIST[mechanicKey];
            if(!mechanicData || !mechanicData.info || mechanicData.level !== levelNumber)continue;
            if(mechanicData.info.stats) {
                if(!Object.keys(mechanicData.info.stats).every((statKey: string) => stats?.[statKey] === mechanicData?.info?.stats?.[statKey]))continue;
            }
            return mechanicKey;
        }
        return undefined;
    }

    public showInfo(mechanicKey?: string): void {
        if(!mechanicKey)return;
        const mechanicData: MechanicData | undefined = MECHANICS_LIST[mechanicKey];
        if(!mechanicData)return;
        const infoData: InfoData | undefined = mechanicData.info;
        if(!infoData)return;

        this.hideInfo();

        handInfo.show({
            point: infoData.getPoint(),
            angle: infoData.angle,
            duration: infoData.duration,
            notification: {
                title: localization.get("mechanic_info_" + mechanicKey),
                duration: infoData.duration
            }
        });

        mechanicData.info = undefined;
    }

    public hideInfo(): void {
        handInfo.hide();
    }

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
        return storage.get(LEVEL_STORAGE_KEY) + 1;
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
            menus.open(OPEN_NEW_MECHANIC_WINDOW_NAME, mechanics.shift(), promiseObject.resolve);
            await promiseObject.promise;
        }
    }
};

export const mechanics: Mechanics = new Mechanics();