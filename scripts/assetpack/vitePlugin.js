import path from "node:path";
import { AssetPack } from "@assetpack/core";
import { createAssetPackConfig, ORIGINS_DIR } from "./config.js";

/**
 * Runs AssetPack as part of Vite:
 *   vite build -> one full (cached) run before bundling
 *   vite (dev) -> initial run, then watches origins/ and rebuilds changed assets; when a folder is
 *                 added or removed, AssetPack restarts, because folders decide what gets built
 *                 (bundle / spritesheet / audio sprite, see layout.js)
 * Skipped under Vitest: tests don't need built assets.
 */
export function assetpackPlugin() {
    let command = "build";
    let assetPack;
    let restarting = Promise.resolve();

    const startWatch = async () => {
        assetPack = new AssetPack(createAssetPackConfig({ strict: false }));
        await assetPack.watch();
    };

    const restartWatch = () => {
        restarting = restarting.then(async () => {
            await assetPack?.stop();
            await startWatch();
        });
        return restarting;
    };

    return {
        name: "lines98-assetpack",
        configResolved(config) {
            command = config.command;
        },
        configureServer(server) {
            if (process.env.VITEST) return;
            server.watcher.add(ORIGINS_DIR);
            let timer;
            const onDirChange = (dir) => {
                const relative = path.relative(ORIGINS_DIR, dir);
                // Only the bundle (origins/x) and folder (origins/x/y) levels matter.
                if (relative.startsWith("..") || !relative || relative.split(path.sep).length > 2) return;
                // Debounced: a copied folder arrives as addDir + its files, wait until they're in.
                clearTimeout(timer);
                timer = setTimeout(() => {
                    server.config.logger.info(`[assets] folders changed (${relative}), restarting AssetPack`);
                    void restartWatch();
                }, 1000);
            };
            server.watcher.on("addDir", onDirChange);
            server.watcher.on("unlinkDir", onDirChange);
        },
        async buildStart() {
            if (process.env.VITEST) return;
            if (command === "serve") {
                if (!assetPack) await startWatch();
            } else {
                await new AssetPack(createAssetPackConfig()).run();
            }
        },
        async buildEnd() {
            if (!assetPack) return;
            await restarting;
            await assetPack.stop();
            assetPack = undefined;
        },
    };
}
