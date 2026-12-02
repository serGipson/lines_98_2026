/**
 * AssetPack pipe that deletes files in the output folder that the manifest no longer refers to.
 * AssetPack (1.7) keeps the previous hashed versions of changed assets (e.g. ui-OLD.webp next to
 * ui-NEW.webp), and they would otherwise end up in dist.
 *
 * Kept: the manifest, every `src` in it, the images a spritesheet json points to, and `keep`.
 * Must come after the manifest pipes.
 */
import { existsSync } from "node:fs";
import { readdir, readFile, rm, rmdir } from "node:fs/promises";
import path from "node:path";

async function listFiles(dir) {
    const result = [];
    for (const entry of await readdir(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) result.push(...(await listFiles(full)));
        else result.push(full);
    }
    return result;
}

async function removeEmptyDirs(dir, root) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) await removeEmptyDirs(path.join(dir, entry.name), root);
    }
    if (dir !== root && !(await readdir(dir)).length) await rmdir(dir);
}

export async function referencedFiles(manifestFile) {
    const outputDir = path.dirname(manifestFile);
    const manifest = JSON.parse(await readFile(manifestFile, "utf-8"));
    const keep = new Set([path.resolve(manifestFile)]);

    for (const bundle of manifest.bundles) {
        for (const asset of bundle.assets) {
            const sources = (Array.isArray(asset.src) ? asset.src : [asset.src]).map((item) =>
                typeof item === "string" ? item : item.src,
            );
            for (const src of sources) {
                const file = path.resolve(outputDir, src.split("?")[0]);
                keep.add(file);
                if (file.endsWith(".json") && existsSync(file)) {
                    const json = JSON.parse(await readFile(file, "utf-8"));
                    const images = [json.meta?.image, ...(json.meta?.related_multi_packs ?? [])].filter(Boolean);
                    for (const image of images) keep.add(path.resolve(path.dirname(file), image));
                }
            }
        }
    }
    return keep;
}

export function pruneOutput({ manifest, keep: extra = [] }) {
    return {
        name: "prune-output",
        folder: false,
        defaultOptions: {},
        async finish() {
            if (!existsSync(manifest)) return;
            const outputDir = path.dirname(manifest);
            const keep = await referencedFiles(manifest);
            extra.forEach((file) => keep.add(path.resolve(file)));
            for (const file of await listFiles(outputDir)) {
                if (!keep.has(path.resolve(file))) await rm(file);
            }
            await removeEmptyDirs(outputDir, outputDir);
        },
    };
}
