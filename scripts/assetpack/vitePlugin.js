import { AssetPack } from "@assetpack/core";
import { createAssetPackConfig } from "./config.js";

/**
 * Runs AssetPack as part of Vite:
 *   vite build -> one full (cached) run before bundling
 *   vite (dev) -> initial run, then watches origins/ and rebuilds changed assets
 * Skipped under Vitest: tests don't need built assets.
 */
export function assetpackPlugin() {
    let command = "build";
    let assetPack;

    return {
        name: "lines98-assetpack",
        configResolved(config) {
            command = config.command;
        },
        async buildStart() {
            if (process.env.VITEST) return;
            if (command === "serve") {
                if (assetPack) return;
                assetPack = new AssetPack(createAssetPackConfig());
                await assetPack.watch();
            } else {
                await new AssetPack(createAssetPackConfig()).run();
            }
        },
        async buildEnd() {
            if (!assetPack) return;
            await assetPack.stop();
            assetPack = undefined;
        },
    };
}
