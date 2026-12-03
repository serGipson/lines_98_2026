import type { UiNodeData } from "../view/ui/layout/uiData";
import { EditorElement, EditorState } from "./EditorState";
import { Box, getLayoutBox } from "./layoutBox";

/** Right panel: what the selected element is built from and the box layout gave it. Read only for now. */
export class InspectorPanel {
    readonly element: HTMLDivElement = document.createElement("div");
    private readonly state: EditorState;
    private readonly content: HTMLDivElement = document.createElement("div");
    private boxValues: { x: HTMLElement, y: HTMLElement, width: HTMLElement, height: HTMLElement } | null = null;
    private shown: EditorElement | null = null;

    constructor(state: EditorState) {
        this.state = state;
        this.element.className = "ui-editor-panel ui-editor-inspector";

        const title: HTMLDivElement = document.createElement("div");
        title.className = "ui-editor-panel-title";
        title.textContent = "Inspector";
        this.element.append(title, this.content);

        state.onChange(() => {
            if(this.shown?.view !== this.state.getSelected()?.view)this.render();
        });
        this.render();
    }

    private render(): void {
        this.shown = this.state.getSelected();
        this.content.replaceChildren();
        this.boxValues = null;

        const selected: EditorElement | null = this.shown,
            data: UiNodeData | undefined = selected?.tree.getData(selected.view);
        if(!selected || !data) {
            const empty: HTMLDivElement = document.createElement("div");
            empty.className = "ui-editor-empty";
            empty.textContent = "Click an element on the canvas or in the list.";
            this.content.append(empty);
            return;
        }

        const heading: HTMLDivElement = document.createElement("div");
        heading.className = "ui-editor-heading";
        heading.append(
            textElement("span", "ui-editor-id", data.id ? `#${data.id}` : "(no id)"),
            textElement("span", "ui-editor-type", data.type)
        );
        this.content.append(heading);

        this.content.append(section("Box", this.renderBox()));
        this.content.append(section("Layout", renderValues(data.layout)));
        this.content.append(section("Props", renderValues(data.props)));
        this.content.append(section("Source", renderValues({
            file: `src/ts/view/layouts/${selected.tree.name}.json`,
            children: data.children?.length ?? 0
        })));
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

function renderValues(values: object | undefined): HTMLElement {
    const entries: Array<[string, unknown]> = Object.entries(values ?? {});
    if(!entries.length)return textElement("div", "ui-editor-empty", "—");

    const table: HTMLDivElement = document.createElement("div");
    table.className = "ui-editor-values";
    entries.forEach(([key, value]) => {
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
