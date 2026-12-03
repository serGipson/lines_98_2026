import type { Container } from "pixi.js";
import { getBuiltUiTrees, UiTree } from "../view/ui/layout/buildUi";
import type { UiNodeData } from "../view/ui/layout/uiData";
import type { EditorElement } from "./EditorState";
import { formatLayoutJson } from "./formatLayoutJson";

const SAVE_URL: string = "/__ui-editor/save";

export interface SaveResult {
    name: string;
    ok: boolean;
    message: string;
}

/**
 * The UI descriptions being edited. A tree's data is changed in place, applied to every
 * tree built from it, and written back to src/ts/view/layouts/<name>.json on save.
 */
export class EditorDocuments {
    private readonly unsaved: Set<string> = new Set();
    private readonly listeners: Set<() => void> = new Set();

    constructor() {
        window.addEventListener("beforeunload", (event: BeforeUnloadEvent) => {
            if(!this.unsaved.size)return;
            event.preventDefault();
        });
    }

    public getUnsavedNames(): Array<string> {
        return [...this.unsaved];
    }

    public isUnsaved(name: string): boolean {
        return this.unsaved.has(name);
    }

    public onChange(listener: () => void): void {
        this.listeners.add(listener);
    }

    /** Sets (or with undefined removes) one layout style of an element and shows it at once. */
    public setLayoutValue(element: EditorElement, key: string, value: unknown): void {
        const data: UiNodeData | undefined = element.tree.getData(element.view);
        if(!data)return;
        const layout: Record<string, unknown> = { ...(data.layout ?? {}) };
        if(value === undefined)delete layout[key];
        else layout[key] = value;
        if(Object.keys(layout).length)data.layout = layout;
        else delete data.layout;

        forEachViewOf(data, (tree, view) => tree.applyLayout(view));
        this.markUnsaved(element.tree.name);
    }

    /**
     * Sets (or with undefined removes) one prop of an element.
     * Returns false when its component can't update a view that exists: it shows after a reload.
     */
    public setPropValue(element: EditorElement, key: string, value: unknown): boolean {
        const data: UiNodeData | undefined = element.tree.getData(element.view);
        if(!data)return false;
        const props: Record<string, unknown> = { ...(data.props ?? {}) };
        if(value === undefined)delete props[key];
        else props[key] = value;
        if(Object.keys(props).length)data.props = props;
        else delete data.props;

        let live: boolean = true;
        forEachViewOf(data, (tree, view) => {
            live = tree.applyProps(view) && live;
        });
        this.markUnsaved(element.tree.name);
        return live;
    }

    /** Changes the id of an element. Throws when another element of the tree has it. */
    public renameElement(element: EditorElement, id: string): void {
        const data: UiNodeData | undefined = element.tree.getData(element.view);
        if(!data || (data.id ?? "") === id)return;
        const trees: Array<[UiTree, Container]> = [];
        forEachViewOf(data, (tree, view) => trees.push([tree, view]));
        // Check every tree first, so a refused id changes nothing.
        trees.forEach(([tree, view]) => {
            if(id && tree.has(id) && tree.get(id) !== view)throw new Error(`id "${id}" is already used`);
        });
        trees.forEach(([tree, view]) => tree.renameElement(view, id));
        this.markUnsaved(element.tree.name);
    }

    /** Writes every changed description to its file. */
    public async saveAll(): Promise<Array<SaveResult>> {
        const results: Array<SaveResult> = [];
        for(const name of this.getUnsavedNames()) {
            results.push(await this.save(name));
        }
        return results;
    }

    private async save(name: string): Promise<SaveResult> {
        const tree: UiTree | undefined = getBuiltUiTrees().find((item) => item.name === name);
        if(!tree)return { name, ok: false, message: `${name}: no tree to save` };

        try {
            const response: Response = await fetch(SAVE_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json", "X-UI-Editor": "1" },
                body: JSON.stringify({ name, text: formatLayoutJson(tree.data) })
            });
            const answer: { ok: boolean, file?: string, error?: string } = await response.json();
            if(!answer.ok)return { name, ok: false, message: `${name}: ${answer.error}` };
            this.unsaved.delete(name);
            this.notify();
            return { name, ok: true, message: `Saved ${answer.file}` };
        } catch(error) {
            return { name, ok: false, message: `${name}: ${(error as Error).message}` };
        }
    }

    private markUnsaved(name: string): void {
        this.unsaved.add(name);
        this.notify();
    }

    private notify(): void {
        this.listeners.forEach((listener) => listener());
    }
}

/** Every view built from this piece of data, in every tree (one file can be used twice). */
function forEachViewOf(data: UiNodeData, callback: (tree: UiTree, view: Container) => void): void {
    getBuiltUiTrees().forEach((tree) => {
        tree.views.forEach((view) => {
            if(tree.getData(view) === data)callback(tree, view);
        });
    });
}
