import FontFaceObserver from "fontfaceobserver";
import { Assets, type AssetsManifest, Spritesheet, Texture } from "pixi.js";
import "@pixi/sound";
import { events } from "./events";
import { localization } from "./localization";
import adapter from "../../adapter";
import { uniqueArray } from "../helpingFunctiouns";
import { flags } from "./flags";
import { LazyModule } from "./LazyModule";
import type {
    AudioSpriteName,
    BundleName,
    ClipName,
    FrameName,
    ImageName,
    ResourceName,
    SpritesheetName,
} from "../../res/resources";

export const STARTED_RESOURCES_LOADED_EVENT = "started_resources_loaded";
const HASH: string = __BUILD_HASH__ || String(Date.now());
const OFF_JSON_HASH: boolean = flags.getBoolean("off_json_hash");
console.log("HASH: ", HASH);
const jsonVersion = (url: string): string => url + (OFF_JSON_HASH ? "" : "?v=" + HASH);

/** Game config (hand-written) and the AssetPack manifest (generated from origins/). */
const CONFIG_FILE_URL = "json/config.json";
const RESOURCES_DIR = "res/";
const MANIFEST_FILE = "manifest.json";

/** Package names (config.resources.packages) that are loaded before the game starts. */
const START_PACKAGE = "first";

export interface GameConfig {
    default_language: string;
    languages: Record<string, string>;
    fonts?: Record<string, string>;
    /** Url of the localization texts; `${lang}` is replaced with the current language. */
    texts?: string;
    resources?: {
        /** Package -> AssetPack bundles (or other packages, prefixed with ">"). */
        packages?: Record<string, Array<string>>;
    };
    [key: string]: any;
}

/**
 * Loads game resources through PixiJS Assets:
 *   - resources live in bundles built by AssetPack from origins/ (src/res/manifest.json);
 *   - sounds in those bundles are registered in @pixi/sound under their names;
 *   - audio sprite clips are found by name (sound.play({ key: "click" })), see getClipSprite;
 *   - names are typed (src/res/resources.ts, generated), so typos fail the typecheck.
 */
export class Loader extends LazyModule {
    private configFileUrl: string = CONFIG_FILE_URL;
    private dir: string = "";
    private assetsInit: Promise<void> | null = null;
    /** True once the manifest is known, so unknown names can be told apart from not-loaded ones. */
    private manifestReady: boolean = false;
    /** Audio sprite clip -> name of the audio sprite that contains it (from the manifest). */
    private clipSprites: Map<string, string> = new Map();

    constructor(isMatchPath: boolean = false) {
        super();
        if (isMatchPath) this.matchPathToDir();
    }

    protected async _init(): Promise<any> {
        // Assets.init must run once, before the first Assets.load, otherwise the manifest is ignored.
        // Kept separately because _init may be retried after a failure.
        this.assetsInit ??= this.initAssets();
        await this.assetsInit;
        this.manifestReady = true;
        return Promise.all([adapter.init(), Assets.load(this.generAbsoluteUrl(jsonVersion(this.configFileUrl)))]);
    }

    private async initAssets(): Promise<void> {
        const basePath = this.generAbsoluteUrl(RESOURCES_DIR);
        // Fetched here (not by Assets) because the loader also needs the audio sprite clips from it.
        const response = await fetch(basePath + jsonVersion(MANIFEST_FILE));
        if (!response.ok) throw new Error(`Failed to load the resources manifest: ${response.status}`);
        const manifest: AssetsManifest = await response.json();
        this.readClipSprites(manifest);
        await Assets.init({ basePath, manifest });
    }

    private readClipSprites(manifest: AssetsManifest): void {
        manifest.bundles.forEach((bundle) => {
            // AssetPack always writes bundle assets as an array.
            (bundle.assets as Array<any>).forEach((asset: any) => {
                const sprites = asset.data?.sprites;
                if (!sprites) return;
                const aliases: Array<string> = Array.isArray(asset.alias) ? asset.alias : [asset.alias];
                const name = aliases.reduce((best, alias) => (alias.length < best.length ? alias : best));
                Object.keys(sprites).forEach((clip: string) => this.clipSprites.set(clip, name));
            });
        });
    }

    /** The audio sprite a clip belongs to, e.g. "click" -> "sfx"; undefined for single sounds. */
    public getClipSprite(clip: ClipName | string): AudioSpriteName | undefined {
        return this.clipSprites.get(clip) as AudioSpriteName | undefined;
    }

    public getConfig(): GameConfig {
        const url = this.generAbsoluteUrl(jsonVersion(this.configFileUrl));
        return Assets.cache.has(url) ? Assets.get(url) : (undefined as any);
    }

    // ---- loading ----

    /** Loads everything the game needs before it starts. */
    public async loadStartResources(onProgress?: (progress: number) => void): Promise<any> {
        await this.init();
        const res = await Promise.all([
            this.loadFonts(),
            this.loadTexts(),
            this.loadResourcesPackage(START_PACKAGE, onProgress),
        ]);
        events.emit(STARTED_RESOURCES_LOADED_EVENT);
        return res;
    }

    /** Loads AssetPack bundles (folders tagged {m} in origins/). */
    public async loadBundle(names: BundleName | Array<BundleName>, onProgress?: (progress: number) => void): Promise<any> {
        await this.init();
        return Assets.loadBundle(names, onProgress);
    }

    /** Starts loading bundles in the background (e.g. the next screen), without blocking. */
    public async backgroundLoadBundle(names: BundleName | Array<BundleName>): Promise<void> {
        await this.init();
        return Assets.backgroundLoadBundle(names);
    }

    /** Loads a package from config.resources.packages: a named group of bundles. */
    public async loadResourcesPackage(
        packageName: Array<string> | string,
        onProgress?: (progress: number) => void,
    ): Promise<any> {
        await this.init();
        const packages: Array<string> = Array.isArray(packageName) ? packageName : [packageName];
        const bundles = uniqueArray(packages.map((name: string) => this.getBundlesFromPackage(name)).flat());
        if (!bundles.length) return {};
        return Assets.loadBundle(bundles, onProgress);
    }

    private getBundlesFromPackage(packageName: string): Array<string> {
        const list: Array<string> = this.getConfig()?.resources?.packages?.[packageName] || [];
        if (!list.length) console.error("Resource package not found: " + packageName);
        return list.flatMap((name: string) =>
            name.startsWith(">") ? this.getBundlesFromPackage(name.substring(1)) : [name],
        );
    }

    /** Loads single resources by name (any name from the manifest). */
    public async loadResources(names: Array<ResourceName>, onProgress?: (progress: number) => void): Promise<any> {
        await this.init();
        return Assets.load(names, onProgress);
    }

    /** Loads arbitrary urls that are not part of the manifest (e.g. ./images/loader.png). */
    public async load(urls: Array<string>, onProgress?: (progress: number) => void): Promise<any> {
        await this.init();
        return Assets.load(urls.map((url: string) => this.generAbsoluteUrl(url)), onProgress);
    }

    public async unloadBundle(names: BundleName | Array<BundleName>): Promise<void> {
        await this.init();
        return Assets.unloadBundle(names);
    }

    // ---- access ----

    /** A loaded resource by name (texture, spritesheet, sound, json). */
    public getResource<T = any>(name: ResourceName | string): T {
        return Assets.cache.has(name) ? Assets.get<T>(name) : (undefined as T);
    }

    /** Typed texture access: getTexture("ui", "close") or getTexture("dark_gradient"). */
    public getTexture<S extends SpritesheetName>(sheet: S, frame: FrameName<S>): Texture;
    public getTexture(image: ImageName): Texture;
    public getTexture(name: string, frame?: string): Texture {
        return this.findTexture(name, frame);
    }

    /**
     * Untyped texture access for names that come from data (skins, configs).
     * Returns Texture.EMPTY (and logs) when the resource isn't loaded or doesn't exist.
     */
    public findTexture(name: string, frame?: string): Texture {
        if (!Assets.cache.has(name)) {
            // Not loaded yet is normal (views are often built before their bundle arrives);
            // a name that isn't in the manifest at all is a bug.
            if (this.manifestReady && !Assets.resolver.hasKey(name)) this.reportMissing(name);
            return Texture.EMPTY;
        }
        const data: any = Assets.get(name);
        if (!frame) return data instanceof Texture ? data : Texture.EMPTY;
        if (!(data instanceof Spritesheet)) {
            console.error(`Not a spritesheet: ${name}`);
            return Texture.EMPTY;
        }
        // Frames keep their file extension in the atlas ("close.png"); names in code don't.
        const texture = data.textures[frame] ?? data.textures[this.frameKey(data, frame)];
        if (!texture) console.error(`Frame not found: ${name}/${frame}`);
        return texture ?? Texture.EMPTY;
    }

    private reported: Set<string> = new Set();

    private reportMissing(name: string): void {
        if (this.reported.has(name)) return;
        this.reported.add(name);
        console.error(`Resource not found: ${name}`);
    }

    private frameKey(sheet: Spritesheet, frame: string): string {
        return Object.keys(sheet.textures).find((key: string) => key.replace(/\.[^./]+$/, "") === frame) ?? frame;
    }

    /** `name_<lang>` for localized resources, e.g. localized("logo") -> "logo_en". */
    public localized(name: string): string {
        return `${name}_${localization.getLang()}`;
    }

    // ---- config files ----

    private matchUrl(url: string): string {
        return url
            .replaceAll("${lang}", localization.getLang())
            .replaceAll("${images_url}", adapter.getFlag("images_url"))
            .replaceAll("${configs_url}", adapter.getFlag("images_url"));
    }

    private async loadTexts(): Promise<any> {
        const url = this.getConfig()?.texts;
        if (!url) return;
        const texts = await Assets.load(this.generAbsoluteUrl(jsonVersion(this.matchUrl(url))));
        localization.setTexts(texts);
    }

    private loadFonts(): Promise<any> {
        const fonts = this.getConfig()?.fonts;
        if (!fonts) return Promise.resolve();
        const container = document.getElementsByTagName("head")[0],
            observer: Array<any> = [];

        Object.keys(fonts).forEach((key: string) => {
            const url = fonts[key],
                s = document.createElement("style");
            s.appendChild(document.createTextNode("@font-face {font-family: " + key + "; src: url(" + url + ");" + "}"));
            container.appendChild(s);
            observer.push(new FontFaceObserver(key).load());
        });

        return Promise.all(observer)
            .then(() => true)
            .catch((err: any) => {
                console.warn("Failed to load font", err);
                return false;
            });
    }

    // ---- urls ----

    /** Full url (with origin), so PixiJS doesn't prefix it with the resources basePath. */
    public generAbsoluteUrl(url: string): string {
        if (this.isAbsoluteUrl(url)) return url;
        while (url.charAt(0) === "." || url.charAt(0) === "/") {
            url = url.substring(1);
        }
        return new URL(this.dir + url, document.baseURI).href;
    }

    public isAbsoluteUrl(url: string): boolean {
        return url.includes("http://") || url.includes("https://");
    }

    private matchPathToDir(): void {
        let path = window.location.origin + window.location.pathname;
        const match = path.match(/^(.*)\/([^.]+(\.([^\/?#]+))+)(\?[^#]*)?(#.*)?$/);
        if (match !== null) path = match[1];
        if (path.charAt(path.length - 1) !== "/") path += "/";
        this.dir = path;
        this.configFileUrl = this.dir + CONFIG_FILE_URL;
    }
}

export const loader = new Loader(flags.get("need_match_local_url"));
