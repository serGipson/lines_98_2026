import path from "path";
import { fileURLToPath } from "url";
import { readFileSync } from "fs";
import { MODE, PLATFORM, LOCALE_IMAGES, LOCALE_JSON } from "./webpack/constants.js";
import { generFileName, optimization, addDefine, toAbsolutePathList, addCopyPluginPattern } from "./webpack/functions.js";
import { createPlugins } from "./webpack/plugins.js";
import { module } from "./webpack/module.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const adapterConfig = JSON.parse(
    readFileSync(path.resolve(__dirname, "src/adapter.config.json"), "utf-8")
);

function getAdapterParams(platform) {
    return {
        ...(adapterConfig.default || {}),
        ...(adapterConfig[platform] || {}),
    };
};

const adapterParams = getAdapterParams(PLATFORM);
const ONLY_ONE_LOCALE = adapterParams?.flags?.only_one_locale || undefined;
const languages = ["en", "ru"];

const defines = {
    MODE: MODE,
    PLATFORM: adapterParams?.platform || PLATFORM,
    ONLY_ONE_LOCALE: ONLY_ONE_LOCALE,
    ADAPTER_PARAMS: adapterParams
};

const excludeImages = [];
const excludeJson = [];

if(!!ONLY_ONE_LOCALE) {
    languages.forEach(locale => {
        if(locale === ONLY_ONE_LOCALE) return;
        excludeImages.push(...toAbsolutePathList(LOCALE_IMAGES.map(image => image.replace("${locale}", locale))));
        excludeJson.push(...toAbsolutePathList(LOCALE_JSON.map(json => json.replace("${locale}", locale))));
    });
}

const copyPatterns = [
    {
        from: "src/assets/images",
        to: "dist/images",
        exclude: excludeImages
    },
    {
        from: "src/extra",
        to: "dist/extra"
    },
    {
        from: "src/assets/sounds",
        to: "dist/sounds"
    },
    {
        from: "src/assets/spines",
        to: "dist/spines"
    },
    {
        from: "src/assets/fonts",
        to: "dist/fonts"
    },
    {
        from: "src/assets/json",
        to: "dist/json",
        exclude: excludeJson
    },
    {
        from: "src/assets/spines",
        to: "dist/spines"
    }
];

Object.entries(defines).forEach(([key, value]) => {
    addDefine(key, value);
});

copyPatterns.forEach((pattern) => {
    addCopyPluginPattern(pattern.from, pattern.to, pattern.exclude);
});

export default {
    mode: MODE,
    context: path.resolve(__dirname, "src"),
    entry: ["./index.ts"],
    output: {
        filename: generFileName("js"),
        path: path.resolve(__dirname, "dist")
    },
    resolve: {
        extensions: [".ts", ".js"]
    },
    optimization: optimization(),
    devServer: {
        port: 8000,
        hot: MODE === "development"
    },
    plugins: createPlugins(),
    module
};