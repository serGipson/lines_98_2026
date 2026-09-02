import adapter from "../adapter";
import "./modules/session";
import { initAudio } from "./modules/audio";
import { preloader } from "./modules/preloader";
import { lazyAdsShowPreroll, lazyLoadLoader, lazyStorageLoad } from "./lazyLoaders";
import { combinator } from "./modules/combinator";
import { LEVEL_MENU_NAME, MAIN_MENU_NAME, menus } from "./modules/menus/menus";
import { daysCounter } from "./modules/daysCounter";
import { lazyCheckScore } from "./modules/checkScore";
import { shop } from "./modules/shop/shop";
import { ads } from "./modules/ads";
import { pauseCore } from "./modules/pause";
import { flags } from "./modules/flags";
import { SECOND } from "./constants";

function gameReady(): void {
    adapter.loading(1);
    adapter.gameReady();

    ads.showBanner();
}

function start(): Promise<any> {
    const promise = menus.open(LEVEL_MENU_NAME);
    shop.receiveAndConsumePurchases();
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
    await shop.init();

    //debug();

    preloader.hide();
    initAudio();
    daysCounter.init();

    await start();

    gameReady();
};

function createMainMenus(): Promise<any> {
    return Promise.all([
        menus.createMenu(MAIN_MENU_NAME),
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

/*
function debug(): void {
    debugLevel();
    debugCoins();
};

function debugLevel(): void {
    const level: number = getParamsFromGET("level");
    if(level === undefined)return;
    storage.set(LEVEL_STORAGE_KEY, Math.max((Number(level) || 1) - 1, 0));
};

function debugCoins(): void {
    const v: number = getParamsFromGET("coins");
    if(v === undefined)return;
    coins.add(Number(v) || 0);
};
*/