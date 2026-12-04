/// <reference types="vitest/config" />
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import legacy from "@vitejs/plugin-legacy";
import { viteStaticCopy } from "vite-plugin-static-copy";
import { GAME_TITLE, PLATFORM_HTML } from "./build.config.ts";
import { assetpackPlugin } from "./scripts/assetpack/vitePlugin.js";
import { uiEditorPlugin } from "./scripts/uiEditor/vitePlugin.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(ROOT, "src");

const LANGUAGES = ["en", "ru"];
// Localized resources of other languages are left out of single-locale builds (paths relative to src).
// AssetPack adds a hash and format to built names (logo_en-3ogHWA.png / .webp), so these are prefixes.
const LOCALE_FILES = [
    "res/images/logo_${locale}-",
    "res/json/texts_${locale}-",
];

// Static folders served in dev and copied to dist as-is: [from (relative to src), to (in dist)].
const STATIC_DIRS: [string, string][] = [
    // Files with fixed urls (index.html icon, css background, iOS silence hack, ...), next to
    // the built resources: one res/images and res/sounds in dist. Their names have no hash,
    // so they never clash with AssetPack's files.
    ["../origins/static", "res"],
    // Game resources built by AssetPack from origins/ (see scripts/assetpack). Dev serves src/res directly.
    ["res", "res"],
];

const PACKAGE = JSON.parse(readFileSync(path.resolve(ROOT, "package.json"), "utf-8"));

/**
 * The game's code for a platform: package.json "name" + "_" + platform, upper case
 * (e.g. "LINES98_YANDEX"). The only place it is made: the adapter gets it as `game_code`
 * (server saves, leaderboards) and the game as process.env.GAME_CODE (local save prefix).
 */
function createGameCode(platform: string): string {
    return `${PACKAGE.name}_${platform}`.toUpperCase();
}

function getAdapterParams(platform: string) {
    const config = JSON.parse(readFileSync(path.resolve(SRC, "adapter.config.json"), "utf-8"));
    const params = { ...(config.default || {}), ...(config[platform] || {}) };
    params.game_code = createGameCode(platform);
    // The Vk build also runs inside OK and uses OK's own code there (see VkAdapter.getGameCode).
    if ((params.platform || platform) === "Vk") params.ok_game_code = createGameCode("Ok");
    return params;
}

/**
 * Platform comes from `--mode <Platform>` (e.g. `vite build --mode Yandex`).
 * Plain `vite` / `vite build` / `vitest` (modes development/production/test) fall back to $PLATFORM or "Base".
 */
function resolvePlatform(mode: string) {
    if (mode === "development" || mode === "production" || mode === "test") {
        return process.env.PLATFORM || "Base";
    }
    return mode;
}

function git(args: string): string | undefined {
    try {
        return execSync(`git ${args}`, { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    } catch {
        return undefined;
    }
}

/** YYYYMMDD.HHmm in local time, e.g. 20261201.1432. */
function buildStamp(date: Date): string {
    const pad = (value: number) => String(value).padStart(2, "0");
    return (
        `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
        `.${pad(date.getHours())}${pad(date.getMinutes())}`
    );
}

/** Version info shown in the console at startup (see src/buildInfo.ts). */
function createBuildInfo(platform: string, mode: string) {
    const hash = git("rev-parse --short HEAD");
    const dirty = hash !== undefined && git("status --porcelain") !== "";
    return {
        title: GAME_TITLE,
        version: String(PACKAGE.version),
        build: buildStamp(new Date()),
        commit: hash ? `${hash}${dirty ? "-dirty" : ""}` : "unknown",
        platform,
        mode,
    };
}

/**
 * Fills placeholders in src/index.html (%GAME_TITLE%, %GAME_VERSION%) and adds the
 * platform's extra lines from build.config.ts (PLATFORM_HTML).
 */
function platformHtml(platform: string, info: ReturnType<typeof createBuildInfo>): Plugin {
    const sources = [PLATFORM_HTML.default, PLATFORM_HTML[platform]].filter(Boolean);
    const collect = (key: "headPrepend" | "head" | "body") => sources.flatMap((source) => source[key] ?? []);
    const indent = (lines: string[]) => lines.map((line) => `    ${line}\n`).join("");

    const headPrepend = collect("headPrepend");
    const head = collect("head");
    const body = collect("body");

    return {
        name: "platform-html",
        transformIndexHtml: {
            order: "pre",
            handler(html, context) {
                html = html.replaceAll("%GAME_TITLE%", info.title).replaceAll("%GAME_VERSION%", info.version);
                // The UI editor's page (dev only) runs the game in a frame of index.html: no platform lines.
                if (path.basename(context.filename) !== "index.html") return html;
                if (headPrepend.length) {
                    // Right after <meta charset> (it must stay first), otherwise right after <head>.
                    const anchor =
                        /<meta\s+charset[^>]*>[ \t]*\r?\n?/i.exec(html) ?? /<head[^>]*>[ \t]*\r?\n?/i.exec(html);
                    if (!anchor) throw new Error("index.html: <head> not found");
                    const at = anchor.index + anchor[0].length;
                    html = html.slice(0, at) + indent(headPrepend) + html.slice(at);
                }
                if (head.length) html = html.replace(/([ \t]*)<\/head>/i, `${indent(head)}$1</head>`);
                if (body.length) html = html.replace(/([ \t]*)<\/body>/i, `${indent(body)}$1</body>`);
                return html;
            },
        },
    };
}

export default defineConfig(({ command, mode }) => {
    const platform = resolvePlatform(mode);
    const adapterParams = getAdapterParams(platform);
    const onlyOneLocale: string | undefined = adapterParams?.flags?.only_one_locale || undefined;
    const buildMode = command === "serve" ? "development" : "production";

    const excluded: string[] = [];
    if (onlyOneLocale) {
        for (const locale of LANGUAGES) {
            if (locale === onlyOneLocale) continue;
            for (const entry of LOCALE_FILES) {
                excluded.push(path.resolve(SRC, entry.replace("${locale}", locale)));
            }
        }
    }
    // The generated resource types live next to the resources but aren't shipped.
    excluded.push(path.resolve(SRC, "res/resources.ts"));
    // Dotfiles (.DS_Store, ...) are never shipped, like AssetPack ignores them in origins/.
    const isExcluded = (file: string) =>
        path.basename(file).startsWith(".") || excluded.some((entry) => path.resolve(file).startsWith(entry));

    // Only the current platform's adapter is bundled (replaces webpack's require.context).
    const adapterPlatform: string = adapterParams?.platform || platform;
    const adapterFile = path.resolve(SRC, `adapters/${adapterPlatform}Adapter.js`);
    if (!existsSync(adapterFile)) {
        throw new Error(`No adapter for platform "${adapterPlatform}": ${adapterFile}`);
    }

    const defines: Record<string, unknown> = {
        NODE_ENV: buildMode,
        MODE: buildMode,
        PLATFORM: adapterPlatform,
        ONLY_ONE_LOCALE: onlyOneLocale,
        GAME_CODE: adapterParams.game_code,
        ADAPTER_PARAMS: adapterParams,
    };

    const buildInfo = createBuildInfo(platform, buildMode);

    return {
        root: SRC,
        base: "./",
        publicDir: false,
        resolve: {
            alias: {
                "virtual:platform-adapter": adapterFile,
            },
        },
        define: {
            ...Object.fromEntries(
                Object.entries(defines).map(([key, value]) => [
                    `process.env.${key}`,
                    value === undefined ? "undefined" : JSON.stringify(value),
                ]),
            ),
            // Cache-busting key for json/config.json (replaces __webpack_hash__).
            __BUILD_HASH__: JSON.stringify(Date.now().toString(36)),
            __BUILD_INFO__: JSON.stringify(buildInfo),
        },
        server: {
            port: 8000,
            open: true,
        },
        preview: {
            port: 8000,
        },
        build: {
            // scripts/build.js (npm run build) builds into dist/build or dist/<Platform>/build.
            outDir: path.resolve(ROOT, "dist/build"),
            emptyOutDir: true,
            // Keep js/css at the dist root (as with webpack) so relative url()s in CSS keep working.
            assetsDir: "",
            // One game script: PixiJS's lazy chunks (renderers, extensions) are inlined too.
            rolldownOptions: {
                output: { codeSplitting: false },
            },
            // The single script is ~1 MB (~300 kB gzip) by design.
            chunkSizeWarningLimit: 1200,
        },
        test: {
            // Tests live next to the code they cover: src/**/<name>.test.ts
            include: ["**/*.test.ts"],
            // Plain Node by default (fast). A test that needs `window`/`document` can opt in
            // with a `// @vitest-environment happy-dom` comment at the top of the file.
            environment: "node",
        },
        plugins: [
            // First: builds src/res before the static copy picks it up.
            assetpackPlugin(),
            platformHtml(platform, buildInfo),
            // Dev server only: lets the UI editor (editor.html) save src/ts/view/layouts/*.json.
            uiEditorPlugin({ layoutsDir: path.resolve(SRC, "ts/view/layouts") }),
            viteStaticCopy({
                targets: STATIC_DIRS.map(([from, to]) => ({
                    src: `${from}/**/*`,
                    dest: to,
                    // Matched paths come without leading "../", so those segments don't count.
                    rename: { stripBase: from.split("/").filter((part) => part !== "..").length },
                    transform: {
                        encoding: "buffer" as const,
                        handler: (content: Buffer, filename: string) => (isExcluded(filename) ? null : content),
                    },
                })),
                silent: true,
            }),
            // Polyfills for the same browser range the old Babel setup targeted.
            legacy({
                modernTargets: "> 0.25%, not dead",
                modernPolyfills: true,
                renderLegacyChunks: false,
            }),
        ],
    };
});
