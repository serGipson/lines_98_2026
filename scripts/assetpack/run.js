/**
 * Builds game resources from origins/ without Vite.
 *
 *   npm run assets            -> one run
 *   npm run assets -- --watch -> rebuild on every change in origins/
 */
import { AssetPack } from "@assetpack/core";
import { createAssetPackConfig } from "./config.js";

const assetPack = new AssetPack(createAssetPackConfig());

if (process.argv.includes("--watch")) {
    await assetPack.watch();
} else {
    await assetPack.run();
}
