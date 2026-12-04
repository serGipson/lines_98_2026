import adapter from "../adapter";
import "./logic/session";
// Before any UI is built: where the UI takes textures and texts from.
import "./view/setupUi";
import { initAudio } from "./view/audio/audio";
import { preloader } from "./view/preloader";
import { lazyAdsShowPreroll, lazyLoadStartResources } from "./lazyLoaders";
import { mountLayers } from "./view/layers";
import { screens } from "./ui/screens";
import { MainScreen } from "./view/screens/MainScreen";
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

function start(): void {
    // The main screen never closes, so its promise isn't waited for.
    screens.open(MainScreen);
    purchases.receiveAndConsumePurchases();
}

async function run(): Promise<any> {
    // The PixiJS renderer is created asynchronously; nothing can be drawn before it exists.
    adapter.init();
    await stage.init();
    domainLock();

    pauseCore.init();
    mountLayers();
    listenForScreenRequests();

    preloader.show();
    storage.init();
    lazyAdsShowPreroll.get();
    lazyCheckScore.get();

    await lazyLoadStartResources.get();
    await storage.init();
    await lazyAdsShowPreroll.get();
    await lazyCheckScore.get();
    await purchases.init();

    preloader.hide();
    initAudio();
    daysCounter.init();

    start();

    gameReady();
};

let runPromise: Promise<any> | null = null;

export function runOnce(): Promise<any> {
    if(!runPromise) {
        runPromise = run();
    }
    return runPromise;
}