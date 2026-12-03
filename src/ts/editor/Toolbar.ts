import { stage } from "../view/stage";
import { EditorMode, EditorState } from "./EditorState";
import { SCREEN_PRESETS } from "./screenPresets";
import { StageArea } from "./StageArea";

/** Top bar: screen preset, select / play mode, all boxes, size info. */
export class Toolbar {
    readonly element: HTMLDivElement = document.createElement("div");
    private readonly state: EditorState;
    private readonly area: StageArea;
    private readonly modeButtons: Map<EditorMode, HTMLButtonElement> = new Map();
    private readonly info: HTMLSpanElement = document.createElement("span");

    constructor(state: EditorState, area: StageArea) {
        this.state = state;
        this.area = area;
        this.element.className = "ui-editor-toolbar";

        const title: HTMLSpanElement = document.createElement("span");
        title.className = "ui-editor-title";
        title.textContent = "UI editor";

        this.element.append(title, this.createPresetSelect(), this.createModeSwitch(), this.createBoxesToggle(), this.info);
        this.info.className = "ui-editor-info";

        state.onChange(() => this.updateModeButtons());
        this.updateModeButtons();
    }

    private createPresetSelect(): HTMLElement {
        const select: HTMLSelectElement = document.createElement("select");
        select.title = "Screen to preview";
        SCREEN_PRESETS.forEach((preset, index) => select.add(new Option(preset.name, String(index))));
        select.addEventListener("change", () => this.area.setPreset(SCREEN_PRESETS[Number(select.value)]));
        return select;
    }

    private createModeSwitch(): HTMLElement {
        const group: HTMLDivElement = document.createElement("div");
        group.className = "ui-editor-switch";
        const modes: Array<[EditorMode, string, string]> = [
            ["select", "Select", "Clicks pick elements (S)"],
            ["play", "Play", "Clicks go to the game (P)"]
        ];
        modes.forEach(([mode, text, hint]) => {
            const button: HTMLButtonElement = document.createElement("button");
            button.textContent = text;
            button.title = hint;
            button.addEventListener("click", () => this.state.setMode(mode));
            this.modeButtons.set(mode, button);
            group.append(button);
        });
        return group;
    }

    private createBoxesToggle(): HTMLElement {
        const label: HTMLLabelElement = document.createElement("label"),
            checkbox: HTMLInputElement = document.createElement("input");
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
        const viewport = this.area.getViewport(),
            text: string = `screen ${viewport.width}×${viewport.height} → canvas ${stage.getWidth()}×${stage.getHeight()}`
                + ` · zoom ${Math.round(this.area.getZoom() * 100)}%`;
        if(this.info.textContent !== text)this.info.textContent = text;
    }
}
