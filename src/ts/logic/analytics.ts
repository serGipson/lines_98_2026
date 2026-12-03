import adapter from "../../adapter";
import { SHOW_INTERSTITIAL_ADS_GOAL, FAILED_INTERSTITIAL_ADS_GOAL, SHOW_REWARDED_ADS_GOAL, FAILED_REWARDED_ADS_GOAL, REWARDED_RECEIVED_GOAL, SHOW_BANNER_ADS_GOAL, FAILED_BANNER_ADS_GOAL, OPEN_LEADERBOARD_GOAL } from "./AnalyticsGoals";

export class Analytics {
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

    public openLeaderboard(): void {
        this.reachGoal(OPEN_LEADERBOARD_GOAL);
    }
};

export const analytics: Analytics = new Analytics();
