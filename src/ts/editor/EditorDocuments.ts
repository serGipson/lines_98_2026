import type { Container } from "pixi.js";
import { getBuiltUiTrees, UiTree } from "../ui/buildUi";
import { getUiComponent, UiComponent } from "../ui/uiComponents";
import type { UiNodeData } from "../ui/uiData";
import { collectUsedPresets, getUiPreset, registerUiPreset, unregisterUiPreset, UiPresetData } from "../ui/uiPresets";
import { EditCommand, EditHistory } from "./EditHistory";
import { listenOnHost } from "./editorHost";
import type { EditorElement } from "./EditorState";
import { formatLayoutJson } from "./formatLayoutJson";
import {
    canHoldChildren,
    cloneWithNewIds,
    collectIds,
    contains,
    DataPlace,
    findPlace,
    insertChild,
    removeChild,
    uniqueId
} from "./uiDataEdits";

const SAVE_URL: string = "/__ui-editor/save";
/** Documents of components are named "presets/<name>"; the rest are layout files. */
const PRESET_FOLDER: string = "presets";

/** Name of the document of a component (what Save lists and writes; also the name of its tree while it is shown alone). */
export function presetDocumentName(name: string): string {
    return `${PRESET_FOLDER}/${name}`;
}

/** The component a document (or a tree shown alone) is, or null for a layout file. */
export function presetNameOf(document: string): string | null {
    return document.startsWith(`${PRESET_FOLDER}/`) ? document.slice(PRESET_FOLDER.length + 1) : null;
}

/**
 * What changed: "value" (a style, prop or id: fields stay as they are), "structure"
 * (elements added, removed or moved), "history" (undo / redo: anything may differ), "save".
 */
export type DocumentsChange = "value" | "structure" | "history" | "save";

export interface SaveResult {
    name: string;
    ok: boolean;
    message: string;
}

/** A new element and the tree it went to, so the editor can select it. */
export interface AddedElement {
    tree: UiTree;
    data: UiNodeData;
}

/**
 * The UI descriptions being edited. Every change is a command in the undo history: it changes
 * the data in place, shows the change in every tree built from that data, and marks the file
 * unsaved; Save writes src/ts/view/layouts/<name>.json. New files are made with createFile()
 * and written only where no file of that name is (the dev server refuses to overwrite).
 * Base elements (presets, see ui/uiPresets.ts) are documents too: "presets/<name>" is written
 * to src/ts/view/layouts/presets/<name>.json, and editing one shows at once in every element made from it.
 */
export class EditorDocuments {
    readonly history: EditHistory = new EditHistory();
    private readonly unsaved: Set<string> = new Set();
    /**
     * The text of each edited file as it is on disk (when it was first edited, or last saved):
     * a file whose data reads the same again (values typed back, undo) has nothing to save.
     */
    private readonly savedTexts: Map<string, string> = new Map();
    /** The data of every file edited or made here, by name: saving doesn't need its tree on the stage. */
    private readonly files: Map<string, UiNodeData> = new Map();
    /** Files made here and not written yet. */
    private readonly newFiles: Set<string> = new Set();
    private readonly listeners: Set<(change: DocumentsChange) => void> = new Set();
    private readonly nodeKeys: WeakMap<object, number> = new WeakMap();
    private nextNodeKey: number = 1;

    constructor() {
        const warnUnsaved = (event: BeforeUnloadEvent): void => {
            if(!this.unsaved.size)return;
            event.preventDefault();
        };
        // Closing or reloading the editor's page, or a reload of the game's frame alone.
        listenOnHost("beforeunload", warnUnsaved);
        window.addEventListener("beforeunload", warnUnsaved);
    }

    public getUnsavedNames(): Array<string> {
        return [...this.unsaved];
    }

    /** Names of files made here and not saved yet (they are taken too). */
    public getNewFileNames(): Array<string> {
        return [...this.newFiles];
    }

    /** Starts a new file; Save creates it. The name must be free (see checkNewLayoutName). */
    public createFile(name: string, data: UiNodeData): void {
        this.files.set(name, data);
        this.newFiles.add(name);
        this.unsaved.add(name);
        this.notify("structure");
    }

    /** Starts a new component; Save creates presets/<name>.json. The name must be free. */
    public createComponent(name: string, data: UiPresetData): void {
        if(getUiPreset(name))throw new Error(`Component "${name}" already exists`);
        const document: string = presetDocumentName(name);
        registerUiPreset(name, data);
        this.files.set(document, data as UiNodeData);
        this.newFiles.add(document);
        this.unsaved.add(document);
        this.notify("structure");
    }

    public onChange(listener: (change: DocumentsChange) => void): void {
        this.listeners.add(listener);
    }

    // Values

    /** Sets (or with undefined removes) one layout style of an element and shows it at once. */
    public setLayoutValue(element: EditorElement, key: string, value: unknown): void {
        const node: UiNodeData | undefined = this.getOwnData(element);
        if(!node)return;
        if(node.layout?.[key as keyof typeof node.layout] === value)return;
        // Undo puts the whole object back, so a removed key returns to its place in the file.
        const before: UiNodeData["layout"] = node.layout,
            show = (): void => this.forEachView(element.tree, node, (tree, view) => tree.applyLayout(view));
        this.runTree(element.tree, "value", {
            label: `Change ${key}`,
            mergeKey: `layout:${this.nodeKey(node)}:${key}`,
            apply: () => {
                setEntry(node, "layout", key, value);
                show();
            },
            revert: () => {
                restoreField(node, "layout", before);
                show();
            }
        });
    }

    /**
     * Sets (or with undefined removes) one prop of an element.
     * Returns false when its component can't update a view that exists: it shows after a reload.
     */
    public setPropValue(element: EditorElement, key: string, value: unknown): boolean {
        const node: UiNodeData | undefined = this.getOwnData(element);
        if(!node)return false;
        if(JSON.stringify(node.props?.[key]) !== JSON.stringify(value)) {
            const before: UiNodeData["props"] = node.props,
                show = (): void => this.forEachView(element.tree, node, (tree, view) => tree.applyProps(view));
            this.runTree(element.tree, "value", {
                label: `Change ${key}`,
                mergeKey: `props:${this.nodeKey(node)}:${key}`,
                apply: () => {
                    setEntry(node, "props", key, value);
                    show();
                },
                revert: () => {
                    restoreField(node, "props", before);
                    show();
                }
            });
        }
        return !!element.tree.getComponent(element.view)?.update;
    }

    /** Changes the id of an element. Throws when another element of the tree has it. */
    public renameElement(element: EditorElement, id: string): void {
        const node: UiNodeData | undefined = this.getOwnData(element);
        if(!node || (node.id ?? "") === id)return;
        const taken: Set<string> = collectIds(element.tree.data);
        if(node.id)taken.delete(node.id);
        if(id && taken.has(id))throw new Error(`id "${id}" is already used`);

        const before: string | undefined = node.id;
        const write = (newId: string | undefined) => (): void => {
            if(newId)node.id = newId;
            else delete node.id;
            this.syncTrees(element.tree);
        };
        this.runTree(element.tree, "value", { label: "Rename", apply: write(id || undefined), revert: write(before) });
    }

    // Base elements

    /**
     * Makes a new base from the element: its type, layout and props go to the base and the
     * element keeps only its id, children and the base's name, so it looks the same.
     * Save creates presets/<name>.json. The name must be free (see checkNewLayoutName).
     */
    public makePreset(element: EditorElement, name: string): void {
        const node: UiNodeData | undefined = this.getOwnData(element);
        if(!node)return;
        if(getUiPreset(name))throw new Error(`Base "${name}" already exists`);
        if(node.preset)throw new Error(`It is made from the base "${node.preset}" already`);

        const document: string = presetDocumentName(name),
            before: UiNodeData = { ...node },
            preset: UiPresetData = JSON.parse(JSON.stringify({
                type: node.type,
                layout: node.layout,
                props: node.props,
                children: node.children
            })),
            after: UiNodeData = { ...node, preset: name };
        delete after.layout;
        delete after.props;
        delete after.children;
        // After Save and an undo the file stays: the base stays too, so redo finds it.
        let written: boolean = false;

        this.runTree(element.tree, "structure", {
            label: `Make base ${name}`,
            apply: () => {
                registerUiPreset(name, preset);
                if(!written) {
                    this.files.set(document, preset as UiNodeData);
                    this.newFiles.add(document);
                    this.unsaved.add(document);
                }
                replaceContents(node, after);
                this.syncTrees(element.tree);
                this.showWhole(element.tree, node);
            },
            revert: () => {
                replaceContents(node, before);
                this.syncTrees(element.tree);
                this.showWhole(element.tree, node);
                written = !this.newFiles.has(document);
                if(!written) {
                    unregisterUiPreset(name);
                    this.files.delete(document);
                    this.newFiles.delete(document);
                    this.unsaved.delete(document);
                }
            }
        });
    }

    /** Breaks the link to the base: the base's values are copied into the element (its own stay on top). */
    public detachPreset(element: EditorElement): void {
        const node: UiNodeData | undefined = this.getOwnData(element);
        if(!node?.preset)return;
        const preset: UiPresetData | undefined = getUiPreset(node.preset),
            before: UiNodeData = { ...node },
            after: UiNodeData = { ...node },
            layout = { ...(preset?.layout ?? {}), ...(node.layout ?? {}) },
            props = { ...(preset?.props ?? {}), ...(node.props ?? {}) };
        delete after.preset;
        if(Object.keys(layout).length)after.layout = JSON.parse(JSON.stringify(layout));
        if(Object.keys(props).length)after.props = JSON.parse(JSON.stringify(props));
        // The component's children become the element's own (ids that the tree has already get a number).
        const taken: Set<string> = collectIds(element.tree.data);
        if(preset?.children?.length)after.children = preset.children.map((child) => cloneWithNewIds(child, taken));

        this.runTree(element.tree, "structure", {
            label: `Detach from ${node.preset}`,
            apply: () => {
                replaceContents(node, after);
                this.syncTrees(element.tree);
                this.showWhole(element.tree, node);
            },
            revert: () => {
                replaceContents(node, before);
                this.syncTrees(element.tree);
                this.showWhole(element.tree, node);
            }
        });
    }

    /** Applies an element's layout and props again (its base changed). */
    private showWhole(tree: UiTree, node: UiNodeData): void {
        this.forEachView(tree, node, (item, view) => {
            item.applyLayout(view);
            item.applyProps(view);
        });
    }

    // Structure

    /**
     * Adds an element of a type: into the selected element when it is a container,
     * otherwise right after it; into the root of the first tree when nothing is selected.
     */
    public addElement(selected: EditorElement | null, type: string): AddedElement | null {
        const tree: UiTree | undefined = selected?.tree ?? getBuiltUiTrees()[0];
        if(!tree)return null;
        const component: UiComponent | undefined = tree.getComponentType(type) ?? getUiComponent(type);
        return this.addNode(tree, selected, {
            id: uniqueId(type, collectIds(tree.data)),
            type,
            ...JSON.parse(JSON.stringify(component?.defaults ?? {}))
        }, `Add ${type}`);
    }

    /** Adds an element made from a base: it has only the base's name, everything else comes from the base. */
    public addPresetElement(selected: EditorElement | null, name: string): AddedElement | null {
        const tree: UiTree | undefined = selected?.tree ?? getBuiltUiTrees()[0],
            preset: UiPresetData | undefined = getUiPreset(name);
        if(!tree)return null;
        if(!preset)throw new Error(`No component "${name}"`);
        // A component may not end up inside itself, directly or through another component.
        const editedComponent: string | null = presetNameOf(tree.name);
        if(editedComponent && (name === editedComponent || collectUsedPresets(preset).has(editedComponent))) {
            throw new Error(`"${name}" can't go into "${editedComponent}": it would contain itself`);
        }
        return this.addNode(tree, selected, {
            id: uniqueId(name, collectIds(tree.data)),
            type: preset.type,
            preset: name
        }, `Add ${name}`);
    }

    private addNode(tree: UiTree, selected: EditorElement | null, node: UiNodeData, label: string): AddedElement {

        const target: UiNodeData = (selected && tree.getData(selected.view)) || tree.data,
            place: DataPlace | null = findPlace(tree.data, target),
            intoTarget: boolean = canHoldChildren(target) || !place;
        const parent: UiNodeData = intoTarget ? target : place!.parent,
            index: number = intoTarget ? (target.children?.length ?? 0) : place!.index + 1;

        this.insert(tree, parent, index, node, label);
        return { tree, data: node };
    }

    /** Puts a copy of the element (with new ids) right after it. */
    public duplicateElement(element: EditorElement): AddedElement | null {
        const node: UiNodeData | undefined = this.getOwnData(element),
            place: DataPlace | null = node ? findPlace(element.tree.data, node) : null;
        if(!node || !place)return null;
        const copy: UiNodeData = cloneWithNewIds(node, collectIds(element.tree.data));
        this.insert(element.tree, place.parent, place.index + 1, copy, `Duplicate ${node.id ?? node.type}`);
        return { tree: element.tree, data: copy };
    }

    public removeElement(element: EditorElement): void {
        const node: UiNodeData | undefined = this.getOwnData(element),
            place: DataPlace | null = node ? findPlace(element.tree.data, node) : null;
        if(!node)return;
        if(!place)throw new Error("The root can't be removed");
        this.runTree(element.tree, "structure", {
            label: `Remove ${node.id ?? node.type}`,
            apply: () => {
                removeChild(place.parent, place.index);
                this.syncTrees(element.tree);
            },
            revert: () => {
                insertChild(place.parent, place.index, node);
                this.syncTrees(element.tree);
            }
        });
    }

    /**
     * Moves an element to another place of the same tree.
     * @param index - Position among the parent's children as they are now (it goes before that child).
     */
    public moveElement(element: EditorElement, parent: UiNodeData, index: number): void {
        const node: UiNodeData | undefined = this.getOwnData(element),
            from: DataPlace | null = node ? findPlace(element.tree.data, node) : null;
        if(!node || !from)return;
        if(contains(node, parent))throw new Error("An element can't go inside itself");

        // Taking the element out first shifts the later children of its parent.
        const to: number = from.parent === parent && from.index < index ? index - 1 : index;
        if(from.parent === parent && from.index === to)return;

        this.runTree(element.tree, "structure", {
            label: `Move ${node.id ?? node.type}`,
            apply: () => {
                removeChild(from.parent, from.index);
                insertChild(parent, to, node);
                this.syncTrees(element.tree);
            },
            revert: () => {
                removeChild(parent, to);
                insertChild(from.parent, from.index, node);
                this.syncTrees(element.tree);
            }
        });
    }

    /** Moves an element one place up (-1) or down (1) among its siblings. */
    public moveElementBy(element: EditorElement, step: -1 | 1): void {
        const node: UiNodeData | undefined = this.getOwnData(element),
            place: DataPlace | null = node ? findPlace(element.tree.data, node) : null;
        if(!place)return;
        const index: number = place.index + (step < 0 ? -1 : 2);
        if(index < 0 || index > (place.parent.children?.length ?? 0))return;
        this.moveElement(element, place.parent, index);
    }

    private insert(tree: UiTree, parent: UiNodeData, index: number, node: UiNodeData, label: string): void {
        this.runTree(tree, "structure", {
            label,
            apply: () => {
                insertChild(parent, index, node);
                this.syncTrees(tree);
            },
            revert: () => {
                removeChild(parent, index);
                this.syncTrees(tree);
            }
        });
    }

    // History

    public undo(): string | null {
        return this.step(() => this.history.undo());
    }

    public redo(): string | null {
        return this.step(() => this.history.redo());
    }

    private step(move: () => EditCommand | null): string | null {
        const command: EditCommand | null = move();
        if(command)this.notify("history");
        return command?.label ?? null;
    }

    // Saving

    /** Writes every changed description to its file. */
    public async saveAll(): Promise<Array<SaveResult>> {
        const results: Array<SaveResult> = [];
        for(const name of this.getUnsavedNames()) {
            results.push(await this.save(name));
        }
        return results;
    }

    private async save(name: string): Promise<SaveResult> {
        const data: UiNodeData | undefined = this.files.get(name)
            ?? getBuiltUiTrees().find((item) => item.name === name)?.data;
        if(!data)return { name, ok: false, message: `${name}: nothing to save` };
        const create: boolean = this.newFiles.has(name),
            isPreset: boolean = name.startsWith(`${PRESET_FOLDER}/`),
            fileName: string = isPreset ? name.slice(PRESET_FOLDER.length + 1) : name,
            text: string = formatLayoutJson(data);

        try {
            const response: Response = await fetch(SAVE_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json", "X-UI-Editor": "1" },
                body: JSON.stringify({
                    name: fileName,
                    folder: isPreset ? PRESET_FOLDER : undefined,
                    text,
                    create
                })
            });
            const answer: { ok: boolean, file?: string, error?: string } = await response.json();
            if(!answer.ok)return { name, ok: false, message: `${name}: ${answer.error}` };
            this.unsaved.delete(name);
            this.newFiles.delete(name);
            this.savedTexts.set(name, text);
            this.notify("save");
            return { name, ok: true, message: `${create ? "Created" : "Saved"} ${answer.file}` };
        } catch(error) {
            return { name, ok: false, message: `${name}: ${(error as Error).message}` };
        }
    }

    // Helpers

    /**
     * Runs a command through the history; applying or reverting it marks the document unsaved,
     * unless its data is back to what the file has.
     */
    private run(name: string, data: UiNodeData, change: DocumentsChange, command: EditCommand): void {
        if(!this.newFiles.has(name) && !this.savedTexts.has(name))this.savedTexts.set(name, formatLayoutJson(data));
        const touch = (action: () => void) => (): void => {
            action();
            this.files.set(name, data);
            this.updateUnsaved(name, data);
        };
        this.history.run({ ...command, apply: touch(command.apply), revert: touch(command.revert) });
        this.notify(change);
    }

    private updateUnsaved(name: string, data: UiNodeData): void {
        const savedText: string | undefined = this.savedTexts.get(name);
        if(this.newFiles.has(name) || savedText === undefined || formatLayoutJson(data) !== savedText)this.unsaved.add(name);
        else this.unsaved.delete(name);
    }

    private runTree(tree: UiTree, change: DocumentsChange, command: EditCommand): void {
        this.run(tree.name, tree.data, change, command);
    }

    /** Every element made from the base in the trees built now. */
    public getPresetUsers(name: string): Array<EditorElement> {
        const users: Array<EditorElement> = [];
        getBuiltUiTrees().filter((tree) => !tree.isDestroyed()).forEach((tree) => {
            tree.views.forEach((view) => {
                if(tree.getData(view)?.preset === name)users.push({ tree, view });
            });
        });
        return users;
    }

    /**
     * Trees that show a change of this tree's data: those built from the same data (one file can
     * be used twice); for a component shown alone every tree, as any may have elements made from it.
     */
    private treesOf(tree: UiTree): Array<UiTree> {
        const all: Array<UiTree> = getBuiltUiTrees().filter((item) => !item.isDestroyed());
        return presetNameOf(tree.name) ? all : all.filter((item) => item.data === tree.data);
    }

    private syncTrees(tree: UiTree): void {
        this.treesOf(tree).forEach((item) => item.sync());
    }

    /** Every element shown now that was built from the data (a component's child: one per element made from it). */
    private forEachView(tree: UiTree, node: UiNodeData, callback: (tree: UiTree, view: Container) => void): void {
        this.treesOf(tree).forEach((item) => item.findViews(node).forEach((view) => callback(item, view)));
    }

    /**
     * The data of an element the editor may change: the tree's own. A child of an element made from
     * a component belongs to the component: it is changed where the component is shown alone.
     */
    private getOwnData(element: EditorElement): UiNodeData | undefined {
        if(element.tree.getOwnInstance(element.view)) {
            throw new Error("It is part of a component: open the component to change it");
        }
        return element.tree.getData(element.view);
    }

    private nodeKey(node: object): number {
        let key: number | undefined = this.nodeKeys.get(node);
        if(key === undefined) {
            key = this.nextNodeKey++;
            this.nodeKeys.set(node, key);
        }
        return key;
    }

    private notify(change: DocumentsChange): void {
        this.listeners.forEach((listener) => listener(change));
    }
}

/**
 * Sets or removes one entry of node.layout / node.props; an empty object is dropped.
 * Always a new object: the old one stays as it was, for undo.
 */
function setEntry(node: UiNodeData, field: "layout" | "props", key: string, value: unknown): void {
    const entries: Record<string, unknown> = { ...(node[field] ?? {}) };
    if(value === undefined)delete entries[key];
    else entries[key] = value;
    restoreField(node, field, Object.keys(entries).length ? entries : undefined);
}

function restoreField(node: UiNodeData, field: "layout" | "props", value: object | undefined): void {
    if(!value)delete node[field];
    else if(field === "layout")node.layout = value as UiNodeData["layout"];
    else node.props = value as UiNodeData["props"];
}

/** The keys of a UI element in the order people write them; others go after these. */
const KEY_ORDER: ReadonlyArray<keyof UiNodeData> = ["id", "type", "preset", "layout", "props", "children"];

/**
 * Gives the node the fields of the source, in the usual key order. The object stays the same:
 * the tree finds the element's view by it.
 */
function replaceContents(node: UiNodeData, source: UiNodeData): void {
    const record: Record<string, unknown> = node as unknown as Record<string, unknown>,
        values: Record<string, unknown> = { ...source } as Record<string, unknown>;
    Object.keys(record).forEach((key) => delete record[key]);
    const keys: Array<string> = [
        ...KEY_ORDER.filter((key) => key in values),
        ...Object.keys(values).filter((key) => !KEY_ORDER.includes(key as keyof UiNodeData))
    ];
    keys.forEach((key) => {
        if(values[key] !== undefined)record[key] = values[key];
    });
}
