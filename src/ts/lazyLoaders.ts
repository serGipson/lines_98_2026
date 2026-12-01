import { LazyObject } from "./logic/LazyObject";
import { storage } from "./logic/storages/storage";
import { ads } from "./logic/ads";
import { preloader } from "./view/preloader";
import { loader } from "./logic/loader";
import adapter from "../adapter";

export const lazyLoadLoader = new LazyObject(async () => {
    await adapter.init();
    await loader.init();
    await loader.loadStartResources((v: number) => {
        preloader.setProgress(v);
    });
});
export const lazyStorageLoad = new LazyObject(() => storage.load());
export const lazyAdsShowPreroll = new LazyObject(async () => {
    await lazyStorageLoad.get();
    await ads.showPreroll();
});