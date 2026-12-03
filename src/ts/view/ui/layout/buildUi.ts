import { Container } from "pixi.js";
import { bindToLayout, getUiComponent, isAdaptiveView, UiComponentFactory } from "./uiComponents";
import type { UiNodeData } from "./uiData";

/** PixiJS objects built from a UI description, with access to the elements by id. */
export class UiTree {
    readonly root: Container;
    private readonly elements: Map<string, Container>;

    constructor(root: Container, elements: Map<string, Container>) {
        this.root = root;
        this.elements = elements;
    }

    /** Element by its id from the UI data. Throws when there is none, so a typo shows up at once. */
    public get<T extends Container = Container>(id: string): T {
        const element: Container | undefined = this.elements.get(id);
        if(!element)throw new Error(`UI: no element with id "${id}"`);
        return element as T;
    }

    public has(id: string): boolean {
        return this.elements.has(id);
    }

    /** Size of the whole tree in pixels; percentages inside the data are counted from it. */
    public setSize(width: number, height: number): void {
        this.root.layout = { width, height };
    }

    public destroy(): void {
        this.elements.clear();
        this.root.destroy({ children: true });
    }
}

/**
 * Builds PixiJS objects from a UI description (usually a .json file).
 *
 * @param data - The tree of elements, see UiNodeData.
 * @param components - Factories for types used only by this tree (custom views of a screen);
 *   they take precedence over the registered components.
 */
export function buildUi(data: UiNodeData, components: Record<string, UiComponentFactory> = {}): UiTree {
    const elements: Map<string, Container> = new Map();
    const root: Container = buildElement(data, components, elements, "root");
    return new UiTree(root, elements);
}

function buildElement(
    data: UiNodeData,
    components: Record<string, UiComponentFactory>,
    elements: Map<string, Container>,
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
        if(elements.has(data.id))throw new Error(`UI: id "${data.id}" is used twice`);
        elements.set(data.id, view);
        view.label = data.id;
    }

    view.layout = data.layout ?? {};

    (data.children ?? []).forEach((child: UiNodeData, index: number) => {
        view.addChild(buildElement(child, components, elements, `${path} > ${child?.id ?? index}`));
    });

    return view;
}
