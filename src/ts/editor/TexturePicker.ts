import { Assets, Spritesheet, Texture } from "pixi.js";
import { createTextField } from "./fields";
import { createElement, hostDocument, hostWindow, own } from "./editorHost";

/** A texture the game has loaded, by the path UI data uses: "ui/arrow" or "dark_gradient". */
export interface TextureEntry {
    path: string;
    texture: Texture;
}

const THUMBNAIL_SIZE: number = 56;
const MANIFEST_URL: string = "res/manifest.json";

let imageNames: Promise<Array<string>> | null = null;

/** Image names from the AssetPack manifest ("ui", "dark_gradient"...), loaded once. */
function loadImageNames(): Promise<Array<string>> {
    imageNames ??= fetch(MANIFEST_URL)
        .then((response) => response.json())
        .then((manifest: { bundles: Array<{ assets: Array<{ alias: string | Array<string> }> }> }) => {
            const names: Set<string> = new Set();
            manifest.bundles.forEach((bundle) => bundle.assets.forEach((asset) => {
                const aliases: Array<string> = Array.isArray(asset.alias) ? asset.alias : [asset.alias];
                // "images/ui" and "images/logo_en.png" -> "ui", "logo_en" (the shortest alias has no extension).
                const alias: string = aliases.reduce((best, item) => item.length < best.length ? item : best);
                if(alias.startsWith("images/"))names.add(alias.slice("images/".length));
            }));
            return [...names];
        })
        .catch(() => []);
    return imageNames;
}

/**
 * Every texture that is loaded now: single images and every frame of loaded spritesheets.
 * Packages that aren't loaded yet don't show up.
 */
export async function listTextures(): Promise<Array<TextureEntry>> {
    const entries: Array<TextureEntry> = [];
    (await loadImageNames()).forEach((name) => {
        const alias: string = `images/${name}`;
        if(!Assets.cache.has(alias))return;
        const data: unknown = Assets.get(alias);
        if(data instanceof Texture) {
            entries.push({ path: name, texture: data });
        } else if(data instanceof Spritesheet) {
            Object.entries(data.textures).forEach(([key, texture]) => {
                // Frames keep their file extension in the atlas ("close.png"); UI data doesn't.
                entries.push({ path: `${name}/${key.replace(/\.[^./]+$/, "")}`, texture });
            });
        }
    });
    return entries.sort((first, second) => first.path.localeCompare(second.path));
}

/** A small picture of a texture, cut out of its atlas. */
function drawThumbnail(texture: Texture, size: number): HTMLCanvasElement {
    const canvas: HTMLCanvasElement = createElement("canvas"),
        ratio: number = hostWindow.devicePixelRatio || 1,
        resource = texture.source.resource as CanvasImageSource | undefined,
        resolution: number = texture.source.resolution || 1,
        frame = texture.frame;

    canvas.width = canvas.height = size * ratio;
    canvas.style.width = canvas.style.height = `${size}px`;
    const context: CanvasRenderingContext2D | null = canvas.getContext("2d");
    if(!context || !resource || !frame.width || !frame.height)return canvas;

    const scale: number = Math.min(size * ratio / frame.width, size * ratio / frame.height),
        width: number = frame.width * scale,
        height: number = frame.height * scale;
    try {
        context.drawImage(
            resource,
            frame.x * resolution, frame.y * resolution, frame.width * resolution, frame.height * resolution,
            (canvas.width - width) / 2, (canvas.height - height) / 2, width, height
        );
    } catch(e) {
        // A resource the 2D canvas can't draw (e.g. a compressed texture): the thumbnail stays empty.
    }
    return canvas;
}

/** Popup with every loaded texture; one is open at a time. */
class TexturePicker {
    private popup: HTMLDivElement | null = null;
    private closeOnOutside = (event: PointerEvent): void => {
        if(this.popup && !this.popup.contains(event.target as Node))this.close();
    };

    public async open(anchor: HTMLElement, current: string, onPick: (path: string) => void): Promise<void> {
        this.close();
        const popup: HTMLDivElement = createElement("div"),
            search: HTMLInputElement = createElement("input"),
            grid: HTMLDivElement = createElement("div"),
            rect: DOMRect = anchor.getBoundingClientRect();

        this.popup = popup;
        popup.className = "ui-editor-picker";
        popup.style.top = `${Math.min(rect.bottom + 4, hostWindow.innerHeight - 360)}px`;
        popup.style.right = `${Math.max(hostWindow.innerWidth - rect.right, 8)}px`;
        search.className = "ui-editor-input";
        search.placeholder = "Search textures";
        grid.className = "ui-editor-picker-grid";
        grid.textContent = "Loading…";
        popup.append(search, grid);
        hostDocument.body.append(own(popup));
        search.focus();

        popup.addEventListener("keydown", (event: KeyboardEvent) => {
            if(event.key === "Escape")this.close();
        });
        // Added after this click, which would close it at once otherwise.
        setTimeout(() => hostDocument.addEventListener("pointerdown", this.closeOnOutside), 0);

        const entries: Array<TextureEntry> = await listTextures();
        if(this.popup !== popup)return;

        const items: Array<[TextureEntry, HTMLElement]> = entries.map((entry) => {
            const item: HTMLButtonElement = createElement("button"),
                name: HTMLSpanElement = createElement("span");
            item.className = "ui-editor-picker-item";
            item.classList.toggle("is-current", entry.path === current);
            item.title = entry.path;
            name.textContent = entry.path;
            item.append(drawThumbnail(entry.texture, THUMBNAIL_SIZE), name);
            item.addEventListener("click", () => {
                onPick(entry.path);
                this.close();
            });
            return [entry, item];
        });

        const filter = (): void => {
            const query: string = search.value.trim().toLowerCase(),
                shown: Array<HTMLElement> = items
                    .filter(([entry]) => entry.path.toLowerCase().includes(query))
                    .map(([, item]) => item);
            grid.replaceChildren(...shown);
            if(!shown.length)grid.textContent = entries.length ? "Nothing found" : "No textures loaded yet";
        };
        search.addEventListener("input", filter);
        filter();
        items.find(([entry]) => entry.path === current)?.[1].scrollIntoView({ block: "nearest" });
    }

    public close(): void {
        hostDocument.removeEventListener("pointerdown", this.closeOnOutside);
        this.popup?.remove();
        this.popup = null;
    }
}

const picker: TexturePicker = new TexturePicker();

export interface TextureFieldOptions {
    value: unknown;
    hint?: string;
    /** Shown while the field is empty, e.g. the base element's texture. */
    placeholder?: string;
    onCommit: (value: unknown) => void;
}

/**
 * A texture path with a button that opens the picker. Marks paths that aren't among
 * the loaded textures (a typo, or a frame missing from the atlas).
 */
export function createTextureField(options: TextureFieldOptions): HTMLElement {
    const wrap: HTMLDivElement = createElement("div"),
        button: HTMLButtonElement = createElement("button");

    const checkExists = (value: unknown): void => {
        const path: string = typeof value === "string" ? value : "";
        if(!path) {
            input.classList.remove("is-warning");
            return;
        }
        void listTextures().then((entries) => {
            const missing: boolean = entries.length > 0 && !entries.some((entry) => entry.path === path);
            input.classList.toggle("is-warning", missing);
            if(missing)input.title = `"${path}" is not among the loaded textures`;
        });
    };

    const input: HTMLInputElement = createTextField({
        value: options.value,
        placeholder: options.placeholder,
        hint: options.hint,
        parse: (text: string) => text === "" ? undefined : text,
        onCommit: (value) => {
            options.onCommit(value);
            checkExists(value);
        }
    });

    wrap.className = "ui-editor-texture";
    button.className = "ui-editor-picker-button";
    button.textContent = "▦";
    button.title = "Pick a texture";
    button.addEventListener("click", () => {
        void picker.open(wrap, input.value, (path: string) => {
            input.value = path;
            input.dispatchEvent(new Event("change"));
        });
    });

    wrap.append(input, button);
    checkExists(options.value);
    return wrap;
}
