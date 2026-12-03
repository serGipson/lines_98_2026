import adapter from "../adapter";
import "./logic/session";
import { initAudio } from "./view/audio/audio";
import { preloader } from "./view/preloader";
import { lazyAdsShowPreroll, lazyLoadStartResources } from "./lazyLoaders";
import { combinator } from "./view/combinator";
import { menus } from "./view/menus/menus";
import { LEVEL_MENU_NAME } from "./view/menus/menusList";
import { listenForScreenRequests } from "./view/screens/screenRequests";
import { daysCounter } from "./logic/daysCounter";
import { lazyCheckScore } from "./logic/checkScore";
import { ads } from "./logic/ads";
import { pauseCore } from "./view/pause";
import { purchases } from "./logic/purchases";
import { domainLock } from "./domainlock";
import { stage } from "./view/stage";
import { storage } from "./logic/storages/storage";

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

async function run(): Promise<any> {
    // The PixiJS renderer is created asynchronously; nothing can be drawn before it exists.
    adapter.init();
    await stage.init();
    domainLock();

    pauseCore.init();
    combinator.init();
    listenForScreenRequests();

    preloader.show();
    storage.init();
    lazyAdsShowPreroll.get();
    lazyCheckScore.get();

    await lazyLoadStartResources.get();
    await storage.init();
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

let runPromise: Promise<any> | null = null;

export function runOnce(): Promise<any> {
    if(!runPromise) {
        runPromise = run();
    }
    return runPromise;
}