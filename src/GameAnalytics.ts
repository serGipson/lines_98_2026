import * as gaModule from "gameanalytics";
import BaseAnalytics from "./BaseAnalytics";
import { FAILED_BANNER_ADS_GOAL, FAILED_INTERSTITIAL_ADS_GOAL, FAILED_REWARDED_ADS_GOAL, FINISH_LEVEL_GOAL, REWARDED_RECEIVED_GOAL, SHOW_BANNER_ADS_GOAL, SHOW_INTERSTITIAL_ADS_GOAL, SHOW_REWARDED_ADS_GOAL, START_NEW_LEVEL_GOAL } from "./ts/modules/AnalyticsGoals";

const GAME_KEY: string = "273b27c95164b8971cc78a466e53cdfe";
const GAME_SECRET: string = "ed7524c4caba68fe461cde1a496bd1246df609b7";

type EGAProgressionStatus = {
    Start: string;
    Complete: string;
    Fail: string;
};

type EGAAdAction = {
    Show: string;
    FailedShow: string;
    RewardReceived: string;
    Clicked: string;
};

type EGAAdType = {
    RewardedVideo: string;
    Interstitial: string;
    Banner: string;
};

type GameAnalyticsSdk = {
    GameAnalytics: {
        setEnabledInfoLog?: (enabled: boolean) => void;
        configureBuild?: (build: string) => void;
        initialize: (gameKey: string, gameSecret: string) => void;
        addDesignEvent?: (eventId: string) => void;
        addProgressionEvent?: (status: string, p1: string, p2?: string, p3?: string, score?: number) => void;
        addAdEvent?: (action: string, type: string, adSdkName: string, adPlacement: string) => void;
    };
    EGAProgressionStatus: EGAProgressionStatus;
    EGAAdAction: EGAAdAction;
    EGAAdType: EGAAdType;
};

function getSdk(): GameAnalyticsSdk | null {
    const npmSdk = gaModule as unknown as GameAnalyticsSdk;
    if(npmSdk?.GameAnalytics) {
        return npmSdk;
    }

    const ga = (window as any).gameanalytics;
    if(ga?.GameAnalytics) {
        return ga;
    }
    return null;
}

export default class GameAnalytics extends BaseAnalytics {
    private inited = false;

    public init(): void {
        if(this.inited) {
            return;
        }

        if(!GAME_KEY || !GAME_SECRET) {
            console.warn("<GameAnalytics> game key or secret is empty");
            return;
        }

        const sdk = getSdk();
        if(!sdk) {
            console.warn("<GameAnalytics> SDK is not found on window.gameanalytics");
            return;
        }

        try {
            const version = process.env.NODE_ENV === "development" ? "android-dev" : "android-prod";
            sdk.GameAnalytics.setEnabledInfoLog?.(process.env.NODE_ENV === "development");
            sdk.GameAnalytics.configureBuild?.(version);
            sdk.GameAnalytics.initialize(GAME_KEY, GAME_SECRET);
            this.inited = true;
            console.log("<GameAnalytics> initialized");
        } catch(e) {
            console.error("<GameAnalytics> init error", e);
        }
    }

    public reachGoal(goal: string, ...args: Array<any>): void {
        if(!goal) {
            return;
        }

        if(!this.ensureInited()) {
            return;
        }

        try {
            switch(goal) {
                case START_NEW_LEVEL_GOAL:
                    this.progressionStart(args[0]);
                    break;
                case FINISH_LEVEL_GOAL:
                    this.progressionComplete(args[0]);
                    break;
                case SHOW_INTERSTITIAL_ADS_GOAL:
                    this.trackAdShow("interstitial", "interstitial_default");
                    break;
                case FAILED_INTERSTITIAL_ADS_GOAL:
                    this.trackAdFailedShow("interstitial", "interstitial_default");
                    break;
                case SHOW_REWARDED_ADS_GOAL:
                    this.trackAdShow("rewarded_video", "rewarded_default");
                    break;
                case FAILED_REWARDED_ADS_GOAL:
                    this.trackAdFailedShow("rewarded_video", "rewarded_default");
                    break;
                case REWARDED_RECEIVED_GOAL:
                    this.trackAdRewardReceived("rewarded_default");
                    break;
                case SHOW_BANNER_ADS_GOAL:
                    this.trackAdShow("banner", "banner_default");
                    break;
                case FAILED_BANNER_ADS_GOAL:
                    this.trackAdFailedShow("banner", "banner_default");
                    break;
                default:
                    getSdk()?.GameAnalytics.addDesignEvent?.(`goal:${goal}`);
                    break;
            }
        } catch(e) {
            console.error("<GameAnalytics> design event error", goal, e);
        }
    }

    public progressionStart(levelNumber: number): void {
        this.sendProgression("Start", levelNumber);
    }

    public progressionComplete(levelNumber: number): void {
        this.sendProgression("Complete", levelNumber);
    }

    public trackAdShow(adType: "rewarded_video" | "interstitial" | "banner", placement: string): void {
        this.sendAdEvent("Show", adType, placement);
    }

    public trackAdFailedShow(adType: "rewarded_video" | "interstitial" | "banner", placement: string): void {
        this.sendAdEvent("FailedShow", adType, placement);
    }

    public trackAdRewardReceived(placement: string): void {
        this.sendAdEvent("RewardReceived", "rewarded_video", placement);
    }

    private ensureInited(): boolean {
        if(!this.inited) {
            this.init();
        }
        return this.inited;
    }

    private sendProgression(statusName: "Start" | "Complete" | "Fail", levelNumber: number): void {
        if(!this.ensureInited()) {
            return;
        }

        try {
            const sdk = getSdk();
            const status = sdk?.EGAProgressionStatus?.[statusName];
            if(!sdk || !status) {
                return;
            }

            const level = `level_${levelNumber + 1}`;
            sdk.GameAnalytics.addProgressionEvent?.(status, "main", level);
        } catch(e) {
            console.error("<GameAnalytics> progression error", statusName, levelNumber, e);
        }
    }

    private sendAdEvent(
        actionName: "Show" | "FailedShow" | "RewardReceived" | "Clicked",
        adTypeName: "rewarded_video" | "interstitial" | "banner",
        placement: string
    ): void {
        if(!this.ensureInited()) {
            return;
        }

        try {
            const sdk = getSdk();
            if(!sdk) {
                return;
            }

            const adTypeMap = {
                rewarded_video: sdk.EGAAdType?.RewardedVideo,
                interstitial: sdk.EGAAdType?.Interstitial,
                banner: sdk.EGAAdType?.Banner
            };

            const action = sdk.EGAAdAction?.[actionName];
            const adType = adTypeMap[adTypeName];
            if(!action || !adType) {
                return;
            }

            sdk.GameAnalytics.addAdEvent?.(action, adType, "cordova", placement || "default");
        } catch(e) {
            console.error("<GameAnalytics> ad event error", actionName, adTypeName, placement, e);
        }
    }
};