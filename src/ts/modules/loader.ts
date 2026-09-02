import FontFaceObserver from "fontfaceobserver";
import { Assets, AssetsClass, Texture } from "pixi.js-legacy";
import { events } from "./events";
import { localization } from "./localization";
import { Sound, sound } from "./sound";
import { Music, music } from "./music";
import adapter from "../../adapter";
import { uniqueArray } from "../helpingFunctiouns";
import { LazyObject } from "./LazyObject";
import { flags } from "./flags";

declare const __webpack_hash__: string;

export const STARTED_RESOURCES_LOADED_EVENT = "started_resources_loaded";
const HASH: string = __webpack_hash__ || String(Date.now());
const OFF_JSON_HASH: boolean = flags.getBoolean("off_json_hash");
console.log("HASH: ", HASH);
const CONFIG_FILE_URL = "json/config.json" + (OFF_JSON_HASH ? "" : "?v=" + HASH);

export class Loader {
    private assets: AssetsClass = Assets;
    private resources: any = null;
    private configFileUrl: string = CONFIG_FILE_URL;
    private dir: string = "";

    private lazyInit: LazyObject = new LazyObject(() => {
        return Promise.all([ adapter.init(), this.loadConfigFile() ]);
    });

    constructor(isMatchPath: boolean = false) {
        if(isMatchPath)this.mathPathToDir();
    }

    public init(): Promise<any> {
        return this.lazyInit.get();
    }

    private loadConfigFile(): Promise<any> {
        return this.assets.load(this.configFileUrl)
            .then(() => {
                this.resources = this.getConfig()?.resources || {};
                return true;
            });
    }

    public loadStartResources(cb?: any): Promise<any> {
        return this.init()
            .then(() => Promise.all([
                this.loadSounds(),
                this.loadFonts(), 
                this.loadResources(this.getFirstResourcesList(), cb)
            ]))
            .then((res: any) => {
                events.emit(STARTED_RESOURCES_LOADED_EVENT);
                return res;
            });
    }

    public getTexture(texture: string, frame?: string): Texture {
        const data: any = this.getResource(texture);

        try {
            if(frame) {
                return (data ? data.textures[frame] : null) || Texture.EMPTY;
            } else {
                return (data ? data : null) || Texture.EMPTY;
            }
        } catch(e) {
            console.error(e);
            return Texture.EMPTY;
        }
    }

    public getResource(key: string): any {
        return this.getFromCache(this.keyToUrl(key));
    }

    public getFromCache(url: string): any {
        return this.assets.cache.get(this.generAbsoluteUrl(url));
    }

    public keyToUrl(key: string): string {
        if(!this.resources)return "";
        if(!this.resources[key]) {
            console.error("Resource not found: " + key);
            return "";
        };
        let url: string = this.matchUrl(this.resources[key]);
        if(!url)return "";
        const needHash = !OFF_JSON_HASH && (url.split(".").pop()?.toLowerCase() || "") === "json";
        return url + (needHash ? ("?v=" + HASH) : "");
    }

    private matchUrl(url: string): string {
        return url.replaceAll("${lang}", localization.getLang())
            .replaceAll("${images_url}", adapter.getFlag("images_url"))
            .replaceAll("${configs_url}", adapter.getFlag("images_url"));
    }

    public async loadResourcesPackage(packageName: Array<string> | string, progressFunc?: any): Promise<any> {
        await this.init();
        const packages: Array<string> = Array.isArray(packageName) ? packageName : [packageName],
            resources: Array<string> = uniqueArray(packages.map((p: string) => this.getResourcesFromPackage(p)).flat());
        return this.loadResources(resources, progressFunc);
    }

    private getResourcesFromPackage(packageName: string): Array<string> {
        return this.getConfig()?.["resources_packages"][packageName]?.reduce((iter: any, key: string) => {
            if(key.startsWith(">")) {
                iter.push(...this.getResourcesFromPackage(key.substring(1)));
            } else {
                iter.push(key);
            }
            return iter;
        }, []) || [];
    }

    public async loadResources(arr: Array<string>, progressFunc?: any): Promise<any> {
        await this.init();
        return this.load(arr.map((key: string) => this.keyToUrl(key)), progressFunc);
    }

    public load(arr: Array<string>, progressFunc?: any): Promise<any> {
        if(!arr || !arr.length)return Promise.resolve();
        const absoluteArr: Array<string> = arr.map((url: string) => this.generAbsoluteUrl(url)),
            newArr: Array<string> = this.keepOnlyNewResources(absoluteArr);

        if(!newArr.length) {
            const obj: any = arr.reduce((iter: any, url: string) => {
                iter[url] = this.assets.cache.get(this.generAbsoluteUrl(url));
                return iter;
            }, {});
            return Promise.resolve(obj);
        }

        return this.assets.load(newArr, progressFunc)
            .then((res: any) => {
                const obj: any = arr.reduce((iter: any, key: string) => {
                    iter[key] = res[this.generAbsoluteUrl(key)];
                    return iter;
                }, {});
                return obj;
            });
    }

    private keepOnlyNewResources(arr: Array<string>): Array<string> {
        return arr.filter((key: string) => !this.assets.cache.has(key));
    }

    public generAbsoluteUrl(url: string): string {
        if(this.isAbsoluteUrl(url))return url;

        while(url.charAt(0) === "." || url.charAt(0) === "/") {
            url = url.substring(1);
        }
        return this.dir + url;
    }

    public isAbsoluteUrl(url: string): boolean {
        return url.includes("http://") || url.includes("https://");
    }

    private mathPathToDir(): void {
        let path = window.location.origin + window.location.pathname;

        const regex = /^(.*)\/([^.]+(\.([^\/?#]+))+)(\?[^#]*)?(#.*)?$/;
        const match = path.match(regex);

        if (match !== null) {
            const { [1]:dirname, [2]:file, [4]:ext } = match;
            path = dirname;
        }

        if(path.charAt(path.length - 1) !== "/")path+="/";
        this.dir = path;
        this.configFileUrl = this.dir + CONFIG_FILE_URL;
    }

    public remove(arr: Array<string>): void {
        this.removeResources(arr.map((key: string) => this.keyToUrl(key)));
    }

    public removeResources(arr: Array<string>): void {
        if(!arr || !arr.length)return;
        arr.forEach((url: string) => {
            this.assets.cache.remove(url);
        });
    }

    private getFirstResourcesList(): Array<string> {
        return this.getConfig()?.["resources_packages"]?.["first"] || [];
    }

    public getConfig(): any {
        return this.getFromCache(this.configFileUrl);
    }

    private loadSounds(): Promise<any> {
        return Promise.all([
                this._loadSounds(sound, this.getFirstSounds()),
                this._loadSounds(music, this.getMusics())
            ])
            .then(() => {
                this._loadSounds(sound, this.getRestSounds());
            });
    }

    private _loadSounds(core: Sound | Music, data: any): Promise<any> {
        if(!core || !data)return Promise.reject();

        const arr: Array<any> = [];

        Object.keys(data).forEach((key: string) => {
            arr.push(core.add(key, data[key]));
        });

        return Promise.all(arr);
    }

    private getSounds(): any {
        return this.getConfig()?.sounds || {};
    }

    private getFirstSoundsKeys(): Array<string> {
        return this.getConfig()?.["first_load_sounds"] || [];
    }

    private getFirstSounds(): any {
        const allSounds: any = this.getSounds(),
            firstList: Array<string> = this.getFirstSoundsKeys();

        return Object.keys(allSounds).reduce((iter: any, key: string) => {
            if(firstList.includes(key))iter[key] = allSounds[key];
            return iter;
        }, {});
    }

    private getRestSounds(): any {
        const allSounds: any = this.getSounds(),
            firstList: Array<string> = this.getFirstSoundsKeys();

        return Object.keys(allSounds).reduce((iter: any, key: string) => {
            if(!firstList.includes(key))iter[key] = allSounds[key];
            return iter;
        }, {});
    }

    private getMusics(): any {
        return this.getConfig()?.musics || {};
    }

    private loadFonts(): Promise<any> {
        const fonts: any = this.getConfig()?.fonts;
        if (!fonts) {
            return Promise.resolve();
        }
        const container = document.getElementsByTagName('head')[0],
            observer: Array<any> = [];

        Object.keys(fonts).forEach((key: string) => {
            const url = fonts[key],
                s = document.createElement('style');
            //s.type = "text/css";
            s.appendChild(document.createTextNode("@font-face {font-family: " + key + "; src: url(" + url + ");" + "}"));
            container.appendChild(s);
            observer.push(new FontFaceObserver(key).load());
        });

        return Promise.all(observer)
            .then(() => true)
            .catch((err: any) => {
                console.warn("Failed to load font", err);
                return Promise.resolve(false);
            });
    }
};

export const loader = new Loader(flags.get("need_match_local_url"));