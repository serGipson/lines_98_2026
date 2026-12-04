/**
 * Builds the game for one or more platforms.
 *
 *   npm run build                 -> Base, into dist/build/
 *   npm run build Yandex          -> Yandex, into dist/build/
 *   npm run build Yandex Vk       -> each platform into dist/<Platform>/build/
 *   npm run build all             -> every platform into dist/<Platform>/build/
 *
 * Next to every build/ folder lies its zip, ready to upload: "<GAME_TITLE>[<Platform>].zip"
 * (e.g. "dist/Lines 98[Yandex].zip"), with the build's files at the root of the archive.
 * dist/ is emptied first.
 *
 * The platform list comes from src/adapter.config.json, so a new platform
 * only needs an entry there (and its adapter in src/adapters).
 */
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { GAME_TITLE } from "../build.config.ts";
import { zipFolder } from "./zip.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.resolve(ROOT, "dist");
const DEFAULT_PLATFORM = "Base";

const adapterConfig = JSON.parse(readFileSync(path.resolve(ROOT, "src/adapter.config.json"), "utf-8"));
const platforms = Object.keys(adapterConfig).filter((key) => key !== "default");

const args = process.argv.slice(2);
const requested = args.length === 0 ? [DEFAULT_PLATFORM] : args.includes("all") ? platforms : args;

const unknown = requested.filter((platform) => !platforms.includes(platform));
if (unknown.length) {
    console.error(`Unknown platform: ${unknown.join(", ")}`);
    console.error(`Available: ${platforms.join(", ")}, all`);
    process.exit(1);
}

// One platform goes straight to dist/, several go to dist/<Platform>/ so they don't overwrite each other.
const separateDirs = requested.length > 1;
rmSync(DIST, { recursive: true, force: true });

const failed = [];
for (const platform of requested) {
    console.log(`\n=== ${platform} ===`);
    const platformDir = separateDirs ? path.resolve(DIST, platform) : DIST;
    const outDir = path.resolve(platformDir, "build");
    try {
        await build({
            configFile: path.resolve(ROOT, "vite.config.ts"),
            mode: platform,
            build: { outDir },
        });
        const zip = path.resolve(platformDir, `${GAME_TITLE}[${platform}].zip`);
        const count = zipFolder(outDir, zip);
        console.log(`${path.relative(ROOT, zip)}: ${count} files`);
    } catch (error) {
        console.error(error);
        failed.push(platform);
    }
}

if (separateDirs) {
    const ok = requested.filter((platform) => !failed.includes(platform));
    console.log(`\nBuilt: ${ok.join(", ") || "none"}`);
}
if (failed.length) {
    console.error(`Failed: ${failed.join(", ")}`);
    process.exit(1);
}
