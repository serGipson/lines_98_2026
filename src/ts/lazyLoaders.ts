import { LazyObject } from "./modules/LazyObject";
import { storage } from "./modules/storages/storage";
import { ads } from "./modules/ads";
import { preloader } from "./modules/preloader";
import { loader } from "./modules/loader";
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