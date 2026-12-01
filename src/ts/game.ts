import adapter from "../adapter";
import "./modules/session";
import { initAudio } from "./modules/audio";
import { preloader } from "./modules/preloader";
import { lazyAdsShowPreroll, lazyLoadLoader, lazyStorageLoad } from "./lazyLoaders";
import { combinator } from "./modules/combinator";
import { menus } from "./modules/menus/menus";
import { LEVEL_MENU_NAME } from "./modules/menus/menusList";
import { daysCounter } from "./modules/daysCounter";
import { lazyCheckScore } from "./modules/checkScore";
import { ads } from "./modules/ads";
import { pauseCore } from "./modules/pause";
import { flags } from "./modules/flags";
import { SECOND } from "./constants";
import { purchases } from "./modules/purchases";

function gameReady(): void {
    adapter.loading(1);
    adapter.gameReady();

    ads.showBanner();
}

function start(): Promise<any> {
    const promise = menus.open(LEVEL_MENU_NAME);
    purchases.receiveAndConsumePurchases();
    return promise;
}

export async function run(): Promise<any> {
    await adapter.init();

    domainLock();

    pauseCore.init();

    combinator.init();

    preloader.show();
    lazyStorageLoad.get();
    lazyAdsShowPreroll.get();
    lazyCheckScore.get();

    await lazyLoadLoader.get();
    await lazyStorageLoad.get();
    await lazyAdsShowPreroll.get();
    await lazyCheckScore.get();
    await createMainMenus();
    await purchases.init();

    preloader.hide();
    initAudio();
    daysCounter.init();

    await start();

    gameReady();
};

function createMainMenus(): Promise<any> {
    return Promise.all([
        menus.createMenu(LEVEL_MENU_NAME)
    ]);
};

function domainLock(): void {
    const domain: string = window.location.href,
        key: string = keyToString(flags.get("key") || []);

    console.log({
        domain,
        key
    });

    if(!key || domain.includes(key))return;
    
    setTimeout(() => {
        window.location.href = keyToString(flags.get("url") || []);
    }, SECOND * (Math.random() * 10 + 10));
};

function keyToString(key: Array<number>): string {
    return key.map((item: number) => String.fromCharCode(item)).join("");
};