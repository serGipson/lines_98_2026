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
    FrameName,
    ImageName,
    JsonName,
    ResourceName,
    SoundName,
    SpritesheetName,
} from "../../res/resources";

export const STARTED_RESOURCES_LOADED_EVENT = "started_resources_loaded";
const HASH: string = __BUILD_HASH__ || String(Date.now());
const OFF_JSON_HASH: boolean = flags.getBoolean("off_json_hash");
console.log("HASH: ", HASH);

/** Built by AssetPack from origins/ (see scripts/assetpack). */
const RESOURCES_DIR = "res/";
/** The only file without a content hash in its name, so it gets a version query. */
const MANIFEST_FILE = "manifest.json" + (OFF_JSON_HASH ? "" : "?v=" + HASH);

/** Resource types = folders of origins/; manifest aliases are "<type>/<name>". */
const TYPES = ["images", "sounds", "json", "fonts"] as const;
type ResourceType = (typeof TYPES)[number];

/** Package loaded before the game starts. */
const START_PACKAGE = "first";

export interface GameConfig {
    default_language: string;
    languages: Record<string, string>;
    resources?: {
        /** Package -> resource names (`${lang}` = current language, ">name" = another package). */
        packages?: Record<string, Array<string>>;
    };
    [key: string]: any;
}

/**
 * Loads game resources through PixiJS Assets (manifest built by AssetPack from origins/).
 *   - Resources are addressed by bare names ("ui", "sfx", "logo_en"); the same name may exist in
 *     several types (images/main and sounds/main), loading "main" loads all of them.
 *   - What is loaded when is set by packages in json/config.json.
 *   - Names are typed (src/res/resources.ts, generated), so a missing resource fails the typecheck.
 */
export class Loader extends LazyModule {
    private dir: string = "";
    private assetsInit: Promise<void> | null = null;
    /** True once the manifest is known, so unknown names can be told apart from not-loaded ones. */
    private manifestReady: boolean = false;
    /** Audio sprite clip -> audio sprite name. */
    private clipSprites: Map<string, AudioSpriteName> = new Map();
    private config: GameConfig | undefined;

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
        const [, config] = await Promise.all([adapter.init(), Assets.load(this.alias("json", "config"))]);
        this.config = config;
    }

    private async initAssets(): Promise<void> {
        const basePath = this.generAbsoluteUrl(RESOURCES_DIR);
        // Fetched here (not by Assets) because the loader also reads audio sprite clips from it.
        const response = await fetch(basePath + MANIFEST_FILE);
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
                const alias = aliases.reduce((best, item) => (item.length < best.length ? item : best));
                const name = alias.slice(alias.indexOf("/") + 1) as AudioSpriteName;
                Object.keys(sprites).forEach((clip: string) => this.clipSprites.set(clip, name));
            });
        });
    }

    public getConfig(): GameConfig {
        return this.config as GameConfig;
    }

    // ---- names ----

    private alias(type: ResourceType, name: string): string {
        return `${type}/${name}`;
    }

    /** Manifest aliases for a bare name: every type that has a resource with that name. */
    private aliasesOf(name: string): Array<string> {
        return TYPES.map((type) => this.alias(type, name)).filter((alias) => Assets.resolver.hasKey(alias));
    }

    /** `name_<lang>` for localized resources, e.g. localized("logo") -> "logo_en". */
    public localized(name: string): string {
        return `${name}_${localization.getLang()}`;
    }

    // ---- loading ----

    /** Loads everything the game needs before it starts. */
    public async loadStartResources(onProgress?: (progress: number) => void): Promise<any> {
        await this.init();
        const texts = this.localized("texts") as JsonName;
        const res = await this.loadResources([...this.getPackageNames(START_PACKAGE), texts], onProgress);
        localization.setTexts(this.getJson(texts));
        events.emit(STARTED_RESOURCES_LOADED_EVENT);
        return res;
    }

    /** Loads a package from config.resources.packages (a named list of resources). */
    public async loadResourcesPackage(
        packageName: Array<string> | string,
        onProgress?: (progress: number) => void,
    ): Promise<any> {
        await this.init();
        const packages: Array<string> = Array.isArray(packageName) ? packageName : [packageName];
        return this.loadResources(packages.flatMap((name: string) => this.getPackageNames(name)), onProgress);
    }

    private getPackageNames(packageName: string): Array<ResourceName> {
        const list: Array<string> | undefined = this.getConfig()?.resources?.packages?.[packageName];
        if (!list) {
            console.error("Resource package not found: " + packageName);
            return [];
        }
        const lang = localization.getLang();
        return list.flatMap((item: string) =>
            item.startsWith(">") ? this.getPackageNames(item.substring(1)) : [item.replaceAll("${lang}", lang) as ResourceName],
        );
    }

    /** Loads resources by name; a name shared by several types loads all of them. */
    public async loadResources(names: Array<ResourceName>, onProgress?: (progress: number) => void): Promise<any> {
        await this.init();
        const aliases = uniqueArray(
            names.flatMap((name: string) => {
                const found = this.aliasesOf(name);
                if (!found.length) this.reportMissing(name);
                return found;
            }),
        );
        if (!aliases.length) return {};
        return Assets.load(aliases, onProgress);
    }

    /** Loads arbitrary urls that are not part of the manifest (e.g. ./images/loader.png). */
    public async load(urls: Array<string>, onProgress?: (progress: number) => void): Promise<any> {
        await this.init();
        return Assets.load(urls.map((url: string) => this.generAbsoluteUrl(url)), onProgress);
    }

    public async unloadResources(names: Array<ResourceName>): Promise<void> {
        await this.init();
        return Assets.unload(names.flatMap((name: string) => this.aliasesOf(name)));
    }

    // ---- access ----

    public getJson<T = any>(name: JsonName): T {
        return this.getLoaded<T>(this.alias("json", name));
    }

    /** Typed texture access: getTexture("ui", "close") or getTexture("dark_gradient"). */
    public getTexture<S extends SpritesheetName>(sheet: S, frame: FrameName<S>): Texture;
    public getTexture(image: ImageName): Texture;
    public getTexture(name: string, frame?: string): Texture {
        return this.findTexture(name, frame);
    }

    /**
     * Untyped texture access for names that come from data (skins, configs).
     * Returns Texture.EMPTY when the resource isn't loaded yet or doesn't exist (the latter is logged).
     */
    public findTexture(name: string, frame?: string): Texture {
        const alias = this.alias("images", name);
        if (!Assets.cache.has(alias)) {
            // Not loaded yet is normal (views are often built before their package arrives);
            // a name that isn't in the manifest at all is a bug.
            if (this.manifestReady && !Assets.resolver.hasKey(alias)) this.reportMissing(name);
            return Texture.EMPTY;
        }
        const data: any = Assets.get(alias);
        if (!frame) return data instanceof Texture ? data : Texture.EMPTY;
        if (!(data instanceof Spritesheet)) {
            console.error(`Not a spritesheet: ${name}`);
            return Texture.EMPTY;
        }
        // Frames keep their file extension in the atlas ("close.png"); names in code don't.
        const texture = data.textures[frame] ?? data.textures[this.frameKey(data, frame)];
        if (!texture) this.reportMissing(`${name}/${frame}`);
        return texture ?? Texture.EMPTY;
    }

    private frameKey(sheet: Spritesheet, frame: string): string {
        return Object.keys(sheet.textures).find((key: string) => key.replace(/\.[^./]+$/, "") === frame) ?? frame;
    }

    /**
     * Where a sound lives in @pixi/sound: a single sound ("sounds/loop") or a clip of an audio
     * sprite ("sounds/sfx" + sprite "click").
     */
    public getSoundSource(key: SoundName | string): { alias: string; sprite?: string } {
        const sprite = this.clipSprites.get(key);
        return sprite ? { alias: this.alias("sounds", sprite), sprite: key } : { alias: this.alias("sounds", key) };
    }

    private getLoaded<T>(alias: string): T {
        return Assets.cache.has(alias) ? Assets.get<T>(alias) : (undefined as T);
    }

    private reported: Set<string> = new Set();

    private reportMissing(name: string): void {
        if (this.reported.has(name)) return;
        this.reported.add(name);
        console.error(`Resource not found: ${name}`);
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
    }
}

export const loader = new Loader(flags.get("need_match_local_url"));
