import type { LayoutStyles } from "@pixi/layout";
import type { Container } from "pixi.js";
import { UiComponent, UiPropDefinition } from "../ui/uiComponents";
import type { UiNodeData, UiProps } from "../ui/uiData";
import { getUiPreset, getUiPresetNames, UiPresetData } from "../ui/uiPresets";
import { EditorDocuments, presetDocumentName, presetNameOf } from "./EditorDocuments";
import { EditorElement, EditorState } from "./EditorState";
import {
    createColorField,
    createJsonField,
    createSelectField,
    createTextField,
    formatValue,
    parseLayoutValue
} from "./fields";
import { Box, getLayoutBox } from "./layoutBox";
import { KNOWN_LAYOUT_KEYS, LAYOUT_GROUPS, LayoutFieldDefinition } from "./layoutFields";
import { checkNewLayoutName } from "./layoutNames";
import { createTextureField } from "./TexturePicker";
import { collectIds, findPlace } from "./uiDataEdits";
import { createElement, hostDocument } from "./editorHost";
import { createIcon, IconName } from "./icons";

/** Which sections of the inspector are open (all start folded); kept after a reload. */
const OPEN_SECTIONS_KEY: string = "lines98-ui-editor-sections";

/** How many values a section's fields have: set by the element, or only by its component. */
interface SectionCount {
    own: number;
    inherited: number;
}

export interface InspectorActions {
    duplicate(): void;
    remove(): void;
    report(message: string, isError: boolean): void;
    /** Shows a component alone, instead of the game. */
    openComponent(name: string): void;
    /** Back to the game, with an element of it selected. */
    showInGame(element: EditorElement): void;
}

const ID_PATTERN: RegExp = /^[A-Za-z][A-Za-z0-9_-]*$/;

/**
 * What the fields edit: an element. An element made from a component (preset) shows the
 * component's values in its empty fields; what it sets itself goes on top of them.
 */
interface EditTarget {
    own: { layout?: LayoutStyles, props?: UiProps };
    base: UiPresetData | undefined;
    component: UiComponent | undefined;
    setLayout(key: string, value: unknown): void;
    /** False when the change shows only after a reload. */
    setProp(key: string, value: unknown): boolean;
}

/**
 * Right panel: the selected element's id, layout and props, changed live; plus its computed box.
 * For an element made from a component it links to the component ("Open" shows it alone).
 */
export class InspectorPanel {
    readonly element: HTMLDivElement = createElement("div");
    private readonly state: EditorState;
    private readonly documents: EditorDocuments;
    private readonly actions: InspectorActions;
    private readonly content: HTMLDivElement = createElement("div");
    private boxValues: { x: HTMLElement, y: HTMLElement, width: HTMLElement, height: HTMLElement } | null = null;
    private notice: HTMLDivElement | null = null;
    private shown: EditorElement | null = null;
    private readonly openSections: Set<string> = readOpenSections();
    /** The sections shown now, by key. */
    private sections: Map<string, HTMLElement> = new Map();
    /** Refresh the counts in the sections' titles (plain edits don't build the panel again). */
    private countUpdaters: Array<() => void> = [];

    constructor(state: EditorState, documents: EditorDocuments, actions: InspectorActions) {
        this.state = state;
        this.documents = documents;
        this.actions = actions;
        this.element.className = "ui-editor-panel ui-editor-inspector";

        const title: HTMLDivElement = createElement("div");
        title.className = "ui-editor-panel-title";
        title.textContent = "Inspector";
        this.element.append(title, this.content);

        state.onChange(() => {
            if(this.shown?.view !== this.state.getSelected()?.view)this.render();
        });
        // After undo / redo or a move the fields may show old values. Plain edits keep the
        // fields as they are, so the one being typed in keeps its focus.
        documents.onChange((change) => {
            if(change === "history" || change === "structure")this.render();
            else this.countUpdaters.forEach((update) => update());
        });
        this.render();
    }

    /** Commits the field being typed in (leaving a field commits it). */
    public commitActiveField(): void {
        // The panels are in the shell page: its focus, not the game frame's.
        const active: Element | null = hostDocument.activeElement;
        if(active && this.content.contains(active))(active as HTMLElement).blur();
    }

    private render(): void {
        this.commitActiveField();
        this.shown = this.state.getSelected();
        this.content.replaceChildren();
        this.boxValues = null;
        this.sections = new Map();
        this.countUpdaters = [];

        const selected: EditorElement | null = this.shown,
            data: UiNodeData | undefined = selected?.tree.getData(selected.view);
        if(!selected || !data) {
            this.content.append(textElement("div", "ui-editor-empty", "Click an element on the canvas or in the list."));
            return;
        }
        // A child of an element made from a component: it is changed in the component.
        const instance: Container | null = selected.tree.getInstance(selected.view);
        if(instance) {
            this.renderComponentPart(selected, data, instance);
            return;
        }

        const base: UiPresetData | undefined = data.preset ? getUiPreset(data.preset) : undefined,
            target: EditTarget = {
                own: data,
                base,
                component: selected.tree.getComponent(selected.view),
                setLayout: (key, value) => this.documents.setLayoutValue(selected, key, value),
                setProp: (key, value) => this.documents.setPropValue(selected, key, value)
            };

        this.content.append(this.renderHeading(selected, data));
        this.appendNotice();
        this.content.append(this.section("component", "Component", this.renderComponentLink(selected, data)));
        this.content.append(this.section("box", "Box", this.renderBox()));
        this.appendFields(target, data.type);
        this.content.append(this.section("source", "Source", renderValues({
            file: `src/ts/view/layouts/${selected.tree.name}.json`
        })));
    }

    /** A child of an element made from a component: what it is and the way to the component. */
    private renderComponentPart(selected: EditorElement, data: UiNodeData, instance: Container): void {
        const name: string = selected.tree.getData(instance)?.preset ?? "",
            heading: HTMLDivElement = createElement("div");
        heading.className = "ui-editor-heading";
        heading.append(
            textElement("span", "ui-editor-id", data.id ? `#${data.id}` : "no id"),
            textElement("span", "ui-editor-type", data.type)
        );
        this.content.append(heading);
        this.appendNotice();
        this.showNotice(`Part of the component ◆ ${name} (in #${instance.label || "element"}): `
            + "its children change in the component, for every element made from it.");

        const row: HTMLDivElement = createElement("div");
        row.className = "ui-editor-base-row";
        row.append(
            textElement("span", "ui-editor-preset-name", `◆ ${name}`),
            textButton("Open component", "Show the component alone and change it", () => this.actions.openComponent(name))
        );
        this.content.append(this.section("component", "Component", row));
        this.content.append(this.section("box", "Box", this.renderBox()));
        this.content.append(this.section("source", "Source", renderValues({
            file: `src/ts/view/layouts/${presetDocumentName(name)}.json`,
            id: data.id ? `${this.findCodeId(selected)}` : "—"
        })));
    }

    /** The id the code finds an element by (a child of a component: "panel.closeButton"). */
    private findCodeId(element: EditorElement): string {
        const ids: Array<string> = [];
        let view: Container | null = element.view;
        while(view) {
            ids.unshift(view.label || "?");
            view = element.tree.getInstance(view);
        }
        return ids.join(".");
    }

    private appendNotice(): void {
        this.notice = textElement("div", "ui-editor-notice", "") as HTMLDivElement;
        this.notice.style.display = "none";
        this.content.append(this.notice);
    }

    private appendFields(target: EditTarget, type: string): void {
        LAYOUT_GROUPS.forEach((group) => {
            const keys: Set<string> = new Set(group.fields.map((field) => field.key));
            this.content.append(this.section(sectionKeyOf(group.title), group.title, this.renderLayoutFields(target, group.fields),
                () => countValues(target.own.layout, target.base?.layout, (key) => keys.has(key))));
        });
        this.content.append(this.section("otherLayout", "Other layout", this.renderOtherLayout(target),
            () => countValues(target.own.layout, target.base?.layout, (key) => !KNOWN_LAYOUT_KEYS.has(key))));
        this.content.append(this.section("props", `Props · ${type}`, this.renderProps(target),
            () => countValues(target.own.props, target.base?.props, () => true)));
    }

    /**
     * A block of the inspector with a title that folds and unfolds it (Alt: every block).
     * All start folded; which are open is kept for every element and after a reload.
     *
     * @param count - Values set in it, shown in the title (so a folded block tells it has some).
     */
    private section(key: string, title: string, body: HTMLElement, count?: () => SectionCount): HTMLElement {
        const element: HTMLDivElement = createElement("div"),
            header: HTMLButtonElement = createElement("button"),
            badges: HTMLSpanElement = createElement("span");
        element.className = "ui-editor-section";
        header.type = "button";
        header.className = "ui-editor-section-title";
        badges.className = "ui-editor-section-counts";
        header.append(
            createIcon("chevron"),
            createIcon(SECTION_ICONS[key] ?? "otherLayout"),
            textElement("span", "ui-editor-section-name", title),
            badges
        );
        header.addEventListener("click", (event: MouseEvent) => {
            const open: boolean = !this.openSections.has(key);
            (event.altKey ? [...this.sections.keys()] : [key]).forEach((sectionKey) => this.setSectionOpen(sectionKey, open));
            storeOpenSections(this.openSections);
        });
        element.append(header, body);
        this.sections.set(key, element);
        this.setSectionOpen(key, this.openSections.has(key));

        if(count) {
            const update = (): void => {
                const { own, inherited } = count();
                badges.replaceChildren();
                if(own)badges.append(textElement("span", "ui-editor-section-count", String(own)));
                if(inherited)badges.append(textElement("span", "ui-editor-section-count is-inherited", String(inherited)));
                badges.title = [
                    own ? `${own} set here` : "",
                    inherited ? `${inherited} from the component` : ""
                ].filter(Boolean).join(", ");
            };
            update();
            this.countUpdaters.push(update);
        }
        return element;
    }

    private setSectionOpen(key: string, open: boolean): void {
        if(open)this.openSections.add(key);
        else this.openSections.delete(key);
        const element: HTMLElement | undefined = this.sections.get(key);
        if(!element)return;
        element.classList.toggle("is-folded", !open);
        element.querySelector(".ui-editor-section-title")?.setAttribute("aria-expanded", String(open));
    }

    /**
     * The root of a component shown alone: where it is used. An element made from a component:
     * "◆ name" with Open and Detach. Any other element: a form that makes a component of it.
     */
    private renderComponentLink(selected: EditorElement, data: UiNodeData): HTMLElement {
        const wrap: HTMLDivElement = createElement("div");
        wrap.className = "ui-editor-base";

        const shownComponent: string | null = presetNameOf(selected.tree.name);
        if(shownComponent && selected.view === selected.tree.root) {
            const users: Array<EditorElement> = this.documents.getPresetUsers(shownComponent)
                    .filter((user) => user.tree !== selected.tree),
                list: HTMLDivElement = createElement("div");
            list.className = "ui-editor-preset-users";
            users.forEach((user) => {
                list.append(textButton(`${user.tree.name} #${user.view.label || user.tree.getData(user.view)?.type}`,
                    "Back to the game and select this element", () => this.actions.showInGame(user)));
            });
            wrap.append(
                textElement("div", "ui-editor-preset-name", `◆ ${shownComponent}`),
                textElement("div", "ui-editor-hint", users.length
                    ? "Used by these elements on the screen now; every change here shows in them:"
                    : "No element on the screen uses it now. Elements made from it change with it."),
                list
            );
            return wrap;
        }

        if(data.preset) {
            const name: string = data.preset,
                row: HTMLDivElement = createElement("div");
            row.className = "ui-editor-base-row";
            row.append(
                textElement("span", "ui-editor-preset-name", `◆ ${name}`),
                textButton("Open", "Show the component alone and change it: every element made from it changes", () => {
                    this.actions.openComponent(name);
                }),
                textButton("Detach", "Copy the component into this element and stop following it", () => {
                    this.attempt(() => this.documents.detachPreset(selected));
                })
            );
            wrap.append(row, textElement("div", "ui-editor-hint",
                "Violet values come from the component; what you set here goes on top. ↺ goes back to the component's."));
            return wrap;
        }

        const form: HTMLFormElement = createElement("form"),
            input: HTMLInputElement = createElement("input"),
            create: HTMLButtonElement = createElement("button"),
            message: HTMLDivElement = createElement("div");
        form.className = "ui-editor-base-row";
        input.className = "ui-editor-input ui-editor-new-key";
        input.placeholder = "new component name";
        input.spellcheck = false;
        input.autocomplete = "off";
        create.type = "submit";
        create.className = "ui-editor-text-button";
        create.textContent = "Make component";
        create.title = "Move this element (layout, props and children) into a new component other elements can be made from";
        message.className = "ui-editor-hint";

        const check = (): string | null => {
            const name: string = input.value.trim(),
                problem: string | null = checkNewLayoutName(name, getUiPresetNames());
            message.textContent = name
                ? problem ?? `Save creates src/ts/view/layouts/${presetDocumentName(name)}.json`
                : "Not made from a component. Name one to share this element with others.";
            message.classList.toggle("is-error", !!problem && !!name);
            create.disabled = !!problem;
            return problem;
        };
        input.addEventListener("input", check);
        form.addEventListener("submit", (event: SubmitEvent) => {
            event.preventDefault();
            if(check())return;
            const name: string = input.value.trim(),
                childIds: Array<string> = [...collectIds({ type: data.type, children: data.children })];
            this.attempt(() => {
                this.documents.makePreset(selected, name);
                this.actions.report(`Component ${name} made: add it with "Add element", Save writes the file`, false);
                if(childIds.length && data.id) {
                    this.showNotice(`The code finds its children as ${childIds.map((id) => `"${data.id}.${id}"`).join(", ")} now.`);
                }
            });
        });
        check();
        form.append(input, create);
        wrap.append(form, message);
        return wrap;
    }

    private attempt(edit: () => void): void {
        try {
            edit();
        } catch(error) {
            this.actions.report((error as Error).message, true);
        }
    }

    private showNotice(text: string | null): void {
        if(!this.notice)return;
        this.notice.textContent = text ?? "";
        this.notice.style.display = text ? "block" : "none";
    }

    private renderHeading(selected: EditorElement, data: UiNodeData): HTMLElement {
        const heading: HTMLDivElement = createElement("div");
        heading.className = "ui-editor-heading";

        const id: HTMLInputElement = createTextField({
            value: data.id,
            placeholder: "no id",
            hint: "The code finds the element by it: ui.get(\"id\"). Renaming here doesn't change the code.",
            parse: (text: string) => {
                const value: string = text.trim();
                if(value && !ID_PATTERN.test(value))throw new Error("Letters, digits, _ and -, starting with a letter");
                return value;
            },
            onCommit: (value) => {
                this.documents.renameElement(selected, String(value ?? ""));
                this.showNotice("The code finds elements by id: change it in the code too if it uses this one.");
            }
        });
        id.classList.add("ui-editor-id-input");

        const isRoot: boolean = findPlace(selected.tree.data, data) === null,
            duplicate: HTMLButtonElement = iconButton("⧉", "Duplicate (Ctrl+D / Cmd+D)", () => this.actions.duplicate()),
            remove: HTMLButtonElement = iconButton("✕", "Delete (Delete / Backspace)", () => this.actions.remove());
        duplicate.disabled = remove.disabled = isRoot;
        if(isRoot)duplicate.title = remove.title = "The root stays: it is the whole panel";

        heading.append(id, textElement("span", "ui-editor-type", data.type), duplicate, remove);
        return heading;
    }

    private renderBox(): HTMLElement {
        const table: HTMLDivElement = createElement("div");
        table.className = "ui-editor-values";
        const add = (name: string): HTMLElement => {
            const value: HTMLElement = textElement("span", "ui-editor-value", "");
            table.append(textElement("span", "ui-editor-key", name), value);
            return value;
        };
        this.boxValues = { x: add("x"), y: add("y"), width: add("width"), height: add("height") };
        this.update();
        return table;
    }

    private renderLayoutFields(target: EditTarget, fields: ReadonlyArray<LayoutFieldDefinition>): HTMLElement {
        const grid: HTMLDivElement = createElement("div");
        grid.className = "ui-editor-fields";

        fields.forEach((field) => {
            const value: unknown = readEntry(target.own.layout, field.key),
                inherited: unknown = readEntry(target.base?.layout, field.key),
                placeholder: string | undefined = inherited === undefined ? undefined : formatValue(inherited),
                commit = (newValue: unknown): void => {
                    target.setLayout(field.key, newValue);
                    markLabel(label, newValue !== undefined, inherited !== undefined);
                },
                label: HTMLElement = fieldLabel(field.key, field.hint, value !== undefined, inherited !== undefined, () => {
                    target.setLayout(field.key, undefined);
                    this.render();
                });

            const input: HTMLElement = field.choices
                ? createSelectField({ value, choices: field.choices, hint: field.hint, placeholder, onCommit: commit })
                : createTextField({ value, hint: field.hint, placeholder, stepper: true, onCommit: commit });
            grid.append(label, markInherited(input, placeholder));
        });
        return grid;
    }

    /** Layout keys the groups don't list (any @pixi/layout style), plus a row to add one. */
    private renderOtherLayout(target: EditTarget): HTMLElement {
        const grid: HTMLDivElement = createElement("div");
        grid.className = "ui-editor-fields";

        otherKeys(target.own.layout, target.base?.layout, KNOWN_LAYOUT_KEYS).forEach((key) => {
            const value: unknown = readEntry(target.own.layout, key),
                inherited: unknown = readEntry(target.base?.layout, key),
                placeholder: string | undefined = inherited === undefined ? undefined : formatValue(inherited),
                label: HTMLElement = fieldLabel(key, "", value !== undefined, inherited !== undefined, () => {
                    target.setLayout(key, undefined);
                    this.render();
                });
            grid.append(label, markInherited(createTextField({
                value,
                placeholder,
                stepper: true,
                onCommit: (newValue) => {
                    target.setLayout(key, newValue);
                    markLabel(label, newValue !== undefined, inherited !== undefined);
                }
            }), placeholder));
        });

        const key: HTMLInputElement = createElement("input");
        key.className = "ui-editor-input ui-editor-new-key";
        key.placeholder = "new style";
        key.title = "Any @pixi/layout style, e.g. borderRadius, display, overflow";
        key.spellcheck = false;
        const value: HTMLInputElement = createTextField({
            value: undefined,
            placeholder: "value",
            onCommit: (newValue) => {
                const name: string = key.value.trim();
                if(!name)throw new Error("Type the style name first");
                target.setLayout(name, newValue);
                this.render();
            }
        });
        grid.append(key, value);
        return grid;
    }

    private renderProps(target: EditTarget): HTMLElement {
        const wrap: HTMLDivElement = createElement("div"),
            grid: HTMLDivElement = createElement("div"),
            component: UiComponent | undefined = target.component,
            definitions: Array<UiPropDefinition> = component?.props ?? [],
            known: Set<string> = new Set(definitions.map((definition) => definition.name));
        grid.className = "ui-editor-fields";

        if(!component?.update) {
            wrap.append(textElement("div", "ui-editor-note",
                "This component can't change live: props apply after Save and a page reload."));
        }

        const row = (key: string, hint: string, create: (value: unknown, placeholder: string | undefined,
            onCommit: (value: unknown) => void) => HTMLElement): void => {
            const value: unknown = target.own.props?.[key],
                inherited: unknown = target.base?.props?.[key],
                placeholder: string | undefined = inherited === undefined ? undefined : formatValue(inherited),
                label: HTMLElement = fieldLabel(key, hint, value !== undefined, inherited !== undefined, () => {
                    target.setProp(key, undefined);
                    this.render();
                });
            grid.append(label, markInherited(create(value, placeholder, (newValue: unknown) => {
                const live: boolean = target.setProp(key, newValue);
                markLabel(label, newValue !== undefined, inherited !== undefined);
                if(!live)this.showNotice("Saved in the data; reload the page after Save to see it.");
            }), placeholder));
        };

        definitions.forEach((definition) => {
            row(definition.name, definition.hint ?? "",
                (value, placeholder, onCommit) => createPropField(definition, value, placeholder, onCommit));
        });
        otherKeys(target.own.props, target.base?.props, known).forEach((key) => {
            row(key, "Any JSON value", (value, placeholder, onCommit) => createJsonField({ value, placeholder, onCommit }));
        });

        if(!grid.childElementCount)grid.append(textElement("div", "ui-editor-empty", "—"));
        wrap.append(grid);
        return wrap;
    }

    /** Called every frame: the box changes when the screen size or the layout changes. */
    public update(): void {
        if(!this.boxValues || !this.shown)return;
        const box: Box | null = getLayoutBox(this.shown.view);
        setText(this.boxValues.x, box ? Math.round(box.x) : "—");
        setText(this.boxValues.y, box ? Math.round(box.y) : "—");
        setText(this.boxValues.width, box ? Math.round(box.width) : "—");
        setText(this.boxValues.height, box ? Math.round(box.height) : "—");
    }
}

function createPropField(
    definition: UiPropDefinition,
    value: unknown,
    placeholder: string | undefined,
    onCommit: (value: unknown) => void
): HTMLElement {
    switch(definition.kind) {
        case "texture":
            return createTextureField({ value, placeholder, hint: definition.hint, onCommit });
        case "color":
            return createColorField({ value, placeholder, onCommit });
        case "json":
            return createJsonField({ value, placeholder, hint: definition.hint, onCommit });
        case "number":
        case "angle":
            return createTextField({
                value,
                placeholder,
                hint: definition.hint,
                stepper: true,
                parse: (text: string) => {
                    const parsed: unknown = parseLayoutValue(text);
                    if(parsed !== undefined && typeof parsed !== "number")throw new Error("Not a number");
                    return parsed;
                },
                onCommit
            });
        default:
            // Texts stay strings, even "12".
            return createTextField({
                value,
                placeholder,
                hint: definition.hint,
                parse: (text: string) => text === "" ? undefined : text,
                onCommit
            });
    }
}

function iconButton(text: string, title: string, onClick: () => void): HTMLButtonElement {
    const button: HTMLButtonElement = createElement("button");
    button.className = "ui-editor-icon-button";
    button.textContent = text;
    button.title = title;
    button.addEventListener("click", onClick);
    return button;
}

/**
 * Name of a field: bold when this element sets the value, violet when it comes from the base.
 * With a base value, ↺ (shown while the element sets its own) goes back to the base's.
 */
function fieldLabel(key: string, hint: string, isSet: boolean, hasBase: boolean = false, onReset?: () => void): HTMLElement {
    const label: HTMLElement = textElement("span", "ui-editor-key", key);
    label.title = hint;
    if(hasBase && onReset) {
        const reset: HTMLSpanElement = createElement("span");
        reset.className = "ui-editor-reset";
        reset.textContent = "↺";
        reset.title = "Back to the base's value";
        reset.addEventListener("click", onReset);
        label.prepend(reset);
    }
    markLabel(label, isSet, hasBase);
    return label;
}

function markLabel(label: HTMLElement, isSet: boolean, hasBase: boolean): void {
    label.classList.toggle("is-set", isSet);
    label.classList.toggle("is-inherited", !isSet && hasBase);
    label.classList.toggle("is-overridden", isSet && hasBase);
}

/** Inputs whose placeholder is the base's value get its color. */
function markInherited(field: HTMLElement, placeholder: string | undefined): HTMLElement {
    if(placeholder === undefined)return field;
    [field, ...field.querySelectorAll("input, select, textarea")].forEach((input) => input.classList.add("has-base"));
    return field;
}

function readEntry(values: object | undefined, key: string): unknown {
    return (values as Record<string, unknown> | undefined)?.[key];
}

/** Keys of the element and its base that no group or definition lists, in order of appearance. */
function otherKeys(own: object | undefined, base: object | undefined, known: ReadonlySet<string>): Array<string> {
    return [...new Set([...Object.keys(own ?? {}), ...Object.keys(base ?? {})])].filter((key) => !known.has(key));
}

function textButton(text: string, title: string, onClick: () => void): HTMLButtonElement {
    const button: HTMLButtonElement = createElement("button");
    button.type = "button";
    button.className = "ui-editor-text-button";
    button.textContent = text;
    button.title = title;
    button.addEventListener("click", onClick);
    return button;
}

function renderValues(values: object): HTMLElement {
    const table: HTMLDivElement = createElement("div");
    table.className = "ui-editor-values";
    Object.entries(values).forEach(([key, value]) => {
        table.append(
            textElement("span", "ui-editor-key", key),
            textElement("span", "ui-editor-value", typeof value === "string" ? value : JSON.stringify(value))
        );
    });
    return table;
}

/** The icon of each section, by its key. */
const SECTION_ICONS: Record<string, IconName> = {
    component: "component",
    box: "box",
    size: "size",
    children: "children",
    inTheParent: "inTheParent",
    padding: "padding",
    margin: "margin",
    position: "position",
    content: "content",
    otherLayout: "otherLayout",
    props: "props",
    source: "source"
};

/** "In the parent" -> "inTheParent". */
function sectionKeyOf(title: string): string {
    return title.toLowerCase().replace(/ (\w)/g, (_match: string, letter: string) => letter.toUpperCase());
}

/** Keys the element sets, and keys only its component sets, among those that pass the filter. */
function countValues(own: object | undefined, base: object | undefined, accepts: (key: string) => boolean): SectionCount {
    const ownKeys: Array<string> = Object.keys(own ?? {}).filter(accepts),
        ownSet: Set<string> = new Set(ownKeys);
    return {
        own: ownKeys.length,
        inherited: Object.keys(base ?? {}).filter((key) => accepts(key) && !ownSet.has(key)).length
    };
}

function readOpenSections(): Set<string> {
    try {
        const stored: unknown = JSON.parse(localStorage.getItem(OPEN_SECTIONS_KEY) ?? "[]");
        return new Set(Array.isArray(stored) ? stored.filter((key) => typeof key === "string") : []);
    } catch {
        return new Set();
    }
}

function storeOpenSections(keys: Set<string>): void {
    try {
        localStorage.setItem(OPEN_SECTIONS_KEY, JSON.stringify([...keys]));
    } catch {
        // Private mode or no room: folding still works, it just isn't kept.
    }
}

function textElement(tag: keyof HTMLElementTagNameMap, className: string, text: string): HTMLElement {
    const element: HTMLElement = createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
}

function setText(element: HTMLElement, value: string | number): void {
    const text: string = String(value);
    if(element.textContent !== text)element.textContent = text;
}
