/**
 * The UI editor runs inside the game's frame (same modules, same PixiJS objects), while its
 * panels live in the page around that frame: editor.html (shell.ts). This module is the way
 * from the frame to that page: create elements there, listen to it, clean up after a reload.
 *
 * A reload of the frame (Vite reloads it after a code change) starts a new editor; the panels
 * and listeners of the old one are taken away when its page goes (pagehide).
 */

/** The shell page around the game's frame. */
export const hostWindow: Window = window.parent;
export const hostDocument: Document = hostWindow.document;

const OWNED_ATTRIBUTE: string = "data-ui-editor-owned";
const disposers: Array<() => void> = [];

/** True when the page runs inside the editor's shell (editor.html), not as the game alone. */
export function isInsideEditorShell(): boolean {
    return window.parent !== window && !!hostDocument.querySelector(".ui-editor");
}

/** An element of the shell page (an element of the frame's document would belong to the game's page). */
export function createElement<K extends keyof HTMLElementTagNameMap>(tag: K): HTMLElementTagNameMap[K] {
    return hostDocument.createElement(tag);
}

/** `new Option()` of the shell page. */
export function createOption(text: string, value: string = text): HTMLOptionElement {
    const option: HTMLOptionElement = createElement("option");
    option.text = text;
    option.value = value;
    return option;
}

/** The root of the shell's layout: the panels go into its grid. */
export function getShellRoot(): HTMLElement {
    const root: HTMLElement | null = hostDocument.querySelector(".ui-editor");
    if(!root)throw new Error("UI editor: the shell page (editor.html) has no .ui-editor root");
    return root;
}

/** The frame the game runs in, an element of the shell page. */
export function getGameFrame(): HTMLIFrameElement {
    const frame: Element | null = window.frameElement;
    if(!frame)throw new Error("UI editor: the game isn't in the editor's frame");
    return frame as HTMLIFrameElement;
}

/** Marks an element this editor put into the shell page, so a reloaded editor takes it away. */
export function own<T extends Element>(element: T): T {
    element.setAttribute(OWNED_ATTRIBUTE, "");
    return element;
}

/** Listens to the shell's window until this frame's page goes. */
export function listenOnHost<K extends keyof WindowEventMap>(
    type: K,
    listener: (event: WindowEventMap[K]) => void
): void {
    hostWindow.addEventListener(type, listener as EventListener);
    onDispose(() => hostWindow.removeEventListener(type, listener as EventListener));
}

/** Watches the size of a shell element (with the shell's own observer) until this frame's page goes. */
export function observeHostSize(element: Element, callback: () => void): void {
    const Observer: typeof ResizeObserver = (hostWindow as Window & typeof globalThis).ResizeObserver,
        observer: ResizeObserver = new Observer(() => callback());
    observer.observe(element);
    onDispose(() => observer.disconnect());
}

export function onDispose(disposer: () => void): void {
    disposers.push(disposer);
}

/** True for the fields of the shell's panels, where keys type text. */
export function isTypingTarget(target: EventTarget | null): boolean {
    const tag: string | undefined = (target as Element | null)?.tagName;
    return tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA";
}

/** Takes away what an editor that ran in this frame before left in the shell. */
export function removeOwnedElements(): void {
    hostDocument.querySelectorAll(`[${OWNED_ATTRIBUTE}]`).forEach((element) => element.remove());
}

window.addEventListener("pagehide", () => {
    disposers.splice(0).forEach((dispose) => dispose());
    removeOwnedElements();
});
