import type { Container } from "pixi.js";
import { getBuiltUiTrees, UiTree } from "../ui/buildUi";
import { getUiComponentTypes } from "../ui/uiComponents";
import type { UiNodeData } from "../ui/uiData";
import { EditorDocuments } from "./EditorDocuments";
import { EditorElement, EditorState } from "./EditorState";
import { isShown } from "./layoutBox";
import { canHoldChildren, contains, DataPlace, findPlace } from "./uiDataEdits";

const INDENT: number = 14;

type DropZone = "before" | "after" | "inside";

export interface TreePanelActions {
    /** Adds an element of a type (where depends on the selection) and selects it. */
    add(type: string): void;
    /** Shows a message in the toolbar. */
    report(message: string, isError: boolean): void;
}

/**
 * Left panel: every built UI tree with its elements. Hover and click pick elements,
 * "+ Add" puts a new one in, rows can be dragged to another place. The arrows fold
 * an element's children (or a whole tree) away; Alt + click folds or unfolds all levels.
 */
export class TreePanel {
    readonly element: HTMLDivElement = document.createElement("div");
    private readonly state: EditorState;
    private readonly documents: EditorDocuments;
    private readonly actions: TreePanelActions;
    private readonly list: HTMLDivElement = document.createElement("div");
    private rows: Map<Container, HTMLDivElement> = new Map();
    private dragged: EditorElement | null = null;
    /**
     * Unfolded elements and trees; everything starts folded. Kept by their data,
     * so they stay open when the list is built again.
     */
    private readonly expanded: WeakSet<UiNodeData | UiTree> = new WeakSet();
    /** The selection the list was last unfolded for; folding its parents afterwards is the user's choice. */
    private revealedFor: Container | null = null;

    constructor(state: EditorState, documents: EditorDocuments, actions: TreePanelActions) {
        this.state = state;
        this.documents = documents;
        this.actions = actions;
        this.element.className = "ui-editor-panel ui-editor-tree";
        this.element.append(this.createTitle(), this.list);

        this.list.addEventListener("pointerleave", () => this.state.setHovered(null));
        state.onChange(() => this.updateHighlight());
        documents.onChange((change) => {
            if(change !== "save")this.render();
        });
        this.render();
    }

    private createTitle(): HTMLElement {
        const title: HTMLDivElement = document.createElement("div"),
            add: HTMLSelectElement = document.createElement("select");
        title.className = "ui-editor-panel-title ui-editor-tree-title";

        add.className = "ui-editor-add";
        add.title = "Add an element: into the selected container, or after the selected element";
        add.add(new Option("+ Add", ""));
        getUiComponentTypes().forEach((type) => add.add(new Option(type, type)));
        add.addEventListener("change", () => {
            if(add.value)this.actions.add(add.value);
            add.value = "";
        });

        title.append("Elements", add);
        return title;
    }

    /** Builds the list again; called when trees or their elements change. */
    public render(): void {
        this.list.replaceChildren();
        this.rows = new Map();

        const trees: Array<UiTree> = getBuiltUiTrees();
        if(!trees.length) {
            const empty: HTMLDivElement = document.createElement("div");
            empty.className = "ui-editor-empty";
            empty.textContent = "No UI built from data yet. Elements appear here when buildUi() runs.";
            this.list.append(empty);
            return;
        }

        trees.forEach((tree) => {
            const header: HTMLDivElement = document.createElement("div"),
                folded: boolean = !this.expanded.has(tree);
            header.className = "ui-editor-tree-name";
            header.append(
                this.createToggle(folded, (all) => this.toggle(tree, all ? [tree, ...allNodes(tree.data)] : [tree])),
                `${tree.name}.json`
            );
            this.list.append(header);
            if(!folded)this.renderElement(tree, tree.data, 0);
        });
        this.updateHighlight();
    }

    private renderElement(tree: UiTree, data: UiNodeData, depth: number): void {
        const view: Container | undefined = tree.findView(data);
        if(!view)return;

        const row: HTMLDivElement = document.createElement("div"),
            hasChildren: boolean = !!data.children?.length,
            folded: boolean = hasChildren && !this.expanded.has(data);
        row.className = "ui-editor-row";
        row.style.paddingLeft = `${4 + depth * INDENT}px`;
        row.append(hasChildren
            ? this.createToggle(folded, (all) => this.toggle(data, all ? allNodes(data) : [data]))
            : this.createToggleSpace());

        if(data.id) {
            const id: HTMLSpanElement = document.createElement("span");
            id.className = "ui-editor-id";
            id.textContent = `#${data.id}`;
            row.append(id);
        }
        const type: HTMLSpanElement = document.createElement("span");
        type.className = "ui-editor-type";
        type.textContent = data.type;
        row.append(type);

        row.addEventListener("pointerenter", () => this.state.setHovered({ tree, view }));
        row.addEventListener("click", () => this.state.setSelected({ tree, view }));
        this.initDrag(row, tree, view, data);

        this.list.append(row);
        this.rows.set(view, row);

        if(!folded)data.children?.forEach((child) => this.renderElement(tree, child, depth + 1));
    }

    /** The arrow: ▸ folded, ▾ open. The click doesn't select the row. */
    private createToggle(folded: boolean, onToggle: (all: boolean) => void): HTMLSpanElement {
        const toggle: HTMLSpanElement = document.createElement("span");
        toggle.className = "ui-editor-toggle";
        toggle.textContent = folded ? "▸" : "▾";
        toggle.title = folded ? "Show the children (Alt: all levels)" : "Hide the children (Alt: all levels)";
        toggle.addEventListener("click", (event: MouseEvent) => {
            event.stopPropagation();
            onToggle(event.altKey);
        });
        return toggle;
    }

    /** Takes the arrow's place in rows without children, so the names stay in line. */
    private createToggleSpace(): HTMLSpanElement {
        const space: HTMLSpanElement = document.createElement("span");
        space.className = "ui-editor-toggle is-empty";
        return space;
    }

    /** Opens or folds the first target and makes the rest match it (the rest: deeper levels for Alt + click). */
    private toggle(target: UiNodeData | UiTree, targets: Array<UiNodeData | UiTree>): void {
        const open: boolean = !this.expanded.has(target);
        targets.forEach((item) => open ? this.expanded.add(item) : this.expanded.delete(item));
        this.render();
    }

    /** Unfolds one element or tree; true when it was folded. */
    private open(target: UiNodeData | UiTree): boolean {
        if(this.expanded.has(target))return false;
        this.expanded.add(target);
        return true;
    }

    /** Unfolds the tree and every parent of the element, so its row is in the list. */
    private reveal(element: EditorElement): boolean {
        const data: UiNodeData | undefined = element.tree.getData(element.view);
        if(!data)return false;
        let changed: boolean = this.open(element.tree),
            place: DataPlace | null = findPlace(element.tree.data, data);
        while(place) {
            changed = this.open(place.parent) || changed;
            place = findPlace(element.tree.data, place.parent);
        }
        return changed;
    }

    private initDrag(row: HTMLDivElement, tree: UiTree, view: Container, data: UiNodeData): void {
        // The root has no place to move to, but things can be dropped into it.
        row.draggable = findPlace(tree.data, data) !== null;

        row.addEventListener("dragstart", (event: DragEvent) => {
            this.dragged = { tree, view };
            event.dataTransfer?.setData("text/plain", data.id ?? data.type);
            if(event.dataTransfer)event.dataTransfer.effectAllowed = "move";
        });
        row.addEventListener("dragend", () => {
            this.dragged = null;
            this.clearDropMarks();
        });
        row.addEventListener("dragover", (event: DragEvent) => {
            const zone: DropZone | null = this.getDropZone(event, row, tree, data);
            this.clearDropMarks();
            if(!zone)return;
            event.preventDefault();
            row.classList.add(`drop-${zone}`);
        });
        row.addEventListener("dragleave", () => this.clearDropMarks());
        row.addEventListener("drop", (event: DragEvent) => {
            const zone: DropZone | null = this.getDropZone(event, row, tree, data),
                dragged: EditorElement | null = this.dragged;
            this.clearDropMarks();
            if(!zone || !dragged)return;
            event.preventDefault();

            const place: DataPlace | null = findPlace(tree.data, data);
            const [parent, index] = zone === "inside" || !place
                ? [data, data.children?.length ?? 0]
                : [place.parent, place.index + (zone === "after" ? 1 : 0)];
            try {
                this.documents.moveElement(dragged, parent, index);
                this.state.setSelected(dragged);
            } catch(error) {
                this.actions.report((error as Error).message, true);
            }
        });
    }

    /** Upper quarter: before the row; lower quarter: after it; middle of a container: inside. */
    private getDropZone(event: DragEvent, row: HTMLElement, tree: UiTree, target: UiNodeData): DropZone | null {
        const dragged: EditorElement | null = this.dragged,
            draggedData: UiNodeData | undefined = dragged?.tree.getData(dragged.view);
        // Only inside the same tree, and never into the element itself.
        if(!dragged || dragged.tree !== tree || !draggedData || contains(draggedData, target))return null;

        const rect: DOMRect = row.getBoundingClientRect(),
            ratio: number = (event.clientY - rect.top) / rect.height,
            holdsChildren: boolean = canHoldChildren(target),
            isRoot: boolean = findPlace(tree.data, target) === null;

        if(isRoot)return "inside";
        if(ratio < .25)return "before";
        if(ratio > .75)return "after";
        if(holdsChildren)return "inside";
        return ratio < .5 ? "before" : "after";
    }

    private clearDropMarks(): void {
        this.rows.forEach((row) => row.classList.remove("drop-before", "drop-after", "drop-inside"));
    }

    private updateHighlight(): void {
        const selectedElement: EditorElement | null = this.state.getSelected();
        // A new selection inside a folded element (picked on the stage): open the way to it once.
        if(selectedElement?.view !== this.revealedFor) {
            this.revealedFor = selectedElement?.view ?? null;
            if(selectedElement && !this.rows.has(selectedElement.view) && this.reveal(selectedElement)) {
                // render() comes back here with the row in the list.
                this.render();
                return;
            }
        }

        const hovered: Container | undefined = this.state.getHovered()?.view,
            selected: Container | undefined = selectedElement?.view;
        this.rows.forEach((row, view) => {
            row.classList.toggle("is-hovered", view === hovered);
            row.classList.toggle("is-selected", view === selected);
            row.classList.toggle("is-hidden", !isShown(view));
        });
        if(selected)this.rows.get(selected)?.scrollIntoView({ block: "nearest" });
    }
}

/** The node and everything inside it that has children. */
function allNodes(data: UiNodeData): Array<UiNodeData> {
    const result: Array<UiNodeData> = data.children?.length ? [data] : [];
    data.children?.forEach((child) => result.push(...allNodes(child)));
    return result;
}
