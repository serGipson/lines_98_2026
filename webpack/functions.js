import path from "path";
import { fileURLToPath } from "url";
import TerserWebpackPlugin from "terser-webpack-plugin";
import CssMinimizerWebpackPlugin from "css-minimizer-webpack-plugin";
import { COPY_PLUGIN_PATTERNS, DEFINES, IS_DEV, IS_PROD, PLATFORM, SPECIAL_INDEX_TEMPLATE_PLATFORMS } from "./constants.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");

export function generFileName(ext, name = "[name]") {
    return IS_DEV ? `${name}.${ext}` : `${name}.[hash].${ext}`;
}

export function getIndexTemplate() {
    if (SPECIAL_INDEX_TEMPLATE_PLATFORMS.includes(PLATFORM)) {
        return `./index${PLATFORM}.html`;
    }
    return "./index.html";
}

export function optimization() {
    const conf = {
        splitChunks: {
            chunks: "all"
        },
        minimize: IS_PROD
    };

    if (IS_PROD) {
        conf.minimizer = [
            new CssMinimizerWebpackPlugin(),
            new TerserWebpackPlugin({
                exclude: /\.min\.js$/
            })
        ];
    }

    return conf;
}

export function addDefine(key, value) {
    DEFINES[`process.env.${key}`] = JSON.stringify(value);
}

export function addCopyPluginPattern(from, to, exclude = []) {
    COPY_PLUGIN_PATTERNS.push({
        from: path.resolve(PROJECT_ROOT, from),
        to: path.resolve(PROJECT_ROOT, to),
        noErrorOnMissing: true,
        filter: exclude?.length ? (file) => !exclude.find((entry) => file.includes(entry)) : undefined
    });
}

export function toAbsolutePath(relativePath) {
    return path.resolve(PROJECT_ROOT, relativePath);
}

export function toAbsolutePathList(relativePathList) {
    return relativePathList.map(toAbsolutePath);
}