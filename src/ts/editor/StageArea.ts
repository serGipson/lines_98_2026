import { Size } from "../interfaces";
import { stage } from "../view/stage";
import type { ComponentWorkspace } from "./ComponentWorkspace";
import { createElement, getGameFrame, getShellRoot, hostDocument, observeHostSize, own } from "./editorHost";
import type { Box } from "./layoutBox";
import { ScreenPreset, SCREEN_PRESETS } from "./screenPresets";

/** Space kept around the game's window inside the area. */
const AREA_PADDING: number = 24;
/** The smallest window the handles make. */
const MIN_WINDOW_SIZE: number = 160;

type HandleSide = "right" | "bottom" | "corner";

/** What the handles resize: the game's window, or the area of a component shown alone. */
interface ResizeTarget {
    /** For the handles' tooltips. */
    name: string;
    /** "Double click ..." in the tooltips. */
    resetHint: string;
    getSize(): Size;
    setSize(size: Size): void;
    reset(): void;
    /** Where it is on the page; null when it can't be shown. */
    getPageBox(): Box | null;
}

interface Resizing {
    target: ResizeTarget;
    side: HandleSide;
    pointerX: number;
    pointerY: number;
    size: Size;
    /** Page pixels per pixel of the target. */
    scale: number;
}

/**
 * The middle of the editor: the frame the game runs in, sized like the chosen screen
 * (a real window of that size for the game) and zoomed out when it is bigger than the area.
 *
 * Three kinds of coordinates: the page (the shell, what the panels and boxes use), the frame
 * (the game's window, before the zoom) and the stage (PixiJS, inside the game's canvas).
 *
 * The handles on the right and bottom edges resize like a browser window: in "Fit the area" the
 * game's window, while a component is shown alone its area (the frame then fills the area).
 */
export class StageArea {
    /** The shell's area around the frame (editor.html builds it). */
    readonly element: HTMLElement;
    private readonly frame: HTMLIFrameElement = getGameFrame();
    private preset: ScreenPreset = SCREEN_PRESETS[0];
    private zoom: number = 1;
    private attached: boolean = false;
    private readonly viewportListeners: Set<() => void> = new Set();
    /** The window size made with the handles in "Fit the area"; null fills the area. */
    private fitSize: Size | null = null;
    /** The component shown alone, if any: the frame fills the area and the handles resize the component's area. */
    private workspace: ComponentWorkspace | null = null;
    private readonly handles: Map<HandleSide, HTMLDivElement> = new Map();
    /** Shows the size while a handle is dragged. */
    private readonly sizeLabel: HTMLDivElement = createElement("div");
    private resizing: Resizing | null = null;

    private readonly windowTarget: ResizeTarget = {
        name: "the window",
        resetHint: "double click fills the area again",
        getSize: () => this.getViewport(),
        setSize: (size) => this.fitSize = this.clampToArea(size),
        reset: () => this.setFitSize(null),
        getPageBox: () => {
            const rect: DOMRect = this.frame.getBoundingClientRect();
            return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
        }
    };

    private readonly componentTarget: ResizeTarget = {
        name: "the component's area",
        resetHint: "double click goes back to the default size",
        // As shown (no bigger than the canvas), so the edge starts under the cursor.
        getSize: () => {
            const box: Box | undefined = this.workspace?.getAreaBox();
            return box ? { width: box.width, height: box.height } : { width: 0, height: 0 };
        },
        setSize: (size) => this.workspace?.setAreaSize(size),
        reset: () => {
            this.workspace?.resetAreaSize();
            this.notifyViewport();
        },
        getPageBox: () => this.workspace ? this.stageToPage(this.workspace.getAreaBox()) : null
    };

    constructor() {
        const area: HTMLElement | null = getShellRoot().querySelector(".ui-editor-stage");
        if(!area)throw new Error("UI editor: the shell page has no .ui-editor-stage");
        this.element = area;
        this.createHandles();
    }

    /** Starts sizing the frame; the game adapts to its window by itself. */
    public attach(): void {
        this.attached = true;
        observeHostSize(this.element, () => this.update());
        this.update();
        this.frame.style.visibility = "visible";
    }

    /**
     * The handles live in the page's body, next to the overlay that catches clicks on the canvas
     * (Overlay): inside the shell's root (a stacking context of its own) they would be under it,
     * and a component's area has its handles over the canvas.
     */
    private createHandles(): void {
        (["right", "bottom", "corner"] as Array<HandleSide>).forEach((side) => {
            const handle: HTMLDivElement = createElement("div");
            handle.className = `ui-editor-resize-handle is-${side}`;
            handle.addEventListener("pointerdown", (event: PointerEvent) => this.startResize(side, handle, event));
            handle.addEventListener("pointermove", (event: PointerEvent) => this.moveResize(event));
            handle.addEventListener("pointerup", (event: PointerEvent) => this.endResize(handle, event));
            handle.addEventListener("pointercancel", (event: PointerEvent) => this.endResize(handle, event));
            handle.addEventListener("dblclick", () => this.getResizeTarget()?.reset());
            this.handles.set(side, handle);
            hostDocument.body.append(own(handle));
        });
        this.sizeLabel.className = "ui-editor-size-label";
        hostDocument.body.append(own(this.sizeLabel));
    }

    /** What the handles resize now; null when there is nothing to resize (a fixed preset). */
    private getResizeTarget(): ResizeTarget | null {
        if(this.workspace)return this.componentTarget;
        return this.preset.size ? null : this.windowTarget;
    }

    private startResize(side: HandleSide, handle: HTMLElement, event: PointerEvent): void {
        const target: ResizeTarget | null = this.getResizeTarget(),
            box: Box | null = target?.getPageBox() ?? null;
        if(event.button > 0 || !target || !box)return;
        event.preventDefault();
        handle.setPointerCapture(event.pointerId);
        const size: Size = target.getSize();
        this.resizing = {
            target,
            side,
            pointerX: event.clientX,
            pointerY: event.clientY,
            size,
            scale: size.width > 0 ? box.width / size.width : 1
        };
        // The frame would take the pointer moves that go over it.
        this.element.classList.add("is-resizing");
        this.handles.forEach((other) => other.classList.add("is-resizing"));
        this.updateHandles();
    }

    private moveResize(event: PointerEvent): void {
        const resizing: Resizing | null = this.resizing;
        if(!resizing)return;
        // The box stays centered, so an edge moves half as much as the size changes.
        const deltaX: number = (event.clientX - resizing.pointerX) * 2 / resizing.scale,
            deltaY: number = (event.clientY - resizing.pointerY) * 2 / resizing.scale;
        resizing.target.setSize({
            width: resizing.side === "bottom" ? resizing.size.width : resizing.size.width + deltaX,
            height: resizing.side === "right" ? resizing.size.height : resizing.size.height + deltaY
        });
        this.update();
    }

    private endResize(handle: HTMLElement, event: PointerEvent): void {
        if(!this.resizing)return;
        if(handle.hasPointerCapture(event.pointerId))handle.releasePointerCapture(event.pointerId);
        this.resizing = null;
        this.element.classList.remove("is-resizing");
        this.handles.forEach((other) => other.classList.remove("is-resizing"));
        this.update();
        this.notifyViewport();
    }

    /** The size made with the handles; null when the window fills the area. */
    public getFitSize(): Size | null {
        return this.fitSize;
    }

    public setFitSize(size: Size | null): void {
        this.fitSize = size ? { width: Math.round(size.width), height: Math.round(size.height) } : null;
        this.update();
        this.notifyViewport();
    }

    /** Shows a component alone (null: the game again); the frame fills the area meanwhile. */
    public setWorkspace(workspace: ComponentWorkspace | null): void {
        this.workspace = workspace;
        this.update();
    }

    /** The area of the component shown alone (the toolbar's fields). */
    public setComponentAreaSize(size: Size): void {
        this.workspace?.setAreaSize(size);
        this.updateHandles();
        this.notifyViewport();
    }

    private getAvailableSize(): Size {
        return {
            width: Math.max(Math.floor(this.element.clientWidth - AREA_PADDING * 2), 2),
            height: Math.max(Math.floor(this.element.clientHeight - AREA_PADDING * 2), 2)
        };
    }

    /** Between the smallest window and the whole area. */
    private clampToArea(size: Size): Size {
        const available: Size = this.getAvailableSize(),
            clamp = (value: number, max: number): number => Math.round(Math.max(Math.min(MIN_WINDOW_SIZE, max), Math.min(value, max)));
        return { width: clamp(size.width, available.width), height: clamp(size.height, available.height) };
    }

    public getPreset(): ScreenPreset {
        return this.preset;
    }

    /** Choosing "Fit the area" fills the area again. */
    public setPreset(preset: ScreenPreset): void {
        this.preset = preset;
        if(!preset.size)this.fitSize = null;
        this.update();
        this.notifyViewport();
    }

    /** After a preset is chosen or a handle is let go (to keep the settings). */
    public onViewportChange(listener: () => void): void {
        this.viewportListeners.add(listener);
    }

    private notifyViewport(): void {
        this.viewportListeners.forEach((listener) => listener());
    }

    public getZoom(): number {
        return this.zoom;
    }

    /**
     * The size of the game's window: the whole area while a component is shown alone; otherwise
     * the preset's, for "Fit the area" the one made with the handles (smaller when the area has
     * shrunk since) or the whole area.
     */
    public getViewport(): Size {
        if(this.workspace)return this.getAvailableSize();
        if(this.preset.size)return this.preset.size;
        return this.fitSize ? this.clampToArea(this.fitSize) : this.getAvailableSize();
    }

    public update(): void {
        if(!this.attached)return;
        const viewport: Size = this.getViewport(),
            availableWidth: number = this.element.clientWidth - AREA_PADDING * 2,
            availableHeight: number = this.element.clientHeight - AREA_PADDING * 2;
        this.zoom = Math.max(.05, Math.min(1, availableWidth / viewport.width, availableHeight / viewport.height));

        // The game hears its window's resize event and lays itself out again.
        this.frame.style.width = `${viewport.width}px`;
        this.frame.style.height = `${viewport.height}px`;
        this.frame.style.transform = `translate(-50%, -50%) scale(${this.zoom})`;
        this.updateHandles();
    }

    /**
     * Puts the handles on the edges of what they resize. Called every frame too: the component's
     * area moves when the game's window has laid itself out again.
     */
    public updateHandles(): void {
        const target: ResizeTarget | null = this.getResizeTarget(),
            box: Box | null = target?.getPageBox() ?? null;
        this.handles.forEach((handle, side) => {
            handle.style.display = box ? "block" : "none";
            if(!box || !target)return;
            // Page coordinates: the handles are fixed in the page's body.
            const left: number = box.x,
                top: number = box.y,
                right: number = left + box.width,
                bottom: number = top + box.height,
                title: string = side === "right" ? "width" : side === "bottom" ? "height" : "size";
            handle.title = `Drag to change the ${title} of ${target.name}; ${target.resetHint}`;
            setStyle(handle, "left", `${side === "bottom" ? left : right}px`);
            setStyle(handle, "top", `${side === "right" ? top : bottom}px`);
            setStyle(handle, "width", side === "bottom" ? `${box.width}px` : "");
            setStyle(handle, "height", side === "right" ? `${box.height}px` : "");
        });

        const shown: boolean = !!this.resizing && !!box && !!target;
        this.sizeLabel.style.display = shown ? "block" : "none";
        if(!shown || !box || !target)return;
        const size: Size = target.getSize();
        this.sizeLabel.textContent = `${size.width} × ${size.height}`;
        this.sizeLabel.style.left = `${box.x + box.width * .5}px`;
        this.sizeLabel.style.top = `${box.y + box.height + 14}px`;
    }

    /** A box of the stage in page pixels (what the user sees, zoom included). */
    public stageToPage(box: Box): Box | null {
        const canvas: DOMRect | null = this.getCanvasFrameRect(),
            frame: DOMRect = this.frame.getBoundingClientRect();
        if(!canvas)return null;
        const frameScale: number = this.getFrameScale(frame),
            canvasScale: number = canvas.width / stage.getWidth();
        return {
            x: frame.left + (canvas.left + box.x * canvasScale) * frameScale,
            y: frame.top + (canvas.top + box.y * canvasScale) * frameScale,
            width: box.width * canvasScale * frameScale,
            height: box.height * canvasScale * frameScale
        };
    }

    /** A page point in stage coordinates. */
    public pageToStage(pageX: number, pageY: number): { x: number, y: number } | null {
        const canvas: DOMRect | null = this.getCanvasFrameRect(),
            frame: DOMRect = this.frame.getBoundingClientRect();
        if(!canvas)return null;
        const frameScale: number = this.getFrameScale(frame),
            canvasScale: number = canvas.width / stage.getWidth();
        return {
            x: ((pageX - frame.left) / frameScale - canvas.left) / canvasScale,
            y: ((pageY - frame.top) / frameScale - canvas.top) / canvasScale
        };
    }

    /** The canvas in page pixels. */
    public getCanvasRect(): Box | null {
        return this.stageToPage({ x: 0, y: 0, width: stage.getWidth(), height: stage.getHeight() });
    }

    /** The canvas inside the game's window (frame pixels). */
    private getCanvasFrameRect(): DOMRect | null {
        return stage.getCanvas()?.getBoundingClientRect() ?? null;
    }

    /** Page pixels per pixel of the game's window: the zoom as the browser applied it. */
    private getFrameScale(frame: DOMRect): number {
        return this.frame.offsetWidth > 0 ? frame.width / this.frame.offsetWidth : this.zoom;
    }
}

/** Writes a style only when it changes (the handles are placed every frame). */
function setStyle(element: HTMLElement, name: "left" | "top" | "width" | "height", value: string): void {
    if(element.style[name] !== value)element.style[name] = value;
}
