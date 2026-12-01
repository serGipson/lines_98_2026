import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import legacy from "@vitejs/plugin-legacy";
import { viteStaticCopy } from "vite-plugin-static-copy";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(ROOT, "src");

const LANGUAGES = ["en", "ru"];
const LOCALE_IMAGES = ["assets/images/logo_${locale}.png"];
const LOCALE_JSON = ["assets/json/localizations/${locale}/"];

// Platforms that need their own HTML template (src/index<Platform>.html).
const SPECIAL_INDEX_TEMPLATE_PLATFORMS = ["Youtube"];

// Static folders served in dev and copied to dist as-is: [from (in src), to (in dist)].
const STATIC_DIRS: [string, string][] = [
    ["assets/images", "images"],
    ["extra", "extra"],
    ["assets/sounds", "sounds"],
    ["assets/spines", "spines"],
    ["assets/fonts", "fonts"],
    ["assets/json", "json"],
];

function getAdapterParams(platform: string) {
    const config = JSON.parse(readFileSync(path.resolve(SRC, "adapter.config.json"), "utf-8"));
    return { ...(config.default || {}), ...(config[platform] || {}) };
}

/**
 * Platform comes from `--mode <Platform>` (e.g. `vite build --mode Yandex`).
 * Plain `vite` / `vite build` (modes development/production) fall back to $PLATFORM or "Base".
 */
function resolvePlatform(mode: string) {
    if (mode === "development" || mode === "production") {
        return process.env.PLATFORM || "Base";
    }
    return mode;
}

/** Swaps index.html for src/index<Platform>.html on platforms that have their own template. */
function platformHtmlTemplate(platform: string): Plugin {
    const useSpecial = SPECIAL_INDEX_TEMPLATE_PLATFORMS.includes(platform);
    return {
        name: "platform-html-template",
        transformIndexHtml: {
            order: "pre",
            handler(html) {
                return useSpecial
                    ? readFileSync(path.resolve(SRC, `index${platform}.html`), "utf-8")
                    : html;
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
            for (const entry of [...LOCALE_IMAGES, ...LOCALE_JSON]) {
                excluded.push(path.resolve(SRC, entry.replace("${locale}", locale)));
            }
        }
    }
    const isExcluded = (file: string) => excluded.some((entry) => path.resolve(file).startsWith(entry));

    // Only the current platform's adapter is bundled (replaces webpack's require.context).
    const adapterPlatform: string = adapterParams?.platform || platform;
    const adapterFile = path.resolve(SRC, `ts/adapters/${adapterPlatform}Adapter.js`);
    if (!existsSync(adapterFile)) {
        throw new Error(`No adapter for platform "${adapterPlatform}": ${adapterFile}`);
    }

    const defines: Record<string, unknown> = {
        NODE_ENV: buildMode,
        MODE: buildMode,
        PLATFORM: adapterPlatform,
        ONLY_ONE_LOCALE: onlyOneLocale,
        ADAPTER_PARAMS: adapterParams,
    };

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
        },
        server: {
            port: 8000,
            open: true,
        },
        preview: {
            port: 8000,
        },
        build: {
            outDir: path.resolve(ROOT, "dist"),
            emptyOutDir: true,
            // Keep js/css at the dist root (as with webpack) so relative url()s in CSS keep working.
            assetsDir: "",
        },
        plugins: [
            platformHtmlTemplate(platform),
            viteStaticCopy({
                targets: STATIC_DIRS.map(([from, to]) => ({
                    src: `${from}/**/*`,
                    dest: to,
                    rename: { stripBase: from.split("/").length },
                    transform: excluded.length
                        ? {
                              encoding: "buffer" as const,
                              handler: (content: Buffer, filename: string) =>
                                  isExcluded(filename) ? null : content,
                          }
                        : undefined,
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
