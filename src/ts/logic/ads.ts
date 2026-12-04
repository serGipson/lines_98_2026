import adapter from "../../adapter";
import { DURATION_FIRST_FULLSCREEN_FLAG, FULLSCREEN_ADV_INTERVAL_FLAG } from "../../adapterConstants";
import { MINUTE, SECOND } from "../constants";
import { analytics } from "./analytics";
import { flags } from "./flags";
import { loaderOverlay } from "../view/overlays/LoaderOverlay";
import { localization } from "./localization";
import { notifications } from "../view/notifications";
import { muteAllSounds, sound, unmuteAllSounds } from "../view/audio/sound";
import { storage } from "./storages/storage";
import { BEST_SCORE_STORAGE_KEY } from "./storages/storageItems";

let lastTimeOfError: number = 0;
const ERROR_DELAY: number = SECOND;
const BEGGINER_SCORE: number = 10;

let lastTimeOfFullscreen: number = 0;
const FULLSCREEN_MIN_INTERVAL: number = flags.get(FULLSCREEN_ADV_INTERVAL_FLAG) || 0;

export class Ads {
    constructor() {
        adapter.init().then(() => {
            if(flags.getBoolean(DURATION_FIRST_FULLSCREEN_FLAG)) {
                lastTimeOfFullscreen = Date.now() - MINUTE;
            }
        });
    }

    public isNewUser(): boolean {
        return storage.get(BEST_SCORE_STORAGE_KEY) <= 1;
    }

    public showPreroll(): Promise<void> {
        if(this.isNewUser())return Promise.resolve();
        return adapter.advertising.showPreroll()
            .catch(() => {});
    }

    public showReward(): Promise<void> {
        return this.showThisAd(() => adapter.advertising.showRewarded())
            .then(() => {
                analytics.showRewardedAds();
                analytics.rewardedReceived();
            })
            .catch(() => {
                analytics.failedRewardedAds();
                this.rewardError();
                return Promise.reject();
            });
    }

    private rewardError(): void {
        sound.play({
            key: "wrong"
        });
        const now: number = Date.now();
        if(now - lastTimeOfError < ERROR_DELAY)return;
        lastTimeOfError = now;
        notifications.add({
            title: localization.get("error_reward"),
            duration: ERROR_DELAY
        });
    }

    public isBeginner(): boolean {
        return storage.get(BEST_SCORE_STORAGE_KEY) <= BEGGINER_SCORE;
    }

    public showFullscreen(): Promise<void> {
        if(this.isBeginner())return Promise.resolve();

        const now: number = Date.now();
        if(now - lastTimeOfFullscreen < FULLSCREEN_MIN_INTERVAL)return Promise.resolve();
        lastTimeOfFullscreen = now;
        
        return this.showThisAd(() => adapter.advertising.showInterstitial())
            .then(() => {
                analytics.showInterstitialAds();
            })
            .catch(() => {
                analytics.failedInterstitialAds();
            });
    }

    public showBanner(): void {
        if(this.isBeginner())return;
        adapter.advertising.showBanner()
            .then(() => {
                analytics.showBannerAds();
            })
            .catch(() => {
                analytics.failedBannerAds();
            });
    }

    public hideBanner(): void {
        adapter.advertising.hideBanner()
            .catch(() => {});
    }

    private showThisAd(func: () => Promise<void>): Promise<void> {
        this.prepareForAd();
        return func()
            .finally(() => {
                this.finishAd();
            });
    }

    private prepareForAd(): void {
        this.offSounds();
        this.showLoader();
    }

    private finishAd(): void {
        this.hideLoader();
        this.onSounds();
    }

    private showLoader(): void {
        loaderOverlay.show();
    }

    private hideLoader(): void {
        loaderOverlay.hide();
    }

    private offSounds(): void {
        muteAllSounds();
    }

    private onSounds(): void {
        unmuteAllSounds();
    }
};

export const ads: Ads = new Ads();