import { Container } from "pixi.js";
import { bindToLayout, getUiComponent, isAdaptiveView, UiComponentFactory } from "./uiComponents";
import type { UiNodeData } from "./uiData";

export interface BuildUiOptions {
    /** Name of the tree, the same as its file in src/ts/view/layouts (infoPanel -> infoPanel.json). */
    name?: string;
    /** Factories for types used only by this tree (custom views of a screen); they win over registered ones. */
    components?: Record<string, UiComponentFactory>;
}

/** PixiJS objects built from a UI description, with access to the elements by id. */
export class UiTree {
    readonly name: string;
    readonly data: UiNodeData;
    readonly root: Container;
    /** Every element, parents before their children (the order of the data). */
    readonly views: ReadonlyArray<Container>;
    private readonly elementsById: Map<string, Container>;
    private readonly dataByView: Map<Container, UiNodeData>;
    private destroyed: boolean = false;

    constructor(name: string, data: UiNodeData, root: Container, dataByView: Map<Container, UiNodeData>) {
        this.name = name;
        this.data = data;
        this.root = root;
        this.dataByView = dataByView;
        this.views = [...dataByView.keys()];
        this.elementsById = new Map();
        dataByView.forEach((elementData, view) => {
            if(elementData.id)this.elementsById.set(elementData.id, view);
        });
    }

    /** Element by its id from the UI data. Throws when there is none, so a typo shows up at once. */
    public get<T extends Container = Container>(id: string): T {
        const element: Container | undefined = this.elementsById.get(id);
        if(!element)throw new Error(`UI "${this.name}": no element with id "${id}"`);
        return element as T;
    }

    public has(id: string): boolean {
        return this.elementsById.has(id);
    }

    /** The piece of UI data an element was built from. */
    public getData(view: Container): UiNodeData | undefined {
        return this.dataByView.get(view);
    }

    /** Size of the whole tree in pixels; percentages inside the data are counted from it. */
    public setSize(width: number, height: number): void {
        this.root.layout = { width, height };
    }

    public isDestroyed(): boolean {
        return this.destroyed;
    }

    public destroy(): void {
        if(this.destroyed)return;
        this.destroyed = true;
        builtTrees.delete(this);
        this.root.destroy({ children: true });
        notify();
    }
}

/**
 * Builds PixiJS objects from a UI description (usually a .json file).
 *
 * @param data - The tree of elements, see UiNodeData.
 */
export function buildUi(data: UiNodeData, options: BuildUiOptions = {}): UiTree {
    const dataByView: Map<Container, UiNodeData> = new Map(),
        ids: Set<string> = new Set(),
        name: string = options.name ?? "ui",
        root: Container = buildElement(data, options.components ?? {}, dataByView, ids, name);
    const tree: UiTree = new UiTree(name, data, root, dataByView);

    builtTrees.add(tree);
    notify();
    return tree;
}

function buildElement(
    data: UiNodeData,
    components: Record<string, UiComponentFactory>,
    dataByView: Map<Container, UiNodeData>,
    ids: Set<string>,
    path: string
): Container {
    if(!data || typeof data.type !== "string") {
        throw new Error(`UI: element ${path} has no "type"`);
    }

    const factory: UiComponentFactory | undefined = components[data.type] ?? getUiComponent(data.type);
    if(!factory)throw new Error(`UI: unknown component type "${data.type}" (${path})`);

    const view: Container = factory(data.props ?? {});
    if(isAdaptiveView(view))bindToLayout(view);

    if(data.id) {
        if(ids.has(data.id))throw new Error(`UI: id "${data.id}" is used twice (${path})`);
        ids.add(data.id);
        view.label = data.id;
    }
    dataByView.set(view, data);

    view.layout = data.layout ?? {};

    (data.children ?? []).forEach((child: UiNodeData, index: number) => {
        view.addChild(buildElement(child, components, dataByView, ids, `${path} > ${child?.id ?? index}`));
    });

    return view;
}

// The UI editor (dev only) lists and inspects the trees that exist right now.
const builtTrees: Set<UiTree> = new Set();
const listeners: Set<() => void> = new Set();

function notify(): void {
    listeners.forEach((listener) => listener());
}

export function getBuiltUiTrees(): Array<UiTree> {
    return [...builtTrees];
}

/** Calls the listener whenever a tree is built or destroyed; returns the unsubscribe function. */
export function onUiTreesChange(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}
