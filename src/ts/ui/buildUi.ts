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
import { getUiPreset, resolveUiNode, ResolvedUiNode, UiPresetData } from "./uiPresets";

export interface BuildUiOptions {
    /** Name of the tree, the same as its file in src/ts/view/layouts (infoPanel -> infoPanel.json). */
    name?: string;
    /** Components used only by this tree (custom views of a screen); they win over registered ones. */
    components?: Record<string, UiComponent | UiComponentFactory>;
}

/**
 * The elements built from one list of data: the tree's own, or the children of one element
 * made from a component (the component's children are shared data, each such element gets
 * its own views of them).
 */
class ElementScope {
    /**
     * Every view ever built here for a piece of data. A view whose data was taken out of the tree
     * (by the editor) is kept, not destroyed: putting the data back brings the same view back,
     * with whatever the code had set on it.
     */
    readonly views: Map<UiNodeData, Container> = new Map();
    /** The scopes of the elements made from components here, by their data. */
    readonly instances: Map<UiNodeData, ElementScope> = new Map();

    constructor(
        /** Put before the ids of this scope: "" in the tree, "panel." in the element "panel"; null: not findable by id. */
        readonly idPrefix: string | null,
        /** The element made from a component whose children these are; null for the tree's own elements. */
        readonly instance: Container | null
    ) {}
}

/**
 * PixiJS objects built from a UI description, with access to the elements by id.
 *
 * An element made from a component ("preset": "windowPanel") gets the component's children;
 * the code finds them by the element's id and theirs: tree.get("settingsPanel.closeButton").
 */
export class UiTree {
    readonly name: string;
    readonly data: UiNodeData;
    readonly root: Container;
    private readonly components: Record<string, UiComponent>;
    private readonly elementsById: Map<string, Container> = new Map();
    private readonly rootScope: ElementScope = new ElementScope("", null);
    private readonly dataByView: Map<Container, UiNodeData> = new Map();
    private readonly scopeByView: Map<Container, ElementScope> = new Map();
    private readonly componentByView: Map<Container, UiComponent> = new Map();
    /** The elements in the tree now (after the last sync), parents before their children. */
    private shownViews: Array<Container> = [];
    private shownViewSet: Set<Container> = new Set();
    /** The element children of each view, in the order of the data. */
    private readonly childrenByView: Map<Container, Array<Container>> = new Map();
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

    /** Every element in the tree now, parents before their children (the children of components included). */
    public get views(): Array<Container> {
        return [...this.shownViews];
    }

    /** True when the element is part of the tree now (not taken out by the editor). */
    public contains(view: Container): boolean {
        return this.shownViewSet.has(view);
    }

    /** The piece of UI data an element was built from (for a child of a component: the component's data). */
    public getData(view: Container): UiNodeData | undefined {
        return this.dataByView.get(view);
    }

    /** The element built from a piece of the tree's own data, if it is in the tree now. */
    public findView(data: UiNodeData): Container | undefined {
        const view: Container | undefined = this.rootScope.views.get(data);
        return view && this.contains(view) ? view : undefined;
    }

    /** Every element in the tree now built from a piece of data (a component's child: one per element made from it). */
    public findViews(data: UiNodeData): Array<Container> {
        return this.shownViews.filter((view) => this.dataByView.get(view) === data);
    }

    /** The element children of an element, in the order of the data. */
    public getChildViews(view: Container): Array<Container> {
        return [...(this.childrenByView.get(view) ?? [])];
    }

    /** For a child of a component: the element made from that component (the nearest one around it). */
    public getInstance(view: Container): Container | null {
        return this.scopeByView.get(view)?.instance ?? null;
    }

    /**
     * For a child of a component: the element of the tree's own data it comes from (the outermost
     * element made from a component around it). Null for the tree's own elements.
     */
    public getOwnInstance(view: Container): Container | null {
        let instance: Container | null = this.scopeByView.get(view)?.instance ?? null;
        while(instance) {
            const outer: Container | null = this.scopeByView.get(instance)?.instance ?? null;
            if(!outer)return instance;
            instance = outer;
        }
        return null;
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
        const shown: Array<Container> = [],
            root: Container = this.syncElement(this.data, this.rootScope, this.name, [], shown);
        this.shownViews = shown;
        this.shownViewSet = new Set(shown);
        this.dataByView.forEach((data, view) => {
            if(view !== root && !this.shownViewSet.has(view))view.removeFromParent();
        });
        return root;
    }

    /**
     * @param components - Components this element is inside (a component may not contain itself).
     * @param shown - Collects the elements reached, parents first.
     */
    private syncElement(
        data: UiNodeData,
        scope: ElementScope,
        path: string,
        components: Array<string>,
        shown: Array<Container>
    ): Container {
        const view: Container = scope.views.get(data) ?? this.buildElement(data, scope, path);
        shown.push(view);

        if(data.id && scope.idPrefix !== null) {
            const id: string = scope.idPrefix + data.id;
            if(this.elementsById.has(id))throw new Error(`UI: id "${id}" is used twice (${path})`);
            this.elementsById.set(id, view);
        }
        view.label = data.id ?? "";

        // An element made from a component has the component's children, built in a scope of its own.
        let childrenData: Array<UiNodeData> = data.children ?? [],
            childScope: ElementScope = scope,
            childComponents: Array<string> = components;
        const preset: UiPresetData | undefined = data.preset === undefined ? undefined : getUiPreset(data.preset);
        if(data.preset !== undefined && preset) {
            if(components.includes(data.preset))throw new Error(`UI: component "${data.preset}" contains itself (${path})`);
            childComponents = [...components, data.preset];
            childrenData = preset.children ?? [];
            childScope = scope.instances.get(data)
                ?? new ElementScope(data.id && scope.idPrefix !== null ? `${scope.idPrefix}${data.id}.` : null, view);
            scope.instances.set(data, childScope);
        }

        const children: Array<Container> = childrenData.map((child: UiNodeData, index: number) =>
            this.syncElement(child, childScope, `${path} > ${child?.id ?? index}`, childComponents, shown)
        );
        this.childrenByView.set(view, children);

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

    private buildElement(data: UiNodeData, scope: ElementScope, path: string): Container {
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

        scope.views.set(data, view);
        this.dataByView.set(view, data);
        this.scopeByView.set(view, scope);
        this.componentByView.set(view, component);
        return view;
    }

    /** Applies the element's layout (its component's, then its own) again, keys that were removed included. */
    public applyLayout(view: Container): void {
        const data: UiNodeData | undefined = this.dataByView.get(view);
        if(!data)return;
        const style: LayoutStyles = resolveUiNode(data).layout;
        if(view === this.root && this.size)Object.assign(style, this.size);
        // A new layout node: setting a style only adds keys, a removed key would stay in the engine.
        view.layout = null;
        view.layout = style;
    }

    /** Applies the element's props (its component's, then its own); false when its component can't update a view that exists. */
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
        this.dataByView.forEach((data, view) => {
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
