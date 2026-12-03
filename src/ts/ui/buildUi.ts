import { Container } from "pixi.js";
import type { LayoutStyles } from "@pixi/layout";
import { LayoutContainer } from "@pixi/layout/components";
import { Size } from "../interfaces";
import {
    getUiComponent,
    toUiComponent,
    UiComponent,
    UiComponentFactory
} from "./uiComponents";
import type { UiNodeData } from "./uiData";
import { resolveUiNode, ResolvedUiNode } from "./uiPresets";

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
    private readonly components: Record<string, UiComponent>;
    private readonly elementsById: Map<string, Container> = new Map();
    private readonly dataByView: Map<Container, UiNodeData> = new Map();
    /**
     * Every view ever built for a piece of data. A view whose data was taken out of the tree
     * (by the editor) is kept, not destroyed: putting the data back brings the same view back,
     * with whatever the code had set on it.
     */
    private readonly viewByData: Map<UiNodeData, Container> = new Map();
    private readonly componentByView: Map<Container, UiComponent> = new Map();
    private size: Size | null = null;
    private destroyed: boolean = false;

    constructor(name: string, data: UiNodeData, components: Record<string, UiComponent>) {
        this.name = name;
        this.data = data;
        this.components = components;
        this.root = this.sync();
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

    /** Every element in the tree now, parents before their children. */
    public get views(): Array<Container> {
        const result: Array<Container> = [];
        const walk = (data: UiNodeData): void => {
            const view: Container | undefined = this.viewByData.get(data);
            if(view)result.push(view);
            data.children?.forEach(walk);
        };
        walk(this.data);
        return result;
    }

    /** True when the element is part of the tree now (not taken out by the editor). */
    public contains(view: Container): boolean {
        return this.views.includes(view);
    }

    /** The piece of UI data an element was built from. */
    public getData(view: Container): UiNodeData | undefined {
        return this.dataByView.get(view);
    }

    /** The element built from a piece of data, if it is in the tree now. */
    public findView(data: UiNodeData): Container | undefined {
        const view: Container | undefined = this.viewByData.get(data);
        return view && this.contains(view) ? view : undefined;
    }

    public getComponent(view: Container): UiComponent | undefined {
        return this.componentByView.get(view);
    }

    /** A component given to this tree only (BuildUiOptions.components). */
    public getComponentType(type: string): UiComponent | undefined {
        return this.components[type];
    }

    /** Size of the whole tree in pixels; percentages inside the data are counted from it. */
    public setSize(width: number, height: number): void {
        this.size = { width, height };
        this.root.layout = { width, height };
    }

    // Live editing (the UI editor changes the data, then asks the tree to show it).

    /**
     * Makes the PixiJS objects match the data: builds elements that are new, puts children
     * in the order of the data, takes out the ones the data no longer has, refreshes ids.
     * Returns the root.
     */
    public sync(): Container {
        this.elementsById.clear();
        const root: Container = this.syncElement(this.data, this.name);
        this.viewByData.forEach((view, data) => {
            if(view !== root && !this.isInData(data))view.removeFromParent();
        });
        return root;
    }

    private syncElement(data: UiNodeData, path: string): Container {
        const view: Container = this.viewByData.get(data) ?? this.buildElement(data, path);

        if(data.id) {
            if(this.elementsById.has(data.id))throw new Error(`UI: id "${data.id}" is used twice (${path})`);
            this.elementsById.set(data.id, view);
        }
        view.label = data.id ?? "";

        const children: Array<Container> = (data.children ?? []).map((child: UiNodeData, index: number) =>
            this.syncElement(child, `${path} > ${child?.id ?? index}`)
        );
        // Children of the data go after the view's own children (a button's background and icon).
        const parent: Container = contentParentOf(view),
            ownCount: number = parent.children.filter((child) => !this.dataByView.has(child)).length;
        children.forEach((child: Container, index: number) => {
            const target: number = ownCount + index;
            if(child.parent === parent && parent.getChildIndex(child) === target)return;
            // Removed and added (not just reordered): layout takes the order from "added".
            child.removeFromParent();
            parent.addChildAt(child, Math.min(target, parent.children.length));
        });

        return view;
    }

    private buildElement(data: UiNodeData, path: string): Container {
        if(!data || typeof data.type !== "string") {
            throw new Error(`UI: element ${path} has no "type"`);
        }
        const component: UiComponent | undefined = this.components[data.type] ?? getUiComponent(data.type);
        if(!component)throw new Error(`UI: unknown component type "${data.type}" (${path})`);

        let resolved: ResolvedUiNode;
        try {
            resolved = resolveUiNode(data);
        } catch(error) {
            throw new Error(`${(error as Error).message} (${path})`);
        }
        const view: Container = component.create(resolved.props);
        view.layout = resolved.layout;

        this.dataByView.set(view, data);
        this.viewByData.set(data, view);
        this.componentByView.set(view, component);
        return view;
    }

    private isInData(target: UiNodeData): boolean {
        const search = (data: UiNodeData): boolean => data === target || !!data.children?.some(search);
        return search(this.data);
    }

    /** Applies the element's layout (its base's, then its own) again, keys that were removed included. */
    public applyLayout(view: Container): void {
        const data: UiNodeData | undefined = this.dataByView.get(view);
        if(!data)return;
        const style: LayoutStyles = resolveUiNode(data).layout;
        if(view === this.root && this.size)Object.assign(style, this.size);
        // A new layout node: setting a style only adds keys, a removed key would stay in the engine.
        view.layout = null;
        view.layout = style;
    }

    /** Applies the element's props (its base's, then its own); false when its component can't update a view that exists. */
    public applyProps(view: Container): boolean {
        const data: UiNodeData | undefined = this.dataByView.get(view),
            component: UiComponent | undefined = this.componentByView.get(view);
        if(!data || !component?.update)return false;
        component.update(view, resolveUiNode(data).props);
        return true;
    }

    public isDestroyed(): boolean {
        return this.destroyed;
    }

    public destroy(): void {
        if(this.destroyed)return;
        this.destroyed = true;
        builtTrees.delete(this);
        this.viewByData.forEach((view) => {
            if(!view.destroyed && view !== this.root && !view.parent)view.destroy({ children: true });
        });
        this.root.destroy({ children: true });
        notify();
    }
}

/** Where the children of a view live: a LayoutContainer (scroll) keeps them in its overflowContainer. */
export function contentParentOf(view: Container): Container {
    return view instanceof LayoutContainer ? view.overflowContainer : view;
}

/**
 * Builds PixiJS objects from a UI description (usually a .json file).
 *
 * @param data - The tree of elements, see UiNodeData.
 */
export function buildUi(data: UiNodeData, options: BuildUiOptions = {}): UiTree {
    const components: Record<string, UiComponent> = {};
    Object.entries(options.components ?? {}).forEach(([type, component]) => {
        components[type] = toUiComponent(component);
    });

    const tree: UiTree = new UiTree(options.name ?? "ui", data, components);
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
