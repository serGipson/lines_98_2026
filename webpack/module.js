import MiniCssExtractPlugin from "mini-css-extract-plugin";

export const module = {
    rules: [
        {
            test: /\.css$/,
            use: [MiniCssExtractPlugin.loader, {
                loader: 'css-loader',
                options: {
                  url: false
                }
              }
            ]
        },
        {
            test: /\.(png|jpg|svg|gif|webp)$/,
            use: ['file-loader']
        },
        {
            test: /\.js$/,
            exclude: [/node_modules/, /\.min\.js$/],
            use: {
                loader: 'babel-loader',
                options: {
                    presets: [
                        [
                            '@babel/preset-env', {
                                targets: "> 0.25%, not dead",
                                useBuiltIns: "entry",
                                corejs: "3.22"
                            }
                        ]
                    ],
                    plugins: ['@babel/plugin-transform-class-properties']
                }
            }
        },
        {
            test: /\.ts$/,
            exclude: /node_modules/,
            use: {
                loader: 'babel-loader',
                options: {
                    presets: [
                        [
                            '@babel/preset-env', {
                                targets: "> 0.25%, not dead",
                                useBuiltIns: "entry",
                                corejs: "3.22"
                            }
                        ],
                        '@babel/preset-typescript'
                    ],
                    plugins: ['@babel/plugin-transform-class-properties']
                }
            }
        },
        {
            test: /\.atlas$/,
            type: 'asset/source'
        }
    ]
};