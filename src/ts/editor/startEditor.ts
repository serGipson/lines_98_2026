/**
 * UI editor: look at and change the UI built from data (buildUi) on different screens,
 * then save it back to src/ts/view/layouts/*.json; make new layout files there too.
 * Dev only: open http://localhost:8000/editor.html (or the game with ?editor, which goes there).
 * The editor runs inside the game's frame and puts its panels into that page (editorHost.ts).
 */
import type { Container } from "pixi.js";
import { Size } from "../interfaces";
import { stage } from "../view/stage";
import { getBuiltUiTrees, onUiTreesChange, UiTree } from "../ui/buildUi";
import { AddedElement, EditorDocuments } from "./EditorDocuments";
import { EditorElement, EditorMode, EditorState } from "./EditorState";
import { getShellRoot, isInsideEditorShell, isTypingTarget, listenOnHost, own, removeOwnedElements } from "./editorHost";
import { InspectorPanel } from "./InspectorPanel";
import { createEmptyLayout, loadLayout, rememberLayout } from "./layoutFiles";
import { Overlay } from "./Overlay";
import { PreviewLayer } from "./PreviewLayer";
import type { UiNodeData } from "../ui/uiData";
import { SCREEN_PRESETS } from "./screenPresets";
import { StageArea } from "./StageArea";
import { Toolbar } from "./Toolbar";
import { TreePanel } from "./TreePanel";

const SETTINGS_KEY: string = "lines98-ui-editor";

interface EditorSettings {
    preset?: string;
    /** The window size made with the handles in "Fit the area". */
    fitSize?: Size;
    mode?: EditorMode;
    allBoxes?: boolean;
}

/** What the panels and the keyboard can do with the selection. */
interface EditorActions {
    add(type: string): void;
    addPreset(name: string): void;
    duplicate(): void;
    remove(): void;
    move(step: -1 | 1): void;
    undo(): void;
    redo(): void;
    save(): void;
    report(message: string, isError: boolean): void;
    createFile(name: string): void;
    openFile(name: string): void;
    getPreviewTree(): UiTree | null;
    closePreview(): void;
}

export async function startEditor(): Promise<void> {
    if(!isInsideEditorShell())throw new Error("UI editor: open editor.html, it runs the game in its frame");
    // An editor that ran in this frame before (Vite reloaded it) may have left its panels.
    removeOwnedElements();

    const state: EditorState = new EditorState(),
        documents: EditorDocuments = new EditorDocuments(),
        area: StageArea = new StageArea(),
        root: HTMLElement = getShellRoot(),
        preview: PreviewLayer = new PreviewLayer();

    let toolbar: Toolbar | null = null;
    const actions: EditorActions = createActions(state, documents, preview, () => toolbar);

    const treePanel: TreePanel = new TreePanel(state, documents, actions),
        inspector: InspectorPanel = new InspectorPanel(state, documents, actions);

    restoreSettings(state, area);
    toolbar = new Toolbar(state, area, documents, () => {
        // A value still being typed counts.
        inspector.commitActiveField();
        return documents.saveAll();
    });

    // The area with the game's frame is the shell's own; the panels go around it.
    root.append(own(toolbar.element), own(treePanel.element), own(inspector.element));

    onUiTreesChange(() => {
        state.dropUnreachable();
        treePanel.render();
    });
    // Undo can take the selected element out of the tree.
    documents.onChange(() => state.dropUnreachable());

    let selectedView: Container | undefined;
    state.onChange(() => {
        storeSettings(state, area);
        // Edits of another element never merge with the previous ones into one undo step.
        if(state.getSelected()?.view !== selectedView) {
            selectedView = state.getSelected()?.view;
            documents.history.breakMerge();
        }
    });
    initShortcuts(state, actions);

    // The game creates the renderer; the editor only waits for it.
    await stage.whenReady();
    area.attach();
    area.onViewportChange(() => storeSettings(state, area));
    // While a file is shown over the game, clicks pick from it only.
    const overlay: Overlay = new Overlay(state, area, () => {
        const tree: UiTree | null = preview.getTree();
        return tree ? [tree] : getBuiltUiTrees();
    });

    const frame = (): void => {
        overlay.update();
        inspector.update();
        toolbar?.update();
        requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
}

function createActions(
    state: EditorState,
    documents: EditorDocuments,
    preview: PreviewLayer,
    getToolbar: () => Toolbar | null
): EditorActions {
    const report = (message: string, isError: boolean): void => getToolbar()?.report(message, isError);

    /** Runs an edit; a refused one (an id in use, the root...) shows its reason instead of failing. */
    const attempt = (edit: () => void): void => {
        try {
            edit();
        } catch(error) {
            report((error as Error).message, true);
        }
    };

    const select = (added: AddedElement | null): void => {
        const view: Container | undefined = added ? added.tree.findView(added.data) : undefined;
        if(added && view)state.setSelected({ tree: added.tree, view });
    };

    const withSelected = (edit: (selected: EditorElement) => void) => (): void => {
        const selected: EditorElement | null = state.getSelected();
        if(selected)attempt(() => edit(selected));
    };

    /** Shows a file over the game and selects its root, so "+ Add" puts elements into it. */
    const show = (name: string, data: UiNodeData): void => {
        const tree: UiTree = preview.open(name, data);
        state.setSelected({ tree, view: tree.root });
    };

    return {
        createFile: (name) => attempt(() => {
            const data: UiNodeData = createEmptyLayout();
            rememberLayout(name, data);
            documents.createFile(name, data);
            show(name, data);
            report(`New ${name}.json: add elements, then Save creates the file`, false);
        }),
        openFile: (name) => {
            loadLayout(name)
                .then((data) => attempt(() => show(name, data)))
                .catch((error: Error) => report(error.message, true));
        },
        getPreviewTree: () => preview.getTree(),
        closePreview: () => preview.close(),
        add: (type) => attempt(() => select(documents.addElement(state.getSelected(), type))),
        addPreset: (name) => attempt(() => select(documents.addPresetElement(state.getSelected(), name))),
        duplicate: withSelected((selected) => select(documents.duplicateElement(selected))),
        remove: withSelected((selected) => {
            documents.removeElement(selected);
            state.setSelected(null);
        }),
        move: (step) => withSelected((selected) => documents.moveElementBy(selected, step))(),
        undo: () => getToolbar()?.undo(),
        redo: () => getToolbar()?.redo(),
        save: () => void getToolbar()?.save(),
        report
    };
}

/** Keys work wherever the focus is: in the panels (the shell page) or in the game's frame. */
function initShortcuts(state: EditorState, actions: EditorActions): void {
    const onKeyDown = (event: KeyboardEvent): void => {
        const key: string = event.key.toLowerCase(),
            command: boolean = event.ctrlKey || event.metaKey,
            typing: boolean = isTypingTarget(event.target);

        if(command && key === "s") {
            event.preventDefault();
            actions.save();
            return;
        }
        // Inside a field the keys keep their usual meaning (text undo, deleting characters...).
        if(typing)return;

        if(command && (key === "z" || key === "y")) {
            event.preventDefault();
            if(key === "y" || event.shiftKey)actions.redo();
            else actions.undo();
            return;
        }
        if(command && key === "d") {
            event.preventDefault();
            actions.duplicate();
            return;
        }
        if(event.altKey && (key === "arrowup" || key === "arrowdown")) {
            event.preventDefault();
            actions.move(key === "arrowup" ? -1 : 1);
            return;
        }
        if(command || event.altKey)return;

        switch(key) {
            case "delete":
            case "backspace":
                event.preventDefault();
                actions.remove();
                break;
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
    };
    window.addEventListener("keydown", onKeyDown);
    listenOnHost("keydown", onKeyDown);
}

/** The screen (and the size made with the handles), mode and boxes stay the same after a page reload. */
function restoreSettings(state: EditorState, area: StageArea): void {
    let settings: EditorSettings = {};
    try {
        settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}");
    } catch(e) {
        // Broken settings: start with the defaults.
    }
    const preset = SCREEN_PRESETS.find((item) => item.name === settings.preset);
    if(preset)area.setPreset(preset);
    const fitSize: Size | undefined = settings.fitSize;
    if(!area.getPreset().size && fitSize && Number.isFinite(fitSize.width) && Number.isFinite(fitSize.height)) {
        area.setFitSize(fitSize);
    }
    if(settings.mode === "select" || settings.mode === "play")state.setMode(settings.mode);
    state.setAllBoxesShown(!!settings.allBoxes);
}

function storeSettings(state: EditorState, area: StageArea): void {
    const settings: EditorSettings = {
        preset: area.getPreset().name,
        fitSize: area.getFitSize() ?? undefined,
        mode: state.getMode(),
        allBoxes: state.areAllBoxesShown()
    };
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch(e) {
        // Storage can be unavailable (private mode); settings just won't be kept.
    }
}
