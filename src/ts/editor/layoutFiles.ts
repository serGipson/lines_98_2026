import type { UiNodeData } from "../ui/uiData";
import type { UiPresetData } from "../ui/uiPresets";

/**
 * The layout files of src/ts/view/layouts, to open those the game isn't showing.
 * The data comes from the same modules the game imports, so a file opened here and a screen
 * built from it later share one object and every edit shows in both.
 */
const modules: Record<string, () => Promise<UiNodeData>> = import.meta.glob<UiNodeData>(
    "../view/layouts/*.json",
    { import: "default" }
);
const loaders: Map<string, () => Promise<UiNodeData>> = new Map(
    Object.entries(modules).map(([file, load]) => [file.replace(/^.*\/(.+)\.json$/, "$1"), load])
);
/** Files made in the editor since the page loaded (the list above doesn't have them yet). */
const created: Map<string, UiNodeData> = new Map();

/** Every layout file name, sorted. */
export function getLayoutNames(): Array<string> {
    return [...new Set([...loaders.keys(), ...created.keys()])].sort((a, b) => a.localeCompare(b));
}

export function loadLayout(name: string): Promise<UiNodeData> {
    const data: UiNodeData | undefined = created.get(name);
    if(data)return Promise.resolve(data);
    const load: (() => Promise<UiNodeData>) | undefined = loaders.get(name);
    return load ? load() : Promise.reject(new Error(`No layout file ${name}.json`));
}

/** Keeps a new file's data, so it can be opened again before the page reloads. */
export function rememberLayout(name: string, data: UiNodeData): void {
    created.set(name, data);
}

/** What a new file starts with: a box over the whole screen that centers its children. */
export function createEmptyLayout(): UiNodeData {
    return {
        type: "container",
        layout: { flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }
    };
}

/** What a new component starts with: a column box; the area it is shown in can be resized. */
export function createEmptyComponent(): UiPresetData {
    return {
        type: "container",
        layout: { width: 240, height: 120, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }
    };
}
