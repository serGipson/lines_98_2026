import type { Container } from "pixi.js";
import type { UiTree } from "../view/ui/layout/buildUi";

/** "select": clicks pick elements; "play": clicks go to the game. */
export type EditorMode = "select" | "play";

/** An element of a built UI tree. */
export interface EditorElement {
    tree: UiTree;
    view: Container;
}

function isReachable(element: EditorElement): boolean {
    return !element.tree.isDestroyed() && element.tree.contains(element.view);
}

export function isSameElement(first: EditorElement | null, second: EditorElement | null): boolean {
    return first?.view === second?.view;
}

/** What the editor shows right now; panels subscribe to its changes. */
export class EditorState {
    private mode: EditorMode = "select";
    private allBoxesShown: boolean = false;
    private hovered: EditorElement | null = null;
    private selected: EditorElement | null = null;
    private readonly listeners: Set<() => void> = new Set();

    public getMode(): EditorMode {
        return this.mode;
    }

    public setMode(mode: EditorMode): void {
        if(this.mode === mode)return;
        this.mode = mode;
        if(mode === "play")this.hovered = null;
        this.notify();
    }

    public areAllBoxesShown(): boolean {
        return this.allBoxesShown;
    }

    public setAllBoxesShown(shown: boolean): void {
        if(this.allBoxesShown === shown)return;
        this.allBoxesShown = shown;
        this.notify();
    }

    public getHovered(): EditorElement | null {
        return this.hovered;
    }

    public setHovered(element: EditorElement | null): void {
        if(isSameElement(this.hovered, element))return;
        this.hovered = element;
        this.notify();
    }

    public getSelected(): EditorElement | null {
        return this.selected;
    }

    public setSelected(element: EditorElement | null): void {
        if(isSameElement(this.selected, element))return;
        this.selected = element;
        this.notify();
    }

    /** Forgets elements that are gone: their tree was destroyed or they were taken out of it. */
    public dropUnreachable(): void {
        let changed: boolean = false;
        if(this.hovered && !isReachable(this.hovered)) {
            this.hovered = null;
            changed = true;
        }
        if(this.selected && !isReachable(this.selected)) {
            this.selected = null;
            changed = true;
        }
        if(changed)this.notify();
    }

    public onChange(listener: () => void): void {
        this.listeners.add(listener);
    }

    private notify(): void {
        this.listeners.forEach((listener) => listener());
    }
}
