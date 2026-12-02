/**
 * AssetPack pipe that completes the PixiJS manifest (after the manifest pipes):
 *   - audio sprites: `data.sprites` with the clip timings (see audioSprite.js), read by @pixi/sound;
 *   - spritesheets:  `data.cachePrefix` ("images/ui/"), so frames of different atlases with the
 *                    same name ("back") don't overwrite each other in the global Assets cache;
 *   - web fonts:     `data.family` = the resource name ("main"); otherwise PixiJS would derive the
 *                    family from the hashed file name.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { findAssets } from "@assetpack/core";

const extOf = (src) => path.extname(src.split("?")[0]).toLowerCase();
const sourcesOf = (entry) => (Array.isArray(entry.src) ? entry.src : [entry.src]).map((src) => (typeof src === "string" ? src : src.src));
/** Shortest alias = "<type>/<name>" (trimExtensions is on, shortcuts are off). */
export const aliasOf = (entry) => (Array.isArray(entry.alias) ? entry.alias : [entry.alias]).reduce((a, b) => (b.length < a.length ? b : a));

function collectSprites(root, outputPath) {
    const spriteByFile = new Map();
    for (const folder of findAssets((asset) => asset.isFolder && asset.metaData.sprite, root, true)) {
        for (const built of folder.transformChildren) {
            const sprites = built.transformData?.sprites;
            if (!sprites) continue;
            for (const final of built.getFinalTransformedChildren()) {
                spriteByFile.set(path.relative(outputPath, final.path).split(path.sep).join("/"), sprites);
            }
        }
    }
    return spriteByFile;
}

export function manifestData({ output }) {
    return {
        name: "manifest-data",
        folder: false,
        defaultOptions: {},
        async finish(root, _options, pipeSystem) {
            const manifest = JSON.parse(await readFile(output, "utf-8"));
            const spriteByFile = collectSprites(root, pipeSystem.outputPath);

            for (const bundle of manifest.bundles) {
                for (const entry of bundle.assets) {
                    const sources = sourcesOf(entry);
                    const alias = aliasOf(entry);
                    const sprites = sources.map((src) => spriteByFile.get(src)).find(Boolean);

                    if (sprites) {
                        entry.data = { ...entry.data, sprites };
                    } else if (extOf(sources[0]) === ".json" && alias.startsWith("images/")) {
                        entry.data = { ...entry.data, cachePrefix: `${alias}/` };
                    } else if ([".woff2", ".woff"].includes(extOf(sources[0]))) {
                        entry.data = { ...entry.data, family: alias.slice(alias.indexOf("/") + 1) };
                    }
                }
            }
            await writeFile(output, JSON.stringify(manifest, null, 2));
        },
    };
}
