import { Size } from "../interfaces";
import { stage } from "../view/stage";
import { createElement, getGameFrame, getShellRoot, observeHostSize, own } from "./editorHost";
import type { Box } from "./layoutBox";
import { ScreenPreset, SCREEN_PRESETS } from "./screenPresets";

/** Space kept around the game's window inside the area. */
const AREA_PADDING: number = 24;
/** The smallest window the handles make. */
const MIN_WINDOW_SIZE: number = 160;

type HandleSide = "right" | "bottom" | "corner";

interface Resizing {
    side: HandleSide;
    pointerX: number;
    pointerY: number;
    size: Size;
}

/**
 * The middle of the editor: the frame the game runs in, sized like the chosen screen
 * (a real window of that size for the game) and zoomed out when it is bigger than the area.
 *
 * Three kinds of coordinates: the page (the shell, what the panels and boxes use), the frame
 * (the game's window, before the zoom) and the stage (PixiJS, inside the game's canvas).
 *
 * In "Fit the area" the window can be resized with the handles on its right and bottom edges
 * (like a browser window); a double click on a handle fills the area again.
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
    private readonly handles: Map<HandleSide, HTMLDivElement> = new Map();
    /** Shows the size while a handle is dragged. */
    private readonly sizeLabel: HTMLDivElement = createElement("div");
    private resizing: Resizing | null = null;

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

    private createHandles(): void {
        const sides: Array<[HandleSide, string]> = [
            ["right", "Drag to change the window's width"],
            ["bottom", "Drag to change the window's height"],
            ["corner", "Drag to change the window's size"]
        ];
        sides.forEach(([side, hint]) => {
            const handle: HTMLDivElement = createElement("div");
            handle.className = `ui-editor-resize-handle is-${side}`;
            handle.title = `${hint}; double click fills the area again`;
            handle.addEventListener("pointerdown", (event: PointerEvent) => this.startResize(side, handle, event));
            handle.addEventListener("pointermove", (event: PointerEvent) => this.moveResize(event));
            handle.addEventListener("pointerup", (event: PointerEvent) => this.endResize(handle, event));
            handle.addEventListener("pointercancel", (event: PointerEvent) => this.endResize(handle, event));
            handle.addEventListener("dblclick", () => this.setFitSize(null));
            this.handles.set(side, handle);
            this.element.append(own(handle));
        });
        this.sizeLabel.className = "ui-editor-size-label";
        this.element.append(own(this.sizeLabel));
    }

    private startResize(side: HandleSide, handle: HTMLElement, event: PointerEvent): void {
        if(event.button > 0)return;
        event.preventDefault();
        handle.setPointerCapture(event.pointerId);
        this.resizing = { side, pointerX: event.clientX, pointerY: event.clientY, size: this.getViewport() };
        // The frame would take the pointer moves that go over it.
        this.element.classList.add("is-resizing");
        this.update();
    }

    private moveResize(event: PointerEvent): void {
        const resizing: Resizing | null = this.resizing;
        if(!resizing)return;
        // The window stays centered, so an edge moves half as much as the size changes.
        const width: number = resizing.side === "bottom"
                ? resizing.size.width
                : resizing.size.width + (event.clientX - resizing.pointerX) * 2,
            height: number = resizing.side === "right"
                ? resizing.size.height
                : resizing.size.height + (event.clientY - resizing.pointerY) * 2;
        this.fitSize = this.clampToArea({ width, height });
        this.update();
    }

    private endResize(handle: HTMLElement, event: PointerEvent): void {
        if(!this.resizing)return;
        if(handle.hasPointerCapture(event.pointerId))handle.releasePointerCapture(event.pointerId);
        this.resizing = null;
        this.element.classList.remove("is-resizing");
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
     * The size of the game's window: the preset's; for "Fit the area" the one made with the
     * handles (smaller when the area has shrunk since) or the whole area.
     */
    public getViewport(): Size {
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
        this.placeHandles(viewport);
    }

    /** The handles along the right and bottom edges of the window, in "Fit the area" only. */
    private placeHandles(viewport: Size): void {
        const shown: boolean = !this.preset.size,
            centerX: number = this.element.clientWidth * .5,
            centerY: number = this.element.clientHeight * .5,
            right: number = centerX + viewport.width * this.zoom * .5,
            bottom: number = centerY + viewport.height * this.zoom * .5,
            left: number = centerX - viewport.width * this.zoom * .5,
            top: number = centerY - viewport.height * this.zoom * .5;
        this.handles.forEach((handle, side) => {
            handle.style.display = shown ? "block" : "none";
            if(!shown)return;
            handle.style.left = `${side === "bottom" ? left : right}px`;
            handle.style.top = `${side === "right" ? top : bottom}px`;
            handle.style.width = side === "bottom" ? `${right - left}px` : "";
            handle.style.height = side === "right" ? `${bottom - top}px` : "";
        });

        this.sizeLabel.style.display = this.resizing ? "block" : "none";
        if(!this.resizing)return;
        this.sizeLabel.textContent = `${viewport.width} × ${viewport.height}`;
        this.sizeLabel.style.left = `${centerX}px`;
        this.sizeLabel.style.top = `${bottom + 14}px`;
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
