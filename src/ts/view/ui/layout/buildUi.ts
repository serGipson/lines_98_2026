import { Container } from "pixi.js";
import type { LayoutStyles } from "@pixi/layout";
import { Size } from "../../../interfaces";
import {
    bindToLayout,
    getUiComponent,
    isAdaptiveView,
    toUiComponent,
    UiComponent,
    UiComponentFactory
} from "./uiComponents";
import type { UiNodeData } from "./uiData";

export interface BuildUiOptions {
    /** Name of the tree, the same as its file in src/ts/view/layouts (infoPanel -> infoPanel.json). */
    name?: string;
    /** Components used only by this tree (custom views of a screen); they win over registered ones. */
    components?: Record<string, UiComponent | UiComponentFactory>;
}

/** PixiJS objects built from a UI description, with access to the elements by id. */
export class UiTree {
    readonly name: string;
    readonly data: UiNodeData;
    readonly root: Container;
    /** Every element, parents before their children (the order of the data). */
    readonly views: ReadonlyArray<Container>;
    private readonly elementsById: Map<string, Container> = new Map();
    private readonly dataByView: Map<Container, UiNodeData>;
    private readonly componentByView: Map<Container, UiComponent>;
    private size: Size | null = null;
    private destroyed: boolean = false;

    constructor(
        name: string,
        data: UiNodeData,
        root: Container,
        dataByView: Map<Container, UiNodeData>,
        componentByView: Map<Container, UiComponent>
    ) {
        this.name = name;
        this.data = data;
        this.root = root;
        this.dataByView = dataByView;
        this.componentByView = componentByView;
        this.views = [...dataByView.keys()];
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

    public getComponent(view: Container): UiComponent | undefined {
        return this.componentByView.get(view);
    }

    /** Size of the whole tree in pixels; percentages inside the data are counted from it. */
    public setSize(width: number, height: number): void {
        this.size = { width, height };
        this.root.layout = { width, height };
    }

    // Live editing (the UI editor changes the data, then asks the tree to show it).

    /** Applies the element's data.layout again, keys that were removed included. */
    public applyLayout(view: Container): void {
        const data: UiNodeData | undefined = this.dataByView.get(view);
        if(!data)return;
        const style: LayoutStyles = { ...(data.layout ?? {}) };
        if(view === this.root && this.size)Object.assign(style, this.size);
        // A new layout node: setting a style only adds keys, a removed key would stay in the engine.
        view.layout = null;
        view.layout = style;
    }

    /** Applies the element's data.props; false when its component can't update a view that exists. */
    public applyProps(view: Container): boolean {
        const data: UiNodeData | undefined = this.dataByView.get(view),
            component: UiComponent | undefined = this.componentByView.get(view);
        if(!data || !component?.update)return false;
        component.update(view, data.props ?? {});
        return true;
    }

    /** Changes the id of an element (in its data too). Throws when another element has that id. */
    public renameElement(view: Container, id: string): void {
        const data: UiNodeData | undefined = this.dataByView.get(view);
        if(!data)return;
        const other: Container | undefined = id ? this.elementsById.get(id) : undefined;
        if(other && other !== view)throw new Error(`id "${id}" is already used in ${this.name}`);

        // Found by the view: when several trees share the data, an earlier one has changed data.id already.
        this.elementsById.forEach((element, oldId) => {
            if(element === view)this.elementsById.delete(oldId);
        });
        if(id) {
            data.id = id;
            this.elementsById.set(id, view);
        } else {
            delete data.id;
        }
        view.label = id;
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
    const name: string = options.name ?? "ui",
        components: Record<string, UiComponent> = {},
        dataByView: Map<Container, UiNodeData> = new Map(),
        componentByView: Map<Container, UiComponent> = new Map(),
        ids: Set<string> = new Set();

    Object.entries(options.components ?? {}).forEach(([type, component]) => {
        components[type] = toUiComponent(component);
    });

    const build = (elementData: UiNodeData, path: string): Container => {
        if(!elementData || typeof elementData.type !== "string") {
            throw new Error(`UI: element ${path} has no "type"`);
        }

        const component: UiComponent | undefined = components[elementData.type] ?? getUiComponent(elementData.type);
        if(!component)throw new Error(`UI: unknown component type "${elementData.type}" (${path})`);

        const view: Container = component.create(elementData.props ?? {});
        if(isAdaptiveView(view))bindToLayout(view);

        if(elementData.id) {
            if(ids.has(elementData.id))throw new Error(`UI: id "${elementData.id}" is used twice (${path})`);
            ids.add(elementData.id);
            view.label = elementData.id;
        }
        dataByView.set(view, elementData);
        componentByView.set(view, component);

        view.layout = elementData.layout ?? {};

        (elementData.children ?? []).forEach((child: UiNodeData, index: number) => {
            view.addChild(build(child, `${path} > ${child?.id ?? index}`));
        });

        return view;
    };

    const root: Container = build(data, name),
        tree: UiTree = new UiTree(name, data, root, dataByView, componentByView);

    builtTrees.add(tree);
    notify();
    return tree;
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
