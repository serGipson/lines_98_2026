import adapter from "../../adapter";
import { LEVEL_STORAGE_KEY, storage } from "./storages/storage";

export const BONUS_SHOP: string = "shop";
export const BONUS_PIG: string = "pig";
export const BONUS_ROULETTE: string = "roulette";
export const BONUS_MINI_GAMES: string = "mini_games";
export const BONUS_LEADERBOARD: string = "leaderboard";

export const BONUS_EXTRA_CONTAINER_LEVEL: number = 2;
export const BONUS_LEADERBOARD_LEVEL: number = 3;
export const BONUS_BACKWARD_LEVEL: number = 5;
export const BONUS_PIG_LEVEL: number = 7;
export const BONUS_ROULETTE_LEVEL: number = 8;
export const BONUS_MIX_CONTAINER_LEVEL: number = 11;
export const BONUS_SHOP_LEVEL: number = 13;
export const BONUS_MINI_GAMES_LEVEL: number = 15;

interface BonusData {
    level: number,
    image: { texture: string, frame: string },
    isAvailable: () => boolean
};

export class Bonuses {
    private bonuses: { [key: string]: BonusData } = {
        [BONUS_LEADERBOARD]: {
            level: BONUS_LEADERBOARD_LEVEL,
            image: { texture: "ui", frame: "goblet" },
            isAvailable: () => adapter.leaderboard.isAvailable()
        },
        [BONUS_PIG]: {
            level: BONUS_PIG_LEVEL,
            image: { texture: "ui", frame: "pig" },
            isAvailable: () => adapter.purchase.isAvailable()
        },
        [BONUS_SHOP]: {
            level: BONUS_SHOP_LEVEL,
            image: { texture: "ui", frame: "shop" },
            isAvailable: () => true
        },
        [BONUS_ROULETTE]: {
            level: BONUS_ROULETTE_LEVEL,
            image: { texture: "ui", frame: "roulette_icon" },
            isAvailable: () => true//!flags.getFlagBoolean(OFF_REWARDED_AD_FLAG_NAME)
        },
        [BONUS_MINI_GAMES]: {
            level: BONUS_MINI_GAMES_LEVEL,
            image: { texture: "ui", frame: "mini_games_icon" },
            isAvailable: () => true
        }
    };

    constructor() {
        //
    }

    public isAvailable(bonus: string): boolean {
        return this.getBonus(bonus).isAvailable();
    }

    public isOpened(bonus: string): boolean {
        return this.isAvailable(bonus) && this.getActualLevel() >= this.getBonus(bonus).level;
    }

    public isOpenedNow(bonus: string): boolean {
        return this.isAvailable(bonus) && this.getActualLevel() === this.getBonus(bonus).level;
    }

    public getBonus(bonus: string): BonusData {
        return this.bonuses[bonus];
    }

    public getActualBonus(): string | undefined {
        const level: number = this.getActualLevel();
        return Object.keys(this.bonuses).find((bonus: string) => {
            const bonusData = this.getBonus(bonus);
            return bonusData && bonusData.isAvailable() && level === bonusData.level;
        });
    }

    public hasBonus(bonus: string): boolean {
        return this.bonuses[bonus] !== undefined;
    }

    private getActualLevel(): number {
        return storage.get(LEVEL_STORAGE_KEY);
    }
};

export const bonuses: Bonuses = new Bonuses();