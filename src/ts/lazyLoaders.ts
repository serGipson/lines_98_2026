import { LazyObject } from "./logic/LazyObject";
import { storage } from "./logic/storages/storage";
import { ads } from "./logic/ads";
import { preloader } from "./view/preloader";
import { loader } from "./logic/loader";

export const lazyLoadStartResources = new LazyObject(async () => {
    await loader.init();
    await loader.loadStartResources((v: number) => {
        preloader.setProgress(v);
    });
});
export const lazyAdsShowPreroll = new LazyObject(async () => {
    await storage.init();
    await ads.showPreroll();
});