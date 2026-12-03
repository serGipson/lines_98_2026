import type { Container } from "pixi.js";
import { getBuiltUiTrees, UiTree } from "../ui/buildUi";
import { getUiComponentTypes } from "../ui/uiComponents";
import type { UiNodeData } from "../ui/uiData";
import { getUiPreset, getUiPresetNames } from "../ui/uiPresets";
import { EditorDocuments } from "./EditorDocuments";
import { EditorElement, EditorState } from "./EditorState";
import { isShown } from "./layoutBox";
import { getLayoutNames } from "./layoutFiles";
import { checkNewLayoutName } from "./layoutNames";
import { canHoldChildren, contains, DataPlace, findPlace } from "./uiDataEdits";

const INDENT: number = 14;
/** Values of the "+ Add" list that are base elements, not component types. */
const PRESET_OPTION: string = "preset:";

type DropZone = "before" | "after" | "inside";

export interface TreePanelActions {
    /** Adds an element of a type (where depends on the selection) and selects it. */
    add(type: string): void;
    /** Adds an element made from a base element (preset) and selects it. */
    addPreset(name: string): void;
    /** Shows a message in the toolbar. */
    report(message: string, isError: boolean): void;
    /** Starts a new layout file and shows it over the game. The name is already checked. */
    createFile(name: string): void;
    /** Shows a layout file the game isn't showing over the game. */
    openFile(name: string): void;
    /** The file shown over the game, if any. */
    getPreviewTree(): UiTree | null;
    closePreview(): void;
}

/**
 * Left panel: every built UI tree with its elements. Hover and click pick elements,
 * "+ Add" puts a new one in, rows can be dragged to another place. The arrows fold
 * an element's children (or a whole tree) away; Alt + click folds or unfolds all levels.
 * "+ File" makes a new layout file, "Open" shows a file the game isn't showing.
 */
export class TreePanel {
    readonly element: HTMLDivElement = document.createElement("div");
    private readonly state: EditorState;
    private readonly documents: EditorDocuments;
    private readonly actions: TreePanelActions;
    private readonly list: HTMLDivElement = document.createElement("div");
    private readonly openSelect: HTMLSelectElement = document.createElement("select");
    private readonly addSelect: HTMLSelectElement = document.createElement("select");
    private readonly newFileForm: HTMLFormElement = document.createElement("form");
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
        this.element.append(this.createTitle(), this.createFileBar(), this.newFileForm, this.list);
        this.initNewFileForm();

        this.list.addEventListener("pointerleave", () => this.state.setHovered(null));
        state.onChange(() => this.updateHighlight());
        documents.onChange((change) => {
            if(change !== "save")this.render();
        });
        this.render();
    }

    private createTitle(): HTMLElement {
        const title: HTMLDivElement = document.createElement("div"),
            add: HTMLSelectElement = this.addSelect;
        title.className = "ui-editor-panel-title ui-editor-tree-title";

        add.className = "ui-editor-add";
        add.title = "Add an element: into the selected container, or after the selected element";
        add.addEventListener("change", () => {
            const value: string = add.value;
            add.value = "";
            if(value.startsWith(PRESET_OPTION))this.actions.addPreset(value.slice(PRESET_OPTION.length));
            else if(value)this.actions.add(value);
        });
        this.updateAddSelect();

        title.append("Elements", add);
        return title;
    }

    /** Component types, then the base elements (a new base shows up here at once). */
    private updateAddSelect(): void {
        const add: HTMLSelectElement = this.addSelect,
            types: HTMLOptGroupElement = document.createElement("optgroup"),
            presets: Array<string> = getUiPresetNames();
        add.replaceChildren(new Option("+ Add", ""));
        types.label = "Components";
        getUiComponentTypes().forEach((type) => types.append(new Option(type, type)));
        add.append(types);
        if(!presets.length)return;
        const bases: HTMLOptGroupElement = document.createElement("optgroup");
        bases.label = "Bases";
        presets.forEach((name) => bases.append(new Option(`◆ ${name} (${getUiPreset(name)?.type})`, PRESET_OPTION + name)));
        add.append(bases);
    }

    /** "+ File" and "Open": the files, not the elements. */
    private createFileBar(): HTMLElement {
        const bar: HTMLDivElement = document.createElement("div"),
            create: HTMLButtonElement = document.createElement("button");
        bar.className = "ui-editor-file-bar";

        create.type = "button";
        create.className = "ui-editor-file-button";
        create.textContent = "+ File";
        create.title = "Make a new layout file in src/ts/view/layouts";
        create.addEventListener("click", () => this.showNewFileForm());

        this.openSelect.className = "ui-editor-add";
        this.openSelect.title = "Show a layout file the game isn't showing now";
        this.openSelect.addEventListener("change", () => {
            if(this.openSelect.value)this.actions.openFile(this.openSelect.value);
            this.openSelect.value = "";
        });

        bar.append(create, this.openSelect);
        return bar;
    }

    /** Files that can be opened: all layout files but those the game shows now. */
    private updateOpenSelect(): void {
        const shown: Set<string> = new Set(getBuiltUiTrees().map((tree) => tree.name)),
            names: Array<string> = getLayoutNames().filter((name) => !shown.has(name));
        this.openSelect.replaceChildren(new Option(names.length ? "Open file…" : "All files are shown", ""));
        names.forEach((name) => this.openSelect.add(new Option(`${name}.json`, name)));
        this.openSelect.disabled = !names.length;
    }

    private initNewFileForm(): void {
        const input: HTMLInputElement = document.createElement("input"),
            create: HTMLButtonElement = document.createElement("button"),
            cancel: HTMLButtonElement = document.createElement("button"),
            message: HTMLDivElement = document.createElement("div"),
            form: HTMLFormElement = this.newFileForm;

        form.className = "ui-editor-new-file";
        form.hidden = true;
        input.type = "text";
        input.placeholder = "myScreen";
        input.spellcheck = false;
        input.autocomplete = "off";
        create.type = "submit";
        create.textContent = "Create";
        cancel.type = "button";
        cancel.textContent = "Cancel";
        message.className = "ui-editor-new-file-message";

        const check = (): string | null => {
            const name: string = input.value.trim(),
                problem: string | null = checkNewLayoutName(name, this.getTakenNames());
            message.textContent = problem ?? `Creates src/ts/view/layouts/${name}.json on Save`;
            message.classList.toggle("is-error", !!problem && !!name);
            create.disabled = !!problem;
            return problem;
        };
        const hide = (): void => {
            form.hidden = true;
            input.value = "";
        };

        input.addEventListener("input", check);
        input.addEventListener("keydown", (event: KeyboardEvent) => {
            if(event.key === "Escape")hide();
        });
        cancel.addEventListener("click", hide);
        form.addEventListener("submit", (event: SubmitEvent) => {
            event.preventDefault();
            if(check())return;
            this.actions.createFile(input.value.trim());
            hide();
        });

        const row: HTMLDivElement = document.createElement("div");
        row.className = "ui-editor-new-file-row";
        row.append(input, create, cancel);
        form.append(row, message);
        this.showNewFileForm = () => {
            form.hidden = false;
            check();
            input.focus();
        };
    }

    private showNewFileForm: () => void = () => undefined;

    /** Every file name in use: the files in the folder and the new ones not saved yet. */
    private getTakenNames(): Array<string> {
        return [...getLayoutNames(), ...this.documents.getNewFileNames()];
    }

    /** Builds the list again; called when trees or their elements change. */
    public render(): void {
        this.list.replaceChildren();
        this.rows = new Map();
        this.updateOpenSelect();
        this.updateAddSelect();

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
            if(tree === this.actions.getPreviewTree())header.append(this.createCloseButton());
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
        if(data.preset) {
            const preset: HTMLSpanElement = document.createElement("span");
            preset.className = "ui-editor-preset-name";
            preset.textContent = `◆ ${data.preset}`;
            preset.title = `Made from the base ${data.preset}`;
            row.append(preset);
        }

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

    /** Takes the opened file off the screen (its unsaved changes stay until Save). */
    private createCloseButton(): HTMLSpanElement {
        const close: HTMLSpanElement = document.createElement("span");
        close.className = "ui-editor-close-preview";
        close.textContent = "✕";
        close.title = "Close this file (unsaved changes are kept until Save)";
        close.addEventListener("click", (event: MouseEvent) => {
            event.stopPropagation();
            this.actions.closePreview();
        });
        return close;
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
