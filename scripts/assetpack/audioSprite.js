/**
 * AssetPack pipes for audio sprites: a folder of sounds (tag `sprite`, see layout.js) becomes one
 * audio file with all clips back to back. The clip timings go into the manifest as
 * `data.sprites` ({ clip: { start, end } } in seconds), which @pixi/sound reads when it loads
 * the file through Assets, so `sound.play("sfx", { sprite: "click" })` works out of the box.
 *
 *   audioSprite()          - transform: builds the file (put it before pixiPipes, so the result
 *                            still goes through the audio, cache-busting and manifest pipes)
 *   audioSpriteManifest()  - finish: writes the clip timings into the manifest (after pixiPipes)
 */
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createNewAssetAt, findAssets } from "@assetpack/core";
import { SOUND_EXT } from "./layout.js";

// AssetPack ships ffmpeg (@ffmpeg-installer); $FFMPEG_PATH overrides it.
const requireFromAssetPack = createRequire(fileURLToPath(import.meta.resolve("@assetpack/core")));
const FFMPEG = process.env.FFMPEG_PATH || requireFromAssetPack("@ffmpeg-installer/ffmpeg").path;

const BYTES_PER_SAMPLE = 2; // s16le

function ffmpeg(args, input) {
    return new Promise((resolve, reject) => {
        const child = spawn(FFMPEG, ["-hide_banner", "-v", "error", ...args]);
        const out = [];
        const err = [];
        child.stdout.on("data", (chunk) => out.push(chunk));
        child.stderr.on("data", (chunk) => err.push(chunk));
        child.on("error", reject);
        child.on("close", (code) =>
            code === 0 ? resolve(Buffer.concat(out)) : reject(new Error(`ffmpeg: ${Buffer.concat(err).toString().trim()}`)),
        );
        child.stdin.on("error", () => {});
        child.stdin.end(input);
    });
}

const decode = (file, { sampleRate, channels }) =>
    ffmpeg(["-i", file, "-f", "s16le", "-acodec", "pcm_s16le", "-ar", String(sampleRate), "-ac", String(channels), "pipe:1"]);

/** Encodes through a temp file so the encoder can write a complete header (exact mp3 length). */
async function encode(pcm, { sampleRate, channels, codec, bitrate, ext }) {
    const dir = await mkdtemp(path.join(os.tmpdir(), "audio-sprite-"));
    const out = path.join(dir, "out" + ext);
    try {
        await ffmpeg(
            ["-f", "s16le", "-ar", String(sampleRate), "-ac", String(channels), "-i", "pipe:0", "-codec:a", codec, "-b:a", bitrate, "-y", out],
            pcm,
        );
        return await readFile(out);
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
}

const round = (seconds) => Math.round(seconds * 10000) / 10000;

export function audioSprite(options = {}) {
    return {
        name: "audio-sprite",
        folder: true,
        defaultOptions: {
            /** Silence between clips, seconds (keeps a clip from bleeding into the next one). */
            gap: 0.25,
            sampleRate: 44100,
            channels: 2,
            codec: "libmp3lame",
            bitrate: "128k",
            ext: ".mp3",
            ...options,
        },
        tags: { sprite: "sprite" },
        test(asset) {
            return asset.isFolder && asset.metaData[this.tags.sprite];
        },
        async transform(asset, opts) {
            asset.skipChildren();
            const files = findAssets((child) => !child.isFolder && SOUND_EXT.includes(child.extension.toLowerCase()), asset, true)
                .map((child) => child.path)
                .sort();
            if (!files.length) return [];

            const clipName = (file) => path.basename(file, path.extname(file));
            const names = files.map(clipName);
            const duplicate = names.find((name, i) => names.indexOf(name) !== i);
            if (duplicate) throw new Error(`[audio-sprite] ${asset.path}: two clips named "${duplicate}"`);

            const bytesPerSecond = opts.sampleRate * opts.channels * BYTES_PER_SAMPLE;
            const silence = Buffer.alloc(Math.round(opts.gap * opts.sampleRate) * opts.channels * BYTES_PER_SAMPLE);
            const chunks = [];
            const sprites = {};
            let offset = 0;
            for (const file of files) {
                const pcm = await decode(file, opts);
                if (chunks.length) {
                    chunks.push(silence);
                    offset += silence.length;
                }
                sprites[clipName(file)] = {
                    start: round(offset / bytesPerSecond),
                    end: round((offset + pcm.length) / bytesPerSecond),
                };
                chunks.push(pcm);
                offset += pcm.length;
            }

            const name = path.basename(asset.path).replace(/\{[^}]*\}/g, "");
            const audio = createNewAssetAt(asset, name + opts.ext);
            audio.buffer = await encode(Buffer.concat(chunks), opts);
            // transformData is kept in AssetPack's cache, so cached runs still know the clips.
            audio.transformData.sprites = sprites;
            return [audio];
        },
    };
}

export function audioSpriteManifest({ output }) {
    return {
        name: "audio-sprite-manifest",
        folder: false,
        defaultOptions: {},
        async finish(root, _options, pipeSystem) {
            const manifest = JSON.parse(await readFile(output, "utf-8"));
            const spriteByFile = new Map();
            for (const folder of findAssets((asset) => asset.isFolder && asset.metaData.sprite, root, true)) {
                for (const built of folder.transformChildren) {
                    const sprites = built.transformData?.sprites;
                    if (!sprites) continue;
                    for (const final of built.getFinalTransformedChildren()) {
                        spriteByFile.set(path.relative(pipeSystem.outputPath, final.path).split(path.sep).join("/"), sprites);
                    }
                }
            }
            if (!spriteByFile.size) return;

            for (const bundle of manifest.bundles) {
                for (const entry of bundle.assets) {
                    const sources = (Array.isArray(entry.src) ? entry.src : [entry.src]).map((src) => (typeof src === "string" ? src : src.src));
                    const sprites = sources.map((src) => spriteByFile.get(src)).find(Boolean);
                    if (sprites) entry.data = { ...entry.data, sprites };
                }
            }
            await writeFile(output, JSON.stringify(manifest, null, 2));
        },
    };
}
