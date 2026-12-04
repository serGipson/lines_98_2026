import { Size } from "../interfaces";
import { stage } from "../view/stage";
import type { ComponentWorkspace } from "./ComponentWorkspace";
import { EditorDocuments, SaveResult } from "./EditorDocuments";
import { EditorMode, EditorState } from "./EditorState";
import { SCREEN_PRESETS } from "./screenPresets";
import { StageArea } from "./StageArea";
import { createElement, createOption } from "./editorHost";

/**
 * Top bar: screen preset, select / play mode, all boxes, size info, save. While a component is
 * shown alone: its name, the size of its area and the way back to the game instead of the preset.
 */
export class Toolbar {
    readonly element: HTMLDivElement = createElement("div");
    private readonly state: EditorState;
    private readonly area: StageArea;
    private readonly modeButtons: Map<EditorMode, HTMLButtonElement> = new Map();
    private readonly info: HTMLSpanElement = createElement("span");
    private readonly status: HTMLSpanElement = createElement("span");
    private readonly saveButton: HTMLButtonElement = createElement("button");
    private readonly undoButton: HTMLButtonElement = createElement("button");
    private readonly redoButton: HTMLButtonElement = createElement("button");
    private readonly documents: EditorDocuments;
    private readonly workspace: ComponentWorkspace;
    private readonly onSave: () => Promise<Array<SaveResult>>;
    private readonly presetSelect: HTMLSelectElement = createElement("select");
    private readonly componentBar: HTMLDivElement = createElement("div");
    private readonly componentName: HTMLSpanElement = createElement("span");
    private readonly areaWidth: HTMLInputElement = createElement("input");
    private readonly areaHeight: HTMLInputElement = createElement("input");
    private statusTimer: number = 0;

    constructor(
        state: EditorState,
        area: StageArea,
        documents: EditorDocuments,
        workspace: ComponentWorkspace,
        onSave: () => Promise<Array<SaveResult>>
    ) {
        this.state = state;
        this.area = area;
        this.documents = documents;
        this.workspace = workspace;
        this.onSave = onSave;
        this.element.className = "ui-editor-toolbar";

        const title: HTMLSpanElement = createElement("span");
        title.className = "ui-editor-title";
        title.textContent = "UI editor";

        this.info.className = "ui-editor-info";
        this.status.className = "ui-editor-status";
        this.saveButton.className = "ui-editor-save";
        this.saveButton.title = "Write the changes to the layout files (Ctrl+S / Cmd+S)";
        this.saveButton.addEventListener("click", () => void this.save());
        this.undoButton.textContent = "Undo";
        this.redoButton.textContent = "Redo";
        this.undoButton.addEventListener("click", () => this.undo());
        this.redoButton.addEventListener("click", () => this.redo());
        const historyButtons: HTMLDivElement = createElement("div");
        historyButtons.className = "ui-editor-switch";
        historyButtons.append(this.undoButton, this.redoButton);

        this.element.append(
            title,
            this.createPresetSelect(),
            this.createComponentBar(),
            this.createModeSwitch(),
            this.createBoxesToggle(),
            this.info,
            this.status,
            historyButtons,
            this.saveButton
        );

        state.onChange(() => this.updateModeButtons());
        workspace.onChange(() => this.updateComponentBar());
        this.updateComponentBar();
        documents.onChange(() => {
            this.updateSaveButton();
            this.updateHistoryButtons();
        });
        this.updateModeButtons();
        this.updateSaveButton();
        this.updateHistoryButtons();
    }

    public undo(): void {
        const label: string | null = this.documents.undo();
        this.report(label ? `Undone: ${label}` : "Nothing to undo", false);
    }

    public redo(): void {
        const label: string | null = this.documents.redo();
        this.report(label ? `Redone: ${label}` : "Nothing to redo", false);
    }

    private updateHistoryButtons(): void {
        const undo: string | null = this.documents.history.getUndoLabel(),
            redo: string | null = this.documents.history.getRedoLabel();
        this.undoButton.disabled = !undo;
        this.redoButton.disabled = !redo;
        this.undoButton.title = undo ? `Undo: ${undo} (Ctrl+Z / Cmd+Z)` : "Nothing to undo";
        this.redoButton.title = redo ? `Redo: ${redo} (Ctrl+Shift+Z / Cmd+Shift+Z)` : "Nothing to redo";
    }

    public async save(): Promise<void> {
        const results: Array<SaveResult> = await this.onSave();
        if(!results.length) {
            this.showStatus("Nothing to save", false);
            return;
        }
        const failed: Array<SaveResult> = results.filter((result) => !result.ok);
        this.showStatus(
            failed.length ? failed.map((result) => result.message).join("; ") : results.map((result) => result.message).join("; "),
            failed.length > 0
        );
    }

    /** A short message next to the Save button; errors stay until the next message. */
    public report(text: string, isError: boolean): void {
        this.showStatus(text, isError);
    }

    private showStatus(text: string, isError: boolean): void {
        this.status.textContent = text;
        this.status.classList.toggle("is-error", isError);
        window.clearTimeout(this.statusTimer);
        // Errors stay until the next save.
        if(!isError)this.statusTimer = window.setTimeout(() => this.status.textContent = "", 4000);
    }

    private updateSaveButton(): void {
        const unsaved: Array<string> = this.documents.getUnsavedNames();
        this.saveButton.textContent = unsaved.length ? `Save (${unsaved.length})` : "Saved";
        this.saveButton.disabled = !unsaved.length;
        this.saveButton.title = unsaved.length
            ? `Write ${unsaved.map((name) => `${name}.json`).join(", ")} (Ctrl+S / Cmd+S)`
            : "No changes";
    }

    /** "◆ name  area [width] × [height]  ← Game": shown instead of the preset while a component is open. */
    private createComponentBar(): HTMLElement {
        const bar: HTMLDivElement = this.componentBar,
            back: HTMLButtonElement = createElement("button"),
            label: HTMLSpanElement = createElement("span");
        bar.className = "ui-editor-component-bar";
        this.componentName.className = "ui-editor-preset-name";
        label.className = "ui-editor-info";
        label.textContent = "area";
        [this.areaWidth, this.areaHeight].forEach((input, index) => {
            input.className = "ui-editor-input ui-editor-area-input";
            input.type = "number";
            input.min = "40";
            input.title = index ? "Height of the area the component is shown in" : "Width of the area the component is shown in";
            input.addEventListener("change", () => this.commitAreaSize());
            input.addEventListener("keydown", (event: KeyboardEvent) => {
                if(event.key === "Enter")this.commitAreaSize();
            });
        });
        back.textContent = "← Game";
        back.title = "Back to the game (the component's changes stay until Save)";
        back.addEventListener("click", () => {
            this.workspace.close();
            this.area.setWorkspace(null);
        });
        bar.append(this.componentName, label, this.areaWidth, "×", this.areaHeight, back);
        return bar;
    }

    private commitAreaSize(): void {
        const size: Size = { width: Number(this.areaWidth.value), height: Number(this.areaHeight.value) };
        if(!Number.isFinite(size.width) || !Number.isFinite(size.height))return;
        this.area.setComponentAreaSize(size);
        this.showAreaSize(true);
    }

    /** The area's size in the fields (not in the one being typed in, unless asked). */
    private showAreaSize(force: boolean = false): void {
        const size: Size = this.workspace.getAreaSize(),
            active: Element | null = this.componentBar.ownerDocument.activeElement;
        if(force || active !== this.areaWidth)this.areaWidth.value = String(size.width);
        if(force || active !== this.areaHeight)this.areaHeight.value = String(size.height);
    }

    private updateComponentBar(): void {
        const name: string | null = this.workspace.getName();
        this.componentBar.style.display = name ? "flex" : "none";
        this.presetSelect.style.display = name ? "none" : "";
        if(!name)return;
        this.componentName.textContent = `◆ ${name}`;
        this.showAreaSize(true);
    }

    private createPresetSelect(): HTMLElement {
        const select: HTMLSelectElement = this.presetSelect;
        select.title = "Screen to preview";
        SCREEN_PRESETS.forEach((preset, index) => select.add(createOption(preset.name, String(index))));
        select.value = String(SCREEN_PRESETS.indexOf(this.area.getPreset()));
        select.addEventListener("change", () => this.area.setPreset(SCREEN_PRESETS[Number(select.value)]));
        return select;
    }

    private createModeSwitch(): HTMLElement {
        const group: HTMLDivElement = createElement("div");
        group.className = "ui-editor-switch";
        const modes: Array<[EditorMode, string, string]> = [
            ["select", "Select", "Clicks pick elements (S)"],
            ["play", "Play", "Clicks go to the game (P)"]
        ];
        modes.forEach(([mode, text, hint]) => {
            const button: HTMLButtonElement = createElement("button");
            button.textContent = text;
            button.title = hint;
            button.addEventListener("click", () => this.state.setMode(mode));
            this.modeButtons.set(mode, button);
            group.append(button);
        });
        return group;
    }

    private createBoxesToggle(): HTMLElement {
        const label: HTMLLabelElement = createElement("label"),
            checkbox: HTMLInputElement = createElement("input");
        checkbox.type = "checkbox";
        checkbox.addEventListener("change", () => this.state.setAllBoxesShown(checkbox.checked));
        label.append(checkbox, " All boxes (B)");
        this.state.onChange(() => {
            checkbox.checked = this.state.areAllBoxesShown();
        });
        return label;
    }

    private updateModeButtons(): void {
        this.modeButtons.forEach((button, mode) => button.classList.toggle("is-active", this.state.getMode() === mode));
    }

    /** Called every frame. */
    public update(): void {
        if(this.workspace.isOpen())this.showAreaSize();
        const viewport = this.area.getViewport(),
            text: string = this.workspace.isOpen()
                ? `window ${viewport.width}×${viewport.height} · zoom ${Math.round(this.area.getZoom() * 100)}%`
                : `screen ${viewport.width}×${viewport.height} → canvas ${stage.getWidth()}×${stage.getHeight()}`
                    + ` · zoom ${Math.round(this.area.getZoom() * 100)}%`;
        if(this.info.textContent !== text)this.info.textContent = text;
    }
}
