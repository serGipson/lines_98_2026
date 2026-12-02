/**
 * AssetPack settings: origins/ -> src/res/ (resources, manifest.json, resources.ts).
 * Shared by the Vite plugin (dev/build) and `npm run assets`.
 * Docs: https://pixijs.io/assetpack/
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pixiPipes } from "@assetpack/core/pixi";
import { audioSprite, audioSpriteManifest } from "./audioSprite.js";
import { layoutSettings, NOT_BUNDLES } from "./layout.js";
import { pruneOutput } from "./pruneOutput.js";
import { resourceTypes } from "./resourceTypes.js";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Originals; the folder layout decides what is built (see layout.js and origins/README.md). */
export const ORIGINS_DIR = path.join(ROOT, "origins");
/** Everything generated (git-ignored). Served at ./res/ (dev: Vite root is src/, build: dist/res). */
export const OUTPUT_DIR = path.join(ROOT, "src/res");
export const MANIFEST_FILE = path.join(OUTPUT_DIR, "manifest.json");
/** Typed names of all resources, imported by the game code (type-only). */
export const TYPES_FILE = path.join(OUTPUT_DIR, "resources.ts");

export function createAssetPackConfig({ log = console.warn } = {}) {
    const { settings, warnings } = layoutSettings(ORIGINS_DIR);
    warnings.forEach((message) => log(`[assets] ${message}`));

    const pipes = pixiPipes({
        cacheBust: true,
        // Only full-size textures for now; add e.g. `low: 0.5` to also build @0.5x versions.
        resolutions: { default: 1 },
        // png: palette-quantized png, webp: preferred by Assets when the browser supports it.
        compression: { png: true, jpg: true, webp: true, avif: false },
        texturePacker: {
            texturePacker: { nameStyle: "short", padding: 4 },
        },
        // Single sounds are copied as they are (no re-encoding, no extra formats).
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
    });
    // Audio sprites go right after the single-sound pipe: their result must not be re-processed
    // by it, but still needs cache busting and a manifest entry from the pipes that follow.
    pipes.splice(pipes.findIndex((pipe) => pipe.name === "audio") + 1, 0, audioSprite());

    return {
        entry: ORIGINS_DIR,
        output: OUTPUT_DIR,
        cache: true,
        cacheLocation: path.join(ROOT, ".assetpack"),
        logLevel: "info",
        ignore: [...NOT_BUNDLES.map((name) => `${name}/**`), "README.md", "**/.*"],
        assetSettings: settings,
        pipes: [
            ...pipes,
            audioSpriteManifest({ output: MANIFEST_FILE }),
            resourceTypes({ manifest: MANIFEST_FILE, output: TYPES_FILE }),
            // Last: drops old hashed versions that AssetPack leaves behind (keeps resources.ts).
            pruneOutput({ manifest: MANIFEST_FILE, keep: [TYPES_FILE] }),
        ],
    };
}
