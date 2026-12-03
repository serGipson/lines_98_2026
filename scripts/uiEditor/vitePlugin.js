import { access, writeFile } from "node:fs/promises";
import path from "node:path";

const SAVE_URL = "/__ui-editor/save";
/** Layout names are file names without folders: infoPanel -> infoPanel.json. */
const NAME_PATTERN = /^[A-Za-z0-9_-]+$/;
const MAX_BODY_SIZE = 1024 * 1024;

/**
 * Dev server endpoint of the UI editor (src/ts/editor): writes layout JSON files.
 *
 *   POST /__ui-editor/save   { "name": "infoPanel", "text": "{ ... }\n" }
 *   -> <layoutsDir>/infoPanel.json (only files that exist; new layouts are created by hand)
 *
 * Only the dev server has it. The custom X-UI-Editor header can't be sent cross-site without
 * a CORS preflight, so other web pages can't write files through it.
 * A file the editor has just saved doesn't reload the page (the editor already shows that
 * state); edits made in an IDE reload it as usual.
 */
export function uiEditorPlugin({ layoutsDir }) {
    const root = path.resolve(layoutsDir);
    /** file -> text the editor wrote there. */
    const savedTexts = new Map();

    return {
        name: "lines98-ui-editor",
        apply: "serve",

        configureServer(server) {
            server.middlewares.use(SAVE_URL, (request, response) => {
                handleSave(request, root, savedTexts)
                    .then((file) => sendJson(response, 200, { ok: true, file: path.relative(process.cwd(), file) }))
                    .catch((error) => sendJson(response, error.status ?? 500, { ok: false, error: error.message }));
            });
        },

        hotUpdate({ file, read }) {
            const saved = savedTexts.get(path.resolve(file));
            if (saved === undefined) return;
            return Promise.resolve(read()).then((text) => {
                if (text === saved) return [];
                savedTexts.delete(path.resolve(file));
                return undefined;
            });
        },
    };
}

async function handleSave(request, root, savedTexts) {
    if (request.method !== "POST") throw httpError(405, "POST only");
    if (request.headers["x-ui-editor"] !== "1") throw httpError(403, "Missing X-UI-Editor header");

    const body = JSON.parse(await readBody(request));
    const { name, text } = body ?? {};
    if (typeof name !== "string" || !NAME_PATTERN.test(name)) throw httpError(400, `Bad layout name: ${name}`);
    if (typeof text !== "string") throw httpError(400, "No text");

    const data = JSON.parse(text);
    if (!data || typeof data.type !== "string") throw httpError(400, "Not a UI description (no \"type\")");

    const file = path.join(root, `${name}.json`);
    if (path.dirname(file) !== root) throw httpError(400, `Bad layout name: ${name}`);
    try {
        await access(file);
    } catch {
        throw httpError(404, `No layout file ${name}.json`);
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
