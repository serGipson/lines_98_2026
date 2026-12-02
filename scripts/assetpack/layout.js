/**
 * Turns the folder layout of origins/ into AssetPack tags, so folder names stay clean
 * (no `{m}` / `{tps}` in them):
 *
 *   origins/<bundle>/                    -> bundle            (tag m)
 *   origins/<bundle>/<folder>/ of images -> spritesheet       (tag tps)
 *   origins/<bundle>/<folder>/ of sounds -> audio sprite      (tag sprite)
 *   anything else                        -> single resources
 *
 * The result is AssetPack's `assetSettings`. It reflects the folders at the time it was made,
 * so the dev watcher restarts AssetPack when folders are added or removed (see vitePlugin.js).
 */
import { readdirSync, statSync } from "node:fs";
import path from "node:path";

export const IMAGE_EXT = [".png", ".jpg", ".jpeg", ".gif", ".webp"];
export const SOUND_EXT = [".mp3", ".ogg", ".wav", ".m4a", ".flac"];
/** Top-level folders that are not bundles. */
export const NOT_BUNDLES = ["static"];

const isHidden = (name) => name.startsWith(".");

function listDirs(dir) {
    return readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && !isHidden(entry.name))
        .map((entry) => entry.name)
        .sort();
}

function listFilesDeep(dir) {
    const result = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (isHidden(entry.name)) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) result.push(...listFilesDeep(full));
        else if (statSync(full).isFile()) result.push(full);
    }
    return result;
}

/** "images" | "sounds" | null (empty or mixed folder). */
export function folderKind(dir) {
    const exts = listFilesDeep(dir).map((file) => path.extname(file).toLowerCase());
    if (!exts.length) return null;
    if (exts.every((ext) => IMAGE_EXT.includes(ext))) return "images";
    if (exts.every((ext) => SOUND_EXT.includes(ext))) return "sounds";
    return null;
}

/** Glob that matches a path literally (folder names may contain glob characters). */
const literal = (relativePath) => relativePath.replace(/[*?[\]{}()!+@]/g, "\\$&");

export function layoutSettings(originsDir) {
    const settings = [];
    const warnings = [];

    for (const bundle of listDirs(originsDir)) {
        if (NOT_BUNDLES.includes(bundle)) continue;
        settings.push({ files: [literal(bundle)], metaData: { m: true } });

        for (const folder of listDirs(path.join(originsDir, bundle))) {
            const relative = `${bundle}/${folder}`;
            const kind = folderKind(path.join(originsDir, relative));
            if (kind === "images") settings.push({ files: [literal(relative)], metaData: { tps: true } });
            else if (kind === "sounds") settings.push({ files: [literal(relative)], metaData: { sprite: true } });
            else warnings.push(`origins/${relative}: mixed or empty folder, its files are kept as single resources`);
        }
    }
    return { settings, warnings };
}
