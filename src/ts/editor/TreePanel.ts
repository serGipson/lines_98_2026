import type { Container } from "pixi.js";
import { getBuiltUiTrees, UiTree } from "../ui/buildUi";
import { getUiComponentTypes } from "../ui/uiComponents";
import type { UiNodeData } from "../ui/uiData";
import { getUiPreset, getUiPresetNames } from "../ui/uiPresets";
import { EditorDocuments, presetNameOf } from "./EditorDocuments";
import { EditorElement, EditorState } from "./EditorState";
import { isShown } from "./layoutBox";
import { getLayoutNames } from "./layoutFiles";
import { checkNewLayoutName } from "./layoutNames";
import { canHoldChildren, contains, DataPlace, findPlace } from "./uiDataEdits";
import { createElement, createOption } from "./editorHost";
import { setButtonIcon, wrapSelectWithIcon } from "./icons";

const INDENT: number = 14;
/** Values of the "Add element" list that are components, not built-in types. */
const PRESET_OPTION: string = "preset:";

type DropZone = "before" | "after" | "inside";

export interface TreePanelActions {
    /** Adds an element of a type (where depends on the selection) and selects it. */
    add(type: string): void;
    /** Adds an element made from a component (preset) and selects it. */
    addPreset(name: string): void;
    /** Shows a message in the toolbar. */
    report(message: string, isError: boolean): void;
    /** Starts a new layout file and shows it over the game. The name is already checked. */
    createFile(name: string): void;
    /** Shows a layout file the game isn't showing over the game. */
    openFile(name: string): void;
    /** Starts a new component and shows it alone. The name is already checked. */
    createComponent(name: string): void;
    /** Shows a component alone, instead of the game. */
    openComponent(name: string): void;
    /** The file shown over the game, if any. */
    getPreviewTree(): UiTree | null;
    closePreview(): void;
}

/**
 * Left panel: every built UI tree with its elements. Hover and click pick elements,
 * "Add element" puts a new one in, rows can be dragged to another place. The arrows fold
 * an element's children (or a whole tree) away; Alt + click folds or unfolds all levels.
 * "New" makes a new layout file, "Open file" shows a file the game isn't showing.
 */
export class TreePanel {
    readonly element: HTMLDivElement = createElement("div");
    private readonly state: EditorState;
    private readonly documents: EditorDocuments;
    private readonly actions: TreePanelActions;
    private readonly list: HTMLDivElement = createElement("div");
    private readonly openSelect: HTMLSelectElement = createElement("select");
    private readonly openComponentSelect: HTMLSelectElement = createElement("select");
    /** What the name form makes now. */
    private newKind: "file" | "component" = "file";
    private readonly addSelect: HTMLSelectElement = createElement("select");
    private readonly newFileForm: HTMLFormElement = createElement("form");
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
        this.element.append(this.createHeader(), this.list);
        this.initNewFileForm();

        this.list.addEventListener("pointerleave", () => this.state.setHovered(null));
        state.onChange(() => this.updateHighlight());
        documents.onChange((change) => {
            if(change !== "save")this.render();
        });
        this.render();
    }

    /**
     * Stays at the top while the list scrolls: the title, files, components, then adding
     * an element (last, right above the list it adds to).
     */
    private createHeader(): HTMLElement {
        const header: HTMLDivElement = createElement("div"),
            title: HTMLDivElement = createElement("div");
        header.className = "ui-editor-tree-header";
        title.className = "ui-editor-panel-title ui-editor-tree-title";
        title.textContent = "Elements";
        header.append(title, this.createFileBar(), this.createComponentBar(), this.newFileForm, this.createAddBar());
        return header;
    }

    private createAddBar(): HTMLElement {
        const bar: HTMLDivElement = createElement("div"),
            add: HTMLSelectElement = this.addSelect;
        bar.className = "ui-editor-file-bar ui-editor-add-bar";

        add.className = "ui-editor-add";
        add.title = "Add an element: into the selected container, or after the selected element";
        add.addEventListener("change", () => {
            const value: string = add.value;
            add.value = "";
            if(value.startsWith(PRESET_OPTION))this.actions.addPreset(value.slice(PRESET_OPTION.length));
            else if(value)this.actions.add(value);
        });
        this.updateAddSelect();

        bar.append(wrapSelectWithIcon(add, "addElement"));
        return bar;
    }

    /** Built-in element types, then the components (a new component shows up here at once). */
    private updateAddSelect(): void {
        const add: HTMLSelectElement = this.addSelect,
            types: HTMLOptGroupElement = createElement("optgroup"),
            presets: Array<string> = getUiPresetNames();
        add.replaceChildren(createOption("Add element…", ""));
        types.label = "Built-in";
        getUiComponentTypes().forEach((type) => types.append(createOption(type, type)));
        add.append(types);
        if(!presets.length)return;
        const components: HTMLOptGroupElement = createElement("optgroup");
        components.label = "Components";
        presets.forEach((name) => components.append(createOption(`◆ ${name} (${getUiPreset(name)?.type})`, PRESET_OPTION + name)));
        add.append(components);
    }

    /** "New" (component) and "Open component": components are edited alone, instead of the game. */
    private createComponentBar(): HTMLElement {
        const bar: HTMLDivElement = createElement("div"),
            create: HTMLButtonElement = createElement("button");
        bar.className = "ui-editor-file-bar";

        create.type = "button";
        create.className = "ui-editor-file-button";
        setButtonIcon(create, "newComponent", "New");
        create.title = "Make a new component in src/ts/view/layouts/presets and show it alone";
        create.addEventListener("click", () => this.showNewFileForm("component"));

        this.openComponentSelect.className = "ui-editor-add";
        this.openComponentSelect.title = "Show a component alone, instead of the game, and change it";
        this.openComponentSelect.addEventListener("change", () => {
            if(this.openComponentSelect.value)this.actions.openComponent(this.openComponentSelect.value);
            this.openComponentSelect.value = "";
        });

        bar.append(create, wrapSelectWithIcon(this.openComponentSelect, "openComponent"));
        return bar;
    }

    private updateOpenComponentSelect(): void {
        const shown: string | null = presetNameOf(this.actions.getPreviewTree()?.name ?? ""),
            names: Array<string> = getUiPresetNames().filter((name) => name !== shown);
        this.openComponentSelect.replaceChildren(createOption(names.length ? "Open component…" : "No other components", ""));
        names.forEach((name) => this.openComponentSelect.add(createOption(`◆ ${name}`, name)));
        this.openComponentSelect.disabled = !names.length;
    }

    /** "New" (file) and "Open file": the files, not the elements. */
    private createFileBar(): HTMLElement {
        const bar: HTMLDivElement = createElement("div"),
            create: HTMLButtonElement = createElement("button");
        bar.className = "ui-editor-file-bar";

        create.type = "button";
        create.className = "ui-editor-file-button";
        setButtonIcon(create, "newFile", "New");
        create.title = "Make a new layout file in src/ts/view/layouts";
        create.addEventListener("click", () => this.showNewFileForm("file"));

        this.openSelect.className = "ui-editor-add";
        this.openSelect.title = "Show a layout file the game isn't showing now";
        this.openSelect.addEventListener("change", () => {
            if(this.openSelect.value)this.actions.openFile(this.openSelect.value);
            this.openSelect.value = "";
        });

        bar.append(create, wrapSelectWithIcon(this.openSelect, "openFile"));
        return bar;
    }

    /** Files that can be opened: all layout files but those the game shows now. */
    private updateOpenSelect(): void {
        const shown: Set<string> = new Set(getBuiltUiTrees().map((tree) => tree.name)),
            names: Array<string> = getLayoutNames().filter((name) => !shown.has(name));
        this.openSelect.replaceChildren(createOption(names.length ? "Open file…" : "All files are shown", ""));
        names.forEach((name) => this.openSelect.add(createOption(`${name}.json`, name)));
        this.openSelect.disabled = !names.length;
    }

    private initNewFileForm(): void {
        const input: HTMLInputElement = createElement("input"),
            create: HTMLButtonElement = createElement("button"),
            cancel: HTMLButtonElement = createElement("button"),
            message: HTMLDivElement = createElement("div"),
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
                isComponent: boolean = this.newKind === "component",
                problem: string | null = checkNewLayoutName(name, isComponent ? getUiPresetNames() : this.getTakenNames());
            message.textContent = problem ?? `Creates src/ts/view/layouts/${isComponent ? "presets/" : ""}${name}.json on Save`;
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
            if(this.newKind === "component")this.actions.createComponent(input.value.trim());
            else this.actions.createFile(input.value.trim());
            hide();
        });

        const row: HTMLDivElement = createElement("div");
        row.className = "ui-editor-new-file-row";
        row.append(input, create, cancel);
        form.append(row, message);
        this.showNewFileForm = (kind) => {
            this.newKind = kind;
            input.placeholder = kind === "component" ? "myComponent" : "myScreen";
            form.hidden = false;
            check();
            input.focus();
        };
    }

    private showNewFileForm: (kind: "file" | "component") => void = () => undefined;

    /** Every file name in use: the files in the folder and the new ones not saved yet. */
    private getTakenNames(): Array<string> {
        return [...getLayoutNames(), ...this.documents.getNewFileNames()];
    }

    /**
     * One tree per file: a layout built many times (rows of a list) is listed once, by its first
     * copy. Edits go to every copy anyway (EditorDocuments changes all trees with the same data).
     */
    private getListedTrees(): Array<UiTree> {
        const seen: Set<UiNodeData> = new Set();
        return getBuiltUiTrees().filter((tree) => {
            if(seen.has(tree.data))return false;
            seen.add(tree.data);
            return true;
        });
    }

    /** Every built tree made from the same file as this one, the listed one first. */
    private copiesOf(tree: UiTree): Array<UiTree> {
        return getBuiltUiTrees().filter((item) => item.data === tree.data);
    }

    /**
     * The element of the listed copy that stands for this one (picked on the stage in another
     * copy of the same file): the same data, and among views of that data the same position.
     */
    private toListed(element: EditorElement): EditorElement {
        const listed: UiTree | undefined = this.copiesOf(element.tree)[0],
            data: UiNodeData | undefined = element.tree.getData(element.view);
        if(!listed || listed === element.tree || !data)return element;
        const index: number = element.tree.findViews(data).indexOf(element.view),
            views: Array<Container> = listed.findViews(data),
            view: Container | undefined = views[index] ?? views[0];
        return view ? { tree: listed, view } : element;
    }

    /** Builds the list again; called when trees or their elements change. */
    public render(): void {
        this.list.replaceChildren();
        this.rows = new Map();
        this.updateOpenSelect();
        this.updateOpenComponentSelect();
        this.updateAddSelect();

        const trees: Array<UiTree> = this.getListedTrees();
        if(!trees.length) {
            const empty: HTMLDivElement = createElement("div");
            empty.className = "ui-editor-empty";
            empty.textContent = "No UI built from data yet. Elements appear here when buildUi() runs.";
            this.list.append(empty);
            return;
        }

        trees.forEach((tree) => {
            const header: HTMLDivElement = createElement("div"),
                folded: boolean = !this.expanded.has(tree);
            header.className = "ui-editor-tree-name";
            header.append(
                this.createToggle(folded, (all) => this.toggle(tree, all ? [tree, ...foldableData(tree, tree.root)] : [tree])),
                `${tree.name}.json`
            );
            const copies: number = this.copiesOf(tree).length;
            if(copies > 1) {
                const count: HTMLSpanElement = createElement("span");
                count.className = "ui-editor-tree-copies";
                count.textContent = `×${copies}`;
                count.title = `Built ${copies} times (e.g. rows of a list); a change goes to every copy`;
                header.append(count);
            }
            if(tree === this.actions.getPreviewTree())header.append(this.createCloseButton());
            this.list.append(header);
            if(!folded && tree.contains(tree.root))this.renderElement(tree, tree.root, 0, false);
        });
        this.updateHighlight();
    }

    /**
     * One row and, unless folded, the rows of its children. The children of an element made from
     * a component are listed too, dimmed: they are changed in the component, not here.
     */
    private renderElement(tree: UiTree, view: Container, depth: number, isComponentPart: boolean): void {
        const data: UiNodeData | undefined = tree.getData(view);
        if(!data)return;

        const children: Array<Container> = tree.getChildViews(view),
            hasChildren: boolean = children.length > 0,
            folded: boolean = hasChildren && !this.expanded.has(data),
            row: HTMLDivElement = createElement("div");
        row.className = "ui-editor-row";
        row.classList.toggle("is-component-part", isComponentPart);
        row.style.paddingLeft = `${4 + depth * INDENT}px`;
        row.append(hasChildren
            ? this.createToggle(folded, (all) => this.toggle(data, all ? foldableData(tree, view) : [data]))
            : this.createToggleSpace());

        if(data.id) {
            const id: HTMLSpanElement = createElement("span");
            id.className = "ui-editor-id";
            id.textContent = `#${data.id}`;
            row.append(id);
        }
        const type: HTMLSpanElement = createElement("span");
        type.className = "ui-editor-type";
        type.textContent = data.type;
        row.append(type);
        if(data.preset) {
            const preset: HTMLSpanElement = createElement("span");
            preset.className = "ui-editor-preset-name";
            preset.textContent = `◆ ${data.preset}`;
            preset.title = `Made from the component ${data.preset}`;
            row.append(preset);
        }
        if(isComponentPart)row.title = "Part of a component: open the component to change it";

        row.addEventListener("pointerenter", () => this.state.setHovered({ tree, view }));
        row.addEventListener("click", () => this.state.setSelected({ tree, view }));
        if(!isComponentPart)this.initDrag(row, tree, view, data);

        this.list.append(row);
        this.rows.set(view, row);

        if(!folded)children.forEach((child) => this.renderElement(tree, child, depth + 1, isComponentPart || !!data.preset));
    }

    /** The arrow: ▸ folded, ▾ open. The click doesn't select the row. */
    private createToggle(folded: boolean, onToggle: (all: boolean) => void): HTMLSpanElement {
        const toggle: HTMLSpanElement = createElement("span");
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
        const close: HTMLSpanElement = createElement("span");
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
        const space: HTMLSpanElement = createElement("span");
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

    /** Unfolds the tree and every parent of the element (inside components too), so its row is in the list. */
    private reveal(element: EditorElement): boolean {
        let changed: boolean = this.open(element.tree);
        findParents(element.tree, element.tree.root, element.view)?.forEach((parent) => {
            const data: UiNodeData | undefined = element.tree.getData(parent);
            if(data)changed = this.open(data) || changed;
        });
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
        // Only inside the same tree, never into the element itself, nor among a component's children.
        if(!dragged || dragged.tree !== tree || !draggedData || contains(draggedData, target))return null;
        if(!tree.findView(target))return null;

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
        const picked: EditorElement | null = this.state.getSelected(),
            selectedElement: EditorElement | null = picked && this.toListed(picked),
            hoveredElement: EditorElement | null = this.state.getHovered();
        // A new selection inside a folded element (picked on the stage): open the way to it once.
        if(selectedElement?.view !== this.revealedFor) {
            this.revealedFor = selectedElement?.view ?? null;
            if(selectedElement && !this.rows.has(selectedElement.view) && this.reveal(selectedElement)) {
                // render() comes back here with the row in the list.
                this.render();
                return;
            }
        }

        const hovered: Container | undefined = hoveredElement ? this.toListed(hoveredElement).view : undefined,
            selected: Container | undefined = selectedElement?.view;
        this.rows.forEach((row, view) => {
            row.classList.toggle("is-hovered", view === hovered);
            row.classList.toggle("is-selected", view === selected);
            row.classList.toggle("is-hidden", !isShown(view));
        });
        if(selected)this.rows.get(selected)?.scrollIntoView({ block: "nearest" });
    }
}

/** The data of the element and of everything inside it that has children (what Alt + click folds). */
function foldableData(tree: UiTree, view: Container): Array<UiNodeData> {
    const children: Array<Container> = tree.getChildViews(view),
        data: UiNodeData | undefined = tree.getData(view),
        result: Array<UiNodeData> = children.length && data ? [data] : [];
    children.forEach((child) => result.push(...foldableData(tree, child)));
    return result;
}

/** The elements from the root down to the target's parent; null when the target isn't under the root. */
function findParents(tree: UiTree, from: Container, target: Container): Array<Container> | null {
    for(const child of tree.getChildViews(from)) {
        if(child === target)return [from];
        const path: Array<Container> | null = findParents(tree, child, target);
        if(path)return [from, ...path];
    }
    return null;
}
