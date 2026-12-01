/**
 * Build settings shared by all platforms.
 * Read by vite.config.ts at build time; nothing from this file ends up in the game bundle
 * except the values that are explicitly injected (title, version info).
 */

/** Game name: used for <title> in index.html and for the version line in the console. */
export const GAME_TITLE = "Lines 98";

/**
 * Extra raw HTML lines for src/index.html.
 * src/index.html may also use the placeholders %GAME_TITLE% and %GAME_VERSION%,
 * which are replaced at build time.
 */
export type HtmlInjection = {
    /** Inserted at the top of <head> (right after <meta charset>), before any other script. */
    headPrepend?: string[];
    /** Inserted at the end of <head>. */
    head?: string[];
    /** Inserted at the end of <body>. */
    body?: string[];
};

/**
 * Per-platform HTML additions. Keys are platform names (as in `--mode <Platform>`);
 * "default" applies to every platform and goes first.
 */
export const PLATFORM_HTML: Record<string, HtmlInjection> = {
    default: {},
    Youtube: {
        // YouTube Playables SDK must be loaded before any other script.
        headPrepend: [`<script src="https://www.youtube.com/game_api/v1"></script>`],
    },
};
