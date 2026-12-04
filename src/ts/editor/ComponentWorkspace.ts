import { Container, Graphics, Rectangle, Texture, TilingSprite } from "pixi.js";
import { events } from "../logic/events";
import { Size } from "../interfaces";
import { buildUi, UiTree } from "../ui/buildUi";
import type { UiNodeData } from "../ui/uiData";
import { getUiPreset, UiPresetData } from "../ui/uiPresets";
import { RESIZE_EVENT, stage } from "../view/stage";
import { presetDocumentName } from "./EditorDocuments";
import type { Box } from "./layoutBox";

const DEFAULT_AREA_SIZE: Size = { width: 360, height: 240 };
const MIN_AREA_SIZE: number = 40;
const MAX_AREA_SIZE: number = 4096;
const CHECKER_CELL: number = 12;

/**
 * Shows one component alone instead of the game: inside an area of a chosen size (roughly the
 * box it gets in a screen) on a checkerboard. Its tree is built from the component's own data,
 * so editing the tree edits the component (the document "presets/<name>"), and every element
 * made from it changes too.
 *
 * While it is open the canvas takes the whole window and the game stays underneath, covered:
 * it stays the stage's top child even when the game adds layers later (after a reload the
 * component is opened again before the game has built its screens).
 */
export class ComponentWorkspace {
    private readonly view: Container = new Container({ label: "editorComponent" });
    private readonly background: Graphics = new Graphics();
    private readonly checker: TilingSprite = new TilingSprite({ texture: createCheckerTexture() });
    private readonly outline: Graphics = new Graphics();
    /** The box the component is laid out in: percentages of the component count from it. */
    private readonly area: Container = new Container({ label: "componentArea" });
    private tree: UiTree | null = null;
    private name: string | null = null;
    private areaSize: Size = { ...DEFAULT_AREA_SIZE };
    private readonly listeners: Set<() => void> = new Set();
    /** Puts the view back on top when something else is added to the stage. */
    private readonly keepOnTop = (child: Container): void => {
        const parent: Container | null = this.view.parent;
        if(child === this.view || !parent)return;
        if(parent.getChildIndex(this.view) !== parent.children.length - 1)parent.addChild(this.view);
    };

    constructor() {
        // Takes the clicks that miss the component, so the game underneath gets none.
        this.view.eventMode = "static";
        this.view.addChild(this.background, this.checker, this.outline, this.area);
        events.on(RESIZE_EVENT, () => this.resize());
    }

    public isOpen(): boolean {
        return !!this.tree;
    }

    public getName(): string | null {
        return this.name;
    }

    public getTree(): UiTree | null {
        return this.tree;
    }

    /** Builds the component and shows it instead of the game. Throws when it can't be built. */
    public open(name: string): UiTree {
        const preset: UiPresetData | undefined = getUiPreset(name);
        if(!preset)throw new Error(`No component "${name}"`);
        // Built first: if it fails, what is shown now stays.
        const tree: UiTree = buildUi(preset as UiNodeData, { name: presetDocumentName(name) });
        this.close(false);
        this.tree = tree;
        this.name = name;
        this.area.addChild(tree.root);

        stage.setWholeWindow(true);
        // On top of the game's layers and of a file shown over the game.
        stage.getStage().addChild(this.view);
        stage.getStage().on("childAdded", this.keepOnTop);
        this.resize();
        this.notify();
        return tree;
    }

    /** Back to the game. */
    public close(notify: boolean = true): void {
        if(!this.tree)return;
        this.tree.destroy();
        this.tree = null;
        this.name = null;
        stage.getStage().off("childAdded", this.keepOnTop);
        this.view.removeFromParent();
        stage.setWholeWindow(false);
        if(notify)this.notify();
    }

    public getAreaSize(): Size {
        return { ...this.areaSize };
    }

    /** The size asked for; it is shown no bigger than the canvas (see getAreaBox). */
    public setAreaSize(size: Size): void {
        const clamp = (value: number): number => Math.round(Math.max(MIN_AREA_SIZE, Math.min(value, MAX_AREA_SIZE)));
        this.areaSize = { width: clamp(size.width), height: clamp(size.height) };
        this.resize();
    }

    public resetAreaSize(): void {
        this.setAreaSize(DEFAULT_AREA_SIZE);
    }

    /** The area as shown, in stage coordinates: in the middle of the canvas and no bigger than it. */
    public getAreaBox(): Box {
        const width: number = Math.min(this.areaSize.width, stage.getWidth()),
            height: number = Math.min(this.areaSize.height, stage.getHeight());
        return {
            x: Math.round((stage.getWidth() - width) * .5),
            y: Math.round((stage.getHeight() - height) * .5),
            width,
            height
        };
    }

    /** After a component is opened or closed. */
    public onChange(listener: () => void): void {
        this.listeners.add(listener);
    }

    private notify(): void {
        this.listeners.forEach((listener) => listener());
    }

    private resize(): void {
        if(!this.tree)return;
        const width: number = stage.getWidth(),
            height: number = stage.getHeight(),
            { x, y, width: areaWidth, height: areaHeight } = this.getAreaBox();

        this.view.hitArea = new Rectangle(0, 0, width, height);
        this.background.clear().rect(0, 0, width, height).fill(0x1c1d22);
        this.checker.position.set(x, y);
        this.checker.width = areaWidth;
        this.checker.height = areaHeight;
        this.outline.clear().rect(x - .5, y - .5, areaWidth + 1, areaHeight + 1).stroke({ color: 0x4ea1ff, width: 1, alpha: .6 });

        // A layout root of the area's size, the component in its middle.
        this.area.position.set(x, y);
        this.area.layout = {
            width: areaWidth,
            height: areaHeight,
            justifyContent: "center",
            alignItems: "center"
        };
    }
}

/** Two greys, like the transparent parts of a picture in an image editor. */
function createCheckerTexture(): Texture {
    const canvas: HTMLCanvasElement = document.createElement("canvas"),
        size: number = CHECKER_CELL * 2;
    canvas.width = canvas.height = size;
    const context: CanvasRenderingContext2D | null = canvas.getContext("2d");
    if(context) {
        context.fillStyle = "#3a3d46";
        context.fillRect(0, 0, size, size);
        context.fillStyle = "#30333b";
        context.fillRect(0, 0, CHECKER_CELL, CHECKER_CELL);
        context.fillRect(CHECKER_CELL, CHECKER_CELL, CHECKER_CELL, CHECKER_CELL);
    }
    return Texture.from(canvas);
}
