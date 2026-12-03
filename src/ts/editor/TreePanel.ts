import type { Container } from "pixi.js";
import { getBuiltUiTrees, UiTree } from "../view/ui/layout/buildUi";
import type { UiNodeData } from "../view/ui/layout/uiData";
import { EditorState } from "./EditorState";
import { isShown } from "./layoutBox";

const INDENT: number = 14;

/** Left panel: every built UI tree with its elements; hover and click pick elements. */
export class TreePanel {
    readonly element: HTMLDivElement = document.createElement("div");
    private readonly state: EditorState;
    private readonly list: HTMLDivElement = document.createElement("div");
    private rows: Map<Container, HTMLDivElement> = new Map();

    constructor(state: EditorState) {
        this.state = state;
        this.element.className = "ui-editor-panel ui-editor-tree";

        const title: HTMLDivElement = document.createElement("div");
        title.className = "ui-editor-panel-title";
        title.textContent = "Elements";
        this.element.append(title, this.list);

        this.list.addEventListener("pointerleave", () => this.state.setHovered(null));
        state.onChange(() => this.updateHighlight());
        this.render();
    }

    /** Builds the list again; called when trees are built or destroyed. */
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
            const header: HTMLDivElement = document.createElement("div");
            header.className = "ui-editor-tree-name";
            header.textContent = `${tree.name}.json`;
            this.list.append(header);
            this.renderElement(tree, tree.root, 0);
        });
        this.updateHighlight();
    }

    private renderElement(tree: UiTree, view: Container, depth: number): void {
        const data: UiNodeData | undefined = tree.getData(view);
        if(!data)return;

        const row: HTMLDivElement = document.createElement("div");
        row.className = "ui-editor-row";
        row.style.paddingLeft = `${8 + depth * INDENT}px`;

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

        this.list.append(row);
        this.rows.set(view, row);

        view.children.forEach((child) => this.renderElement(tree, child, depth + 1));
    }

    private updateHighlight(): void {
        const hovered: Container | undefined = this.state.getHovered()?.view,
            selected: Container | undefined = this.state.getSelected()?.view;
        this.rows.forEach((row, view) => {
            row.classList.toggle("is-hovered", view === hovered);
            row.classList.toggle("is-selected", view === selected);
            row.classList.toggle("is-hidden", !isShown(view));
        });
        if(selected)this.rows.get(selected)?.scrollIntoView({ block: "nearest" });
    }
}
