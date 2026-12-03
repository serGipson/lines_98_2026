/**
 * UI editor: look at and change the UI built from data (buildUi) on different screens,
 * then save it back to src/ts/view/layouts/*.json.
 * Dev only: open the game with ?editor (http://localhost:8000/?editor).
 */
import "./editor.css";
import { stage } from "../view/stage";
import { onUiTreesChange } from "../view/ui/layout/buildUi";
import { EditorDocuments } from "./EditorDocuments";
import { EditorMode, EditorState } from "./EditorState";
import { InspectorPanel } from "./InspectorPanel";
import { Overlay } from "./Overlay";
import { SCREEN_PRESETS } from "./screenPresets";
import { StageArea } from "./StageArea";
import { Toolbar } from "./Toolbar";
import { TreePanel } from "./TreePanel";

const SETTINGS_KEY: string = "lines98-ui-editor";

interface EditorSettings {
    preset?: string;
    mode?: EditorMode;
    allBoxes?: boolean;
}

export async function startEditor(): Promise<void> {
    const state: EditorState = new EditorState(),
        documents: EditorDocuments = new EditorDocuments(),
        area: StageArea = new StageArea(),
        treePanel: TreePanel = new TreePanel(state),
        inspector: InspectorPanel = new InspectorPanel(state, documents),
        save = () => {
            // A value still being typed counts.
            inspector.commitActiveField();
            return documents.saveAll();
        },
        root: HTMLDivElement = document.createElement("div");

    restoreSettings(state, area);
    const toolbar: Toolbar = new Toolbar(state, area, documents, save);

    root.className = "ui-editor";
    root.append(toolbar.element, treePanel.element, area.element, inspector.element);
    document.body.append(root);
    document.body.classList.add("ui-editor-active");

    onUiTreesChange(() => {
        state.dropDestroyed();
        treePanel.render();
    });
    // Ids show in the list.
    documents.onChange(() => treePanel.render());
    state.onChange(() => storeSettings(state, area));
    initShortcuts(state, () => void toolbar.save());

    // The game creates the renderer; the editor only waits for it.
    await stage.whenReady();
    area.attach();
    area.onPresetChange(() => storeSettings(state, area));
    const overlay: Overlay = new Overlay(state, area);

    const frame = (): void => {
        overlay.update();
        inspector.update();
        toolbar.update();
        requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
}

function initShortcuts(state: EditorState, save: () => void): void {
    window.addEventListener("keydown", (event: KeyboardEvent) => {
        if((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
            event.preventDefault();
            save();
            return;
        }
        const target: EventTarget | null = event.target;
        if(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement)return;
        if(event.ctrlKey || event.metaKey || event.altKey)return;
        switch(event.key.toLowerCase()) {
            case "escape":
                state.setSelected(null);
                break;
            case "s":
                state.setMode("select");
                break;
            case "p":
                state.setMode("play");
                break;
            case "b":
                state.setAllBoxesShown(!state.areAllBoxesShown());
                break;
        }
    });
}

/** The screen, mode and boxes stay the same after a page reload. */
function restoreSettings(state: EditorState, area: StageArea): void {
    let settings: EditorSettings = {};
    try {
        settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}");
    } catch(e) {
        // Broken settings: start with the defaults.
    }
    const preset = SCREEN_PRESETS.find((item) => item.name === settings.preset);
    if(preset)area.setPreset(preset);
    if(settings.mode === "select" || settings.mode === "play")state.setMode(settings.mode);
    state.setAllBoxesShown(!!settings.allBoxes);
}

function storeSettings(state: EditorState, area: StageArea): void {
    const settings: EditorSettings = {
        preset: area.getPreset().name,
        mode: state.getMode(),
        allBoxes: state.areAllBoxesShown()
    };
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch(e) {
        // Storage can be unavailable (private mode); settings just won't be kept.
    }
}
