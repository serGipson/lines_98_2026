/**
 * Turns the folder layout of origins/ into AssetPack settings, so folder names stay clean:
 *
 *   origins/images/<file>     -> image
 *   origins/images/<folder>/  -> spritesheet          (tag tps)
 *   origins/sounds/<file>     -> sound
 *   origins/sounds/<folder>/  -> audio sprite         (tag sprite)
 *   origins/json/**           -> json (config, texts; subfolders become part of the name)
 *   origins/fonts/<file>      -> web font (woff2)     (tag wf)
 *   origins/static/           -> not built, copied to the site root as is (vite.config.ts)
 *
 * Files that don't fit (wrong type for the folder, unknown top-level folders, subfolders where
 * they aren't supported) are skipped with a warning instead of being built as something odd.
 *
 * When to load what is not decided by folders but by packages in json/config.json.
 * The result reflects the folders at the time it was made, so the dev watcher restarts AssetPack
 * when folders are added or removed (see vitePlugin.js).
 */
import { readdirSync, statSync } from "node:fs";
import path from "node:path";

export const IMAGE_EXT = [".png", ".jpg", ".jpeg", ".gif", ".webp"];
export const SOUND_EXT = [".mp3", ".ogg", ".wav", ".m4a", ".flac"];
export const FONT_EXT = [".ttf", ".otf"];

/** Resource types: top-level folders of origins/. */
export const TYPES = {
    images: { extensions: IMAGE_EXT, folderTag: "tps" },
    sounds: { extensions: SOUND_EXT, folderTag: "sprite" },
    json: { extensions: [".json"], nested: true },
    fonts: { extensions: FONT_EXT, fileTag: "wf" },
};
/** Copied as is, not built. */
export const STATIC_DIR = "static";
/** Top-level files that are not resources. */
const ROOT_FILES = ["README.md"];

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
const posix = (p) => p.split(path.sep).join("/");

export function layoutSettings(originsDir) {
    const settings = [];
    const ignore = [];
    const warnings = [];
    const skip = (relative, reason) => {
        ignore.push(literal(relative));
        warnings.push(`origins/${relative}: ${reason}, skipped`);
    };

    for (const entry of entries(originsDir)) {
        if (entry.name === STATIC_DIR || TYPES[entry.name] || ROOT_FILES.includes(entry.name)) continue;
        skip(entry.name, `unknown ${entry.isDirectory() ? "folder" : "file"}, expected ${Object.keys(TYPES).join(", ")} or ${STATIC_DIR}`);
    }

    for (const [type, { extensions, folderTag, fileTag, nested }] of Object.entries(TYPES)) {
        const typeDir = path.join(originsDir, type);
        const fits = (file) => extensions.includes(path.extname(file).toLowerCase());

        for (const entry of entries(typeDir)) {
            const relative = `${type}/${entry.name}`;
            const full = path.join(typeDir, entry.name);

            if (!entry.isDirectory()) {
                if (!fits(entry.name)) skip(relative, `wrong file type for ${type}/`);
                else if (fileTag) settings.push({ files: [literal(relative)], metaData: { [fileTag]: true } });
                continue;
            }
            if (!folderTag && !nested) {
                skip(relative, `subfolders are not supported in ${type}/`);
                continue;
            }
            // Folder: everything inside must be of the folder's type; other files are left out.
            const files = listFilesDeep(full);
            files.filter((file) => !fits(file)).forEach((file) => skip(posix(path.relative(originsDir, file)), `wrong file type for ${type}/`));
            if (folderTag && files.some(fits)) settings.push({ files: [literal(relative)], metaData: { [folderTag]: true } });
        }
    }
    return { settings, ignore, warnings };
}
