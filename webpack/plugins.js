import MiniCssExtractPlugin from "mini-css-extract-plugin";
import HTMLWebpackPlugin from "html-webpack-plugin";
import { CleanWebpackPlugin } from "clean-webpack-plugin";
import CopyWebpackPlugin from "copy-webpack-plugin";
import webpack from "webpack";

import { COPY_PLUGIN_PATTERNS, DEFINES, IS_PROD } from "./constants.js";
import { generFileName, getIndexTemplate } from "./functions.js";

export function createPlugins() {
    return [
        new webpack.DefinePlugin(DEFINES),
        new HTMLWebpackPlugin({
            template: getIndexTemplate(),
            minify: {
                collapseWhitespace: false,
                removeComments: IS_PROD
            }
        }),
        new CleanWebpackPlugin(),
        new CopyWebpackPlugin({
            patterns: COPY_PLUGIN_PATTERNS
        }),
        new MiniCssExtractPlugin({
            filename: generFileName("css", "style")
        })
    ];
}