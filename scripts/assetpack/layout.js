/**
 * Turns the folder layout of origins/ into AssetPack tags, so folder names stay clean:
 *
 *   origins/images/<file>     -> image
 *   origins/images/<folder>/  -> spritesheet          (tag tps)
 *   origins/sounds/<file>     -> sound
 *   origins/sounds/<folder>/  -> audio sprite         (tag sprite)
 *   origins/json/<file>       -> json (config, texts)
 *   origins/fonts/<file>      -> web font (woff2)     (tag wf)
 *   origins/static/           -> not built, copied to the site root as is (vite.config.ts)
 *
 * When to load what is not decided by folders but by packages in json/config.json.
 * The result is AssetPack's `assetSettings`; it reflects the folders at the time it was made,
 * so the dev watcher restarts AssetPack when folders are added or removed (see vitePlugin.js).
 */
import { readdirSync, statSync } from "node:fs";
import path from "node:path";

export const IMAGE_EXT = [".png", ".jpg", ".jpeg", ".gif", ".webp"];
export const SOUND_EXT = [".mp3", ".ogg", ".wav", ".m4a", ".flac"];
export const FONT_EXT = [".ttf", ".otf"];

/** Resource types: top-level folders of origins/ and the extensions they accept. */
export const TYPES = {
    images: { extensions: IMAGE_EXT, folderTag: "tps" },
    sounds: { extensions: SOUND_EXT, folderTag: "sprite" },
    json: { extensions: [".json"] },
    fonts: { extensions: FONT_EXT, fileTag: "wf" },
};
/** Copied as is, not built. */
export const STATIC_DIR = "static";

const isHidden = (name) => name.startsWith(".");

function entries(dir) {
    try {
        return readdirSync(dir, { withFileTypes: true }).filter((entry) => !isHidden(entry.name));
    } catch {
        return [];
    }
}

function listFilesDeep(dir) {
    return entries(dir).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return listFilesDeep(full);
        return statSync(full).isFile() ? [full] : [];
    });
}

/** Glob that matches a path literally (file names may contain glob characters). */
const literal = (relativePath) => relativePath.replace(/[*?[\]{}()!+@]/g, "\\$&");

export function layoutSettings(originsDir) {
    const settings = [];
    const warnings = [];

    for (const entry of entries(originsDir)) {
        if (entry.isDirectory() && entry.name !== STATIC_DIR && !TYPES[entry.name]) {
            warnings.push(`origins/${entry.name}: unknown folder, expected ${Object.keys(TYPES).join(", ")} or ${STATIC_DIR}`);
        }
    }

    for (const [type, { extensions, folderTag, fileTag }] of Object.entries(TYPES)) {
        const typeDir = path.join(originsDir, type);
        for (const entry of entries(typeDir)) {
            const relative = `${type}/${entry.name}`;
            const full = path.join(typeDir, entry.name);

            if (entry.isDirectory()) {
                const files = listFilesDeep(full);
                const valid = files.length > 0 && files.every((file) => extensions.includes(path.extname(file).toLowerCase()));
                if (folderTag && valid) settings.push({ files: [literal(relative)], metaData: { [folderTag]: true } });
                else if (folderTag) warnings.push(`origins/${relative}: must contain only ${type} files to be packed`);
                else warnings.push(`origins/${relative}: subfolders are not supported in ${type}/`);
            } else if (!extensions.includes(path.extname(entry.name).toLowerCase())) {
                warnings.push(`origins/${relative}: unsupported file type for ${type}/`);
            } else if (fileTag) {
                settings.push({ files: [literal(relative)], metaData: { [fileTag]: true } });
            }
        }
    }
    return { settings, warnings };
}
