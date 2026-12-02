/**
 * AssetPack settings: origins/ -> src/res/ (+ manifest.json and the typed resource list).
 * Shared by the Vite plugin (dev/build) and `npm run assets`.
 * Docs: https://pixijs.io/assetpack/
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pixiPipes } from "@assetpack/core/pixi";
import { pruneOutput } from "./pruneOutput.js";
import { resourceTypes } from "./resourceTypes.js";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Originals. Folder tags: `name{m}` = bundle, `name{tps}` = spritesheet, see origins/README.md. */
export const ORIGINS_DIR = path.join(ROOT, "origins");
/** Built game resources, served at ./res/ (dev: Vite root is src/, build: copied to dist/res). */
export const OUTPUT_DIR = path.join(ROOT, "src/res");
export const MANIFEST_FILE = path.join(OUTPUT_DIR, "manifest.json");
/** Typed list of everything in the manifest (committed, so typecheck works without a build). */
export const TYPES_FILE = path.join(ROOT, "src/ts/generated/resources.ts");

export function createAssetPackConfig() {
    return {
        entry: ORIGINS_DIR,
        output: OUTPUT_DIR,
        cache: true,
        cacheLocation: path.join(ROOT, ".assetpack"),
        logLevel: "info",
        ignore: [
            // Copied to dist as is by Vite (files referenced from index.html / css by a fixed url).
            "static/**",
            "README.md",
            "**/.DS_Store",
        ],
        pipes: [
            ...pixiPipes({
                cacheBust: true,
                // Only full-size textures for now; add e.g. `low: 0.5` to also build @0.5x versions.
                resolutions: { default: 1 },
                // png: palette-quantized png, webp: preferred by Assets when the browser supports it.
                compression: { png: true, jpg: true, webp: true, avif: false },
                texturePacker: {
                    texturePacker: { nameStyle: "short", padding: 4 },
                },
                // Sounds are copied as they are (no re-encoding, no extra formats).
                audio: {
                    outputs: [{ formats: [".mp3"], recompress: false, options: {} }],
                },
                manifest: {
                    output: MANIFEST_FILE,
                    // Aliases without extensions: "click", "ui", "logo_en".
                    trimExtensions: true,
                    createShortcuts: true,
                    includeMetaData: false,
                },
            }),
            resourceTypes({ manifest: MANIFEST_FILE, output: TYPES_FILE }),
            // Last: drops old hashed versions that AssetPack leaves behind.
            pruneOutput({ manifest: MANIFEST_FILE }),
        ],
    };
}
