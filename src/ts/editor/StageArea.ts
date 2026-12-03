import { Size } from "../interfaces";
import { stage } from "../view/stage";
import type { Box } from "./layoutBox";
import { ScreenPreset, SCREEN_PRESETS } from "./screenPresets";

/** Space kept around the canvas inside the area. */
const AREA_PADDING: number = 24;

/**
 * The middle of the editor: holds the game canvas, makes the game adapt to the chosen
 * screen preset and zooms the canvas out when that screen is bigger than the area.
 */
export class StageArea {
    readonly element: HTMLDivElement = document.createElement("div");
    private preset: ScreenPreset = SCREEN_PRESETS[0];
    private zoom: number = 1;
    private attached: boolean = false;
    private readonly presetListeners: Set<() => void> = new Set();

    constructor() {
        this.element.className = "ui-editor-stage";
    }

    /** Moves the game into the area and makes it adapt to the area instead of the window. */
    public attach(): void {
        this.attached = true;
        const gameDiv: HTMLElement | null = document.getElementById("gameDiv");
        if(gameDiv) {
            gameDiv.classList.add("ui-editor-game");
            this.element.appendChild(gameDiv);
        }
        stage.setViewportSource(() => this.getViewport());
        new ResizeObserver(() => this.update()).observe(this.element);
        this.update();
    }

    public getPreset(): ScreenPreset {
        return this.preset;
    }

    public setPreset(preset: ScreenPreset): void {
        this.preset = preset;
        this.update();
        this.presetListeners.forEach((listener) => listener());
    }

    public onPresetChange(listener: () => void): void {
        this.presetListeners.add(listener);
    }

    public getZoom(): number {
        return this.zoom;
    }

    /** The screen size the game adapts to. */
    public getViewport(): Size {
        return this.preset.size ?? {
            width: Math.max(this.element.clientWidth - AREA_PADDING * 2, 2),
            height: Math.max(this.element.clientHeight - AREA_PADDING * 2, 2)
        };
    }

    public update(): void {
        if(!this.attached)return;
        stage.checkDisplaySize();

        const availableWidth: number = this.element.clientWidth - AREA_PADDING * 2,
            availableHeight: number = this.element.clientHeight - AREA_PADDING * 2;
        this.zoom = Math.min(1, availableWidth / stage.getWidth(), availableHeight / stage.getHeight());

        const gameDiv: HTMLElement | null = document.getElementById("gameDiv");
        if(gameDiv)gameDiv.style.transform = `translate(-50%, -50%) scale(${this.zoom})`;
    }

    /** A box of the stage in page pixels (what the user sees, zoom included). */
    public stageToPage(box: Box): Box | null {
        const canvas: HTMLCanvasElement | null = stage.getCanvas();
        if(!canvas)return null;
        const rect: DOMRect = canvas.getBoundingClientRect(),
            scale: number = rect.width / stage.getWidth();
        return {
            x: rect.left + box.x * scale,
            y: rect.top + box.y * scale,
            width: box.width * scale,
            height: box.height * scale
        };
    }

    /** A page point in stage coordinates. */
    public pageToStage(pageX: number, pageY: number): { x: number, y: number } | null {
        const canvas: HTMLCanvasElement | null = stage.getCanvas();
        if(!canvas)return null;
        const rect: DOMRect = canvas.getBoundingClientRect(),
            scale: number = rect.width / stage.getWidth();
        return {
            x: (pageX - rect.left) / scale,
            y: (pageY - rect.top) / scale
        };
    }

    public getCanvasRect(): DOMRect | null {
        return stage.getCanvas()?.getBoundingClientRect() ?? null;
    }
}
