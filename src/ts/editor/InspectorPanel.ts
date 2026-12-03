import type { UiComponent, UiPropDefinition } from "../view/ui/layout/uiComponents";
import type { UiNodeData } from "../view/ui/layout/uiData";
import { EditorDocuments } from "./EditorDocuments";
import { EditorElement, EditorState } from "./EditorState";
import { createColorField, createJsonField, createSelectField, createTextField, parseLayoutValue } from "./fields";
import { Box, getLayoutBox } from "./layoutBox";
import { KNOWN_LAYOUT_KEYS, LAYOUT_GROUPS, LayoutFieldDefinition } from "./layoutFields";
import { createTextureField } from "./TexturePicker";
import { findPlace } from "./uiDataEdits";

export interface InspectorActions {
    duplicate(): void;
    remove(): void;
}

const ID_PATTERN: RegExp = /^[A-Za-z][A-Za-z0-9_-]*$/;

/** Right panel: the selected element's id, layout and props, changed live; plus its computed box. */
export class InspectorPanel {
    readonly element: HTMLDivElement = document.createElement("div");
    private readonly state: EditorState;
    private readonly documents: EditorDocuments;
    private readonly actions: InspectorActions;
    private readonly content: HTMLDivElement = document.createElement("div");
    private boxValues: { x: HTMLElement, y: HTMLElement, width: HTMLElement, height: HTMLElement } | null = null;
    private notice: HTMLDivElement | null = null;
    private shown: EditorElement | null = null;

    constructor(state: EditorState, documents: EditorDocuments, actions: InspectorActions) {
        this.state = state;
        this.documents = documents;
        this.actions = actions;
        this.element.className = "ui-editor-panel ui-editor-inspector";

        const title: HTMLDivElement = document.createElement("div");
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
        });
        this.render();
    }

    /** Commits the field being typed in (leaving a field commits it). */
    public commitActiveField(): void {
        const active: Element | null = document.activeElement;
        if(active instanceof HTMLElement && this.content.contains(active))active.blur();
    }

    private render(): void {
        this.commitActiveField();
        this.shown = this.state.getSelected();
        this.content.replaceChildren();
        this.boxValues = null;

        const selected: EditorElement | null = this.shown,
            data: UiNodeData | undefined = selected?.tree.getData(selected.view);
        if(!selected || !data) {
            this.content.append(textElement("div", "ui-editor-empty", "Click an element on the canvas or in the list."));
            return;
        }

        this.content.append(this.renderHeading(selected, data));
        this.notice = textElement("div", "ui-editor-notice", "") as HTMLDivElement;
        this.notice.style.display = "none";
        this.content.append(this.notice);

        this.content.append(section("Box", this.renderBox()));
        LAYOUT_GROUPS.forEach((group) => {
            this.content.append(section(group.title, this.renderLayoutFields(selected, data, group.fields)));
        });
        this.content.append(section("Other layout", this.renderOtherLayout(selected, data)));
        this.content.append(section(`Props · ${data.type}`, this.renderProps(selected, data)));
        this.content.append(section("Source", renderValues({
            file: `src/ts/view/layouts/${selected.tree.name}.json`
        })));
    }

    private showNotice(text: string | null): void {
        if(!this.notice)return;
        this.notice.textContent = text ?? "";
        this.notice.style.display = text ? "block" : "none";
    }

    private renderHeading(selected: EditorElement, data: UiNodeData): HTMLElement {
        const heading: HTMLDivElement = document.createElement("div");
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
        const table: HTMLDivElement = document.createElement("div");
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

    private renderLayoutFields(
        selected: EditorElement,
        data: UiNodeData,
        fields: ReadonlyArray<LayoutFieldDefinition>
    ): HTMLElement {
        const grid: HTMLDivElement = document.createElement("div");
        grid.className = "ui-editor-fields";

        fields.forEach((field) => {
            const value: unknown = data.layout?.[field.key as keyof typeof data.layout],
                label: HTMLElement = fieldLabel(field.key, field.hint, value !== undefined),
                commit = (newValue: unknown): void => {
                    this.documents.setLayoutValue(selected, field.key, newValue);
                    label.classList.toggle("is-set", newValue !== undefined);
                };

            const input: HTMLElement = field.choices
                ? createSelectField({ value, choices: field.choices, hint: field.hint, onCommit: commit })
                : createTextField({ value, hint: field.hint, stepper: true, onCommit: commit });
            grid.append(label, input);
        });
        return grid;
    }

    /** Layout keys the groups don't list (any @pixi/layout style), plus a row to add one. */
    private renderOtherLayout(selected: EditorElement, data: UiNodeData): HTMLElement {
        const grid: HTMLDivElement = document.createElement("div");
        grid.className = "ui-editor-fields";

        Object.entries(data.layout ?? {})
            .filter(([key]) => !KNOWN_LAYOUT_KEYS.has(key))
            .forEach(([key, value]) => {
                grid.append(fieldLabel(key, "", true), createTextField({
                    value,
                    stepper: true,
                    onCommit: (newValue) => this.documents.setLayoutValue(selected, key, newValue)
                }));
            });

        const key: HTMLInputElement = document.createElement("input");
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
                this.documents.setLayoutValue(selected, name, newValue);
                this.render();
            }
        });
        grid.append(key, value);
        return grid;
    }

    private renderProps(selected: EditorElement, data: UiNodeData): HTMLElement {
        const wrap: HTMLDivElement = document.createElement("div"),
            grid: HTMLDivElement = document.createElement("div"),
            component: UiComponent | undefined = selected.tree.getComponent(selected.view),
            definitions: Array<UiPropDefinition> = component?.props ?? [],
            known: Set<string> = new Set(definitions.map((definition) => definition.name));
        grid.className = "ui-editor-fields";

        if(!component?.update) {
            wrap.append(textElement("div", "ui-editor-note",
                "This component can't change live: props apply after Save and a page reload."));
        }

        const commit = (key: string, label: HTMLElement) => (value: unknown): void => {
            const live: boolean = this.documents.setPropValue(selected, key, value);
            label.classList.toggle("is-set", value !== undefined);
            if(!live)this.showNotice("Saved in the data; reload the page after Save to see it.");
        };

        definitions.forEach((definition) => {
            const value: unknown = data.props?.[definition.name],
                label: HTMLElement = fieldLabel(definition.name, definition.hint ?? "", value !== undefined);
            grid.append(label, createPropField(definition, value, commit(definition.name, label)));
        });

        Object.entries(data.props ?? {})
            .filter(([key]) => !known.has(key))
            .forEach(([key, value]) => {
                const label: HTMLElement = fieldLabel(key, "Any JSON value", true);
                grid.append(label, createJsonField({ value, onCommit: commit(key, label) }));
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

function createPropField(definition: UiPropDefinition, value: unknown, onCommit: (value: unknown) => void): HTMLElement {
    switch(definition.kind) {
        case "texture":
            return createTextureField({ value, hint: definition.hint, onCommit });
        case "color":
            return createColorField({ value, onCommit });
        case "json":
            return createJsonField({ value, hint: definition.hint, onCommit });
        case "number":
        case "angle":
            return createTextField({
                value,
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
                hint: definition.hint,
                parse: (text: string) => text === "" ? undefined : text,
                onCommit
            });
    }
}

function iconButton(text: string, title: string, onClick: () => void): HTMLButtonElement {
    const button: HTMLButtonElement = document.createElement("button");
    button.className = "ui-editor-icon-button";
    button.textContent = text;
    button.title = title;
    button.addEventListener("click", onClick);
    return button;
}

function fieldLabel(key: string, hint: string, isSet: boolean): HTMLElement {
    const label: HTMLElement = textElement("span", "ui-editor-key", key);
    label.title = hint;
    label.classList.toggle("is-set", isSet);
    return label;
}

function renderValues(values: object): HTMLElement {
    const table: HTMLDivElement = document.createElement("div");
    table.className = "ui-editor-values";
    Object.entries(values).forEach(([key, value]) => {
        table.append(
            textElement("span", "ui-editor-key", key),
            textElement("span", "ui-editor-value", typeof value === "string" ? value : JSON.stringify(value))
        );
    });
    return table;
}

function section(title: string, body: HTMLElement): HTMLElement {
    const element: HTMLDivElement = document.createElement("div");
    element.className = "ui-editor-section";
    element.append(textElement("div", "ui-editor-section-title", title), body);
    return element;
}

function textElement(tag: string, className: string, text: string): HTMLElement {
    const element: HTMLElement = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
}

function setText(element: HTMLElement, value: string | number): void {
    const text: string = String(value);
    if(element.textContent !== text)element.textContent = text;
}
