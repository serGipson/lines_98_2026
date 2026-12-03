/**
 * UI editor, step 2: look at the UI built from data (buildUi) on different screens.
 * Dev only: open the game with ?editor (http://localhost:8000/?editor).
 */
import "./editor.css";
import { stage } from "../view/stage";
import { onUiTreesChange } from "../view/ui/layout/buildUi";
import { EditorState } from "./EditorState";
import { InspectorPanel } from "./InspectorPanel";
import { Overlay } from "./Overlay";
import { StageArea } from "./StageArea";
import { Toolbar } from "./Toolbar";
import { TreePanel } from "./TreePanel";

export async function startEditor(): Promise<void> {
    const state: EditorState = new EditorState(),
        area: StageArea = new StageArea(),
        toolbar: Toolbar = new Toolbar(state, area),
        treePanel: TreePanel = new TreePanel(state),
        inspector: InspectorPanel = new InspectorPanel(state),
        root: HTMLDivElement = document.createElement("div");

    root.className = "ui-editor";
    root.append(toolbar.element, treePanel.element, area.element, inspector.element);
    document.body.append(root);
    document.body.classList.add("ui-editor-active");

    onUiTreesChange(() => {
        state.dropDestroyed();
        treePanel.render();
    });
    initShortcuts(state);

    // The game creates the renderer; the editor only waits for it.
    await stage.whenReady();
    area.attach();
    const overlay: Overlay = new Overlay(state, area);

    const frame = (): void => {
        overlay.update();
        inspector.update();
        toolbar.update();
        requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
}

function initShortcuts(state: EditorState): void {
    window.addEventListener("keydown", (event: KeyboardEvent) => {
        if(event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)return;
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
