import adapter from "../../adapter";
import { SECOND } from "../constants";
import { localization } from "./localization";
import { storage } from "./storages/storage";
import { SHOW_INTERSTITIAL_ADS_GOAL, FAILED_INTERSTITIAL_ADS_GOAL, SHOW_REWARDED_ADS_GOAL, FAILED_REWARDED_ADS_GOAL, REWARDED_RECEIVED_GOAL, SHOW_BANNER_ADS_GOAL, FAILED_BANNER_ADS_GOAL, OPEN_SHOP_GOAL, OPEN_COLLECTION_GOAL, USE_HINT_GOAL, NOT_ENOUGH_COINS_FOR_HINT_GOAL, FREE_COINS_GOAL, BUY_GOAL, BUY_FOR_MONEY_GOAL, BUY_FOR_COINS_GOAL, USE_BONUS_GOAL, OPEN_PIGGY_BANK_WINDOW_GOAL, SHOW_REWARDED_ADS_FOR_PIGGY_BANK_GOAL, START_NEW_LEVEL_GOAL, FINISH_LEVEL_GOAL, OPEN_LEADERBOARD_GOAL, OPEN_CALENDAR_LEADERBOARD_GOAL, OPEN_CALENDAR_COLLECTION_GOAL, CALENDAR_DOUBLE_REWARD_GOAL, CALENDAR_BUY_DAY_GOAL, CALENDAR_MONTH_FINISH_GOAL, CALENDAR_TODAY_FINISH_GOAL } from "./AnalyticsGoals";

export const URL: string = "https://bbb.dra.games/api/stats/level/${lang}/save-stats";

export class Analytics {
    constructor() {

    }

    public init(): void {
        adapter.analytics?.init();
    }

    public reachGoal(goal: string, ...args: Array<any>): void {
        adapter.analytics?.reachGoal(goal, ...args);
    }

    public showInterstitialAds(): void {
        this.reachGoal(SHOW_INTERSTITIAL_ADS_GOAL);
    }

    public failedInterstitialAds(): void {
        this.reachGoal(FAILED_INTERSTITIAL_ADS_GOAL);
    }

    public showRewardedAds(): void {
        this.reachGoal(SHOW_REWARDED_ADS_GOAL);
    }

    public failedRewardedAds(): void {
        this.reachGoal(FAILED_REWARDED_ADS_GOAL);
    }

    public rewardedReceived(): void {
        this.reachGoal(REWARDED_RECEIVED_GOAL);
    }

    public showBannerAds(): void {
        this.reachGoal(SHOW_BANNER_ADS_GOAL);
    }

    public failedBannerAds(): void {
        this.reachGoal(FAILED_BANNER_ADS_GOAL);
    }

    public openShop(): void {
        this.reachGoal(OPEN_SHOP_GOAL);
    }

    public openCollection(): void {
        this.reachGoal(OPEN_COLLECTION_GOAL);
    }

    public useHint(): void {
        this.reachGoal(USE_HINT_GOAL);
    }

    public notEnoughCoinsForHint(): void {
        this.reachGoal(NOT_ENOUGH_COINS_FOR_HINT_GOAL);
    }

    public freeCoins(): void {
        this.reachGoal(FREE_COINS_GOAL);
    }

    public buy(itemId: string): void {
        this.reachGoal(BUY_GOAL.replace("${itemId}", itemId));
    }

    public buyForMoney(): void {
        this.reachGoal(BUY_FOR_MONEY_GOAL);
    }

    public buyForCoins(): void {
        this.reachGoal(BUY_FOR_COINS_GOAL);
    }

    public openLeaderboard(): void {
        this.reachGoal(OPEN_LEADERBOARD_GOAL);
    }

    public useBonus(type: string): void {
        this.reachGoal(USE_BONUS_GOAL.replace("${type}", type));
    }

    public openPiggyBankWindow(): void {
        this.reachGoal(OPEN_PIGGY_BANK_WINDOW_GOAL);
    }

    public showRewardedAdsForPiggyBank(): void {
        this.reachGoal(SHOW_REWARDED_ADS_FOR_PIGGY_BANK_GOAL);
    }

    public startLevel(levelNumber: number = 0): void {
        this.reachGoal(START_NEW_LEVEL_GOAL, levelNumber);
        if(!this.canSend())return;
        const levelData: any = this.getLevelData(levelNumber, "start");
        levelData.add.started = 1;
        this.sendLevelData(levelData);
    }

    public endLevel(levelNumber: number = 0, time: number = 0): void {
        this.reachGoal(FINISH_LEVEL_GOAL, levelNumber);
        if(!this.canSend())return;
        const levelData: any = this.getLevelData(levelNumber, "finish");
        levelData.add.time = [Math.round(time / SECOND)];
        levelData.add.finished = 1;
        this.sendLevelData(levelData);
    }

    public like(level_id: number): void {
        this.sendLevelData({
            game_code: adapter.getGameCode(),
            level_id,
            add: {
                "liked": 1
            }
        });
    }

    public buyDay(): void {
        this.reachGoal(CALENDAR_BUY_DAY_GOAL);
    }

    public completeToday(): void {
        this.reachGoal(CALENDAR_TODAY_FINISH_GOAL);
    }

    public completeMonth(): void {
        this.reachGoal(CALENDAR_MONTH_FINISH_GOAL);
    }

    public openCalendarLeaderboard(): void {
        this.reachGoal(OPEN_CALENDAR_LEADERBOARD_GOAL);
    }

    public openCalendarCollection(): void {
        this.reachGoal(OPEN_CALENDAR_COLLECTION_GOAL);
    }

    public calendarDoubleReward(): void {
        this.reachGoal(CALENDAR_DOUBLE_REWARD_GOAL);
    }

    public canSend(): boolean {
        return !!(adapter.getGameCode() && adapter.player.getId());
    }

    private getLevelData(levelNumber: number = 0, sufix: string = ""): any {
        const level_id: number = levelNumber + 1;
        return {
            game_code: adapter.getGameCode(),
            level_id,
            add: {
                
            },
            set: {
                
            }
        };
    }

    private sendLevelData(data: any): void {
        console.log("Analytics sendLevelData", data);
        this.request(URL.replaceAll("${lang}", localization.getLang()), JSON.stringify(data))
            .then(() => {
                console.log("Analytics sendLevelData success", data);
            })
            .catch((error: any) => {
                console.warn("Analytics sendLevelData error", data, error);
            });
    }

    public request(url: string, data: any = null, contentType: string = "application/json"): Promise<any> {
        return new Promise((resolve: Function, reject: Function) => {
            const req = new XMLHttpRequest();
            req.open('POST', url, true);
            req.setRequestHeader("Content-type", contentType);

            req.onreadystatechange = (aEvt) => {
                if (req.readyState == 4) {
                    console.log(req.status, req.responseText);
                    if(req.status == 200) {
                        resolve(JSON.parse(req.responseText));
                    } else {
                        reject();
                    }
                }
            };
    
            req.send(data);
        });
    }
};

export const analytics: Analytics = new Analytics();