import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const SAVE_URL = "/__ui-editor/save";
/** Layout names are file names without folders: infoPanel -> infoPanel.json. Starts with a letter. */
const NAME_PATTERN = /^[A-Za-z][A-Za-z0-9_-]*$/;
const MAX_BODY_SIZE = 1024 * 1024;
/** Subfolders of the layouts folder the editor may write to: base elements (src/ts/ui/uiPresets.ts). */
const FOLDERS = ["presets"];

/**
 * Dev server endpoint of the UI editor (src/ts/editor): writes layout JSON files.
 *
 *   POST /__ui-editor/save   { "name": "infoPanel", "text": "{ ... }\n" }
 *   -> <layoutsDir>/infoPanel.json, only a file that exists.
 *   POST /__ui-editor/save   { "name": "myScreen", "text": "...", "create": true }
 *   -> <layoutsDir>/myScreen.json, only a file that doesn't exist yet (never overwrites: 409).
 *   POST /__ui-editor/save   { "name": "closeButton", "folder": "presets", "text": "...", "create"?: true }
 *   -> <layoutsDir>/presets/closeButton.json (a base element), the same rules.
 *
 * Only the dev server has it. The custom X-UI-Editor header can't be sent cross-site without
 * a CORS preflight, so other web pages can't write files through it.
 * A file the editor has just saved or created doesn't reload the page (the editor already shows
 * that state); edits made in an IDE reload it as usual.
 */
export function uiEditorPlugin({ layoutsDir }) {
    const root = path.resolve(layoutsDir);
    /** file -> text the editor wrote there. */
    const savedTexts = new Map();

    return {
        name: "lines98-ui-editor",
        apply: "serve",
        // After Vite's own plugins: a new file also makes vite:import-glob ask to reload the
        // editor's file list (src/ts/editor/layoutFiles.ts), and only a later plugin can drop that.
        enforce: "post",

        configureServer(server) {
            server.middlewares.use(SAVE_URL, (request, response) => {
                handleSave(request, root, savedTexts)
                    .then((file) => sendJson(response, 200, { ok: true, file: path.relative(process.cwd(), file) }))
                    .catch((error) => sendJson(response, error.status ?? 500, { ok: false, error: error.message }));
            });
        },

        hotUpdate({ file, read, modules }) {
            const saved = savedTexts.get(path.resolve(file));
            if (saved === undefined) return;
            return Promise.resolve(read()).then((text) => {
                if (text !== saved) {
                    savedTexts.delete(path.resolve(file));
                    return undefined;
                }
                // No reload, but the modules that read the file (a glob's list of files included)
                // are built again on the next load, so a reload shows a file the editor has just made.
                modules.forEach((module) => this.environment.moduleGraph.invalidateModule(module));
                return [];
            });
        },
    };
}

async function handleSave(request, root, savedTexts) {
    if (request.method !== "POST") throw httpError(405, "POST only");
    if (request.headers["x-ui-editor"] !== "1") throw httpError(403, "Missing X-UI-Editor header");

    const body = JSON.parse(await readBody(request));
    const { name, text, create, folder } = body ?? {};
    if (typeof name !== "string" || !NAME_PATTERN.test(name)) throw httpError(400, `Bad layout name: ${name}`);
    if (folder !== undefined && !FOLDERS.includes(folder)) throw httpError(400, `Bad folder: ${folder}`);
    if (typeof text !== "string") throw httpError(400, "No text");

    const data = JSON.parse(text);
    if (!data || typeof data.type !== "string") throw httpError(400, "Not a UI description (no \"type\")");

    const directory = folder ? path.join(root, folder) : root;
    const file = path.join(directory, `${name}.json`);
    const shown = folder ? `${folder}/${name}.json` : `${name}.json`;
    if (path.dirname(file) !== directory) throw httpError(400, `Bad layout name: ${name}`);

    if (create === true) {
        await mkdir(directory, { recursive: true });
        savedTexts.set(file, text);
        try {
            // "wx": fails when the file exists, so a new layout never replaces another one.
            await writeFile(file, text, { encoding: "utf-8", flag: "wx" });
        } catch (error) {
            savedTexts.delete(file);
            if (error.code === "EEXIST") throw httpError(409, `${shown} already exists`);
            throw error;
        }
        return file;
    }

    try {
        await access(file);
    } catch {
        throw httpError(404, `No layout file ${shown}`);
    }

    savedTexts.set(file, text);
    await writeFile(file, text, "utf-8");
    return file;
}

function readBody(request) {
    return new Promise((resolve, reject) => {
        let body = "";
        request.setEncoding("utf-8");
        request.on("data", (chunk) => {
            body += chunk;
            if (body.length > MAX_BODY_SIZE) {
                reject(httpError(413, "Too large"));
                request.destroy();
            }
        });
        request.on("end", () => resolve(body));
        request.on("error", reject);
    });
}

function httpError(status, message) {
    return Object.assign(new Error(message), { status });
}

function sendJson(response, status, data) {
    response.statusCode = status;
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify(data));
}
