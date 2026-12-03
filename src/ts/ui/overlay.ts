import { Container, Rectangle } from "pixi.js";
import { buildUi, UiTree } from "./buildUi";
import type { UiComponent, UiComponentFactory } from "./uiComponents";
import type { UiNodeData } from "./uiData";

/**
 * A layout that stays on the stage and is shown or hidden at once: the pause screen,
 * the input cover, the loader, the preloader, the background. Unlike a Screen it has
 * no queue and nothing to wait for; windows the player answers are Screens (screens.ts).
 *
 *     export class PauseOverlay extends Overlay {
 *         protected readonly name = "pauseOverlay";
 *         protected readonly data = pauseOverlayUi as UiNodeData;
 *     }
 *
 *     combinator.addChild(pauseOverlay.view);
 *     pauseOverlay.show();
 */
export abstract class Overlay {
    /** What goes on the stage: the blocker, then the tree's root. */
    public readonly view: Container = new Container();

    /** Layout file name in src/ts/view/layouts (also how the editor finds the tree). */
    protected abstract readonly name: string;
    protected abstract readonly data: UiNodeData;
    /** While shown, takes every click that misses its elements, so nothing under it reacts. */
    protected readonly blocksInput: boolean = true;

    private tree: UiTree | null = null;
    private readonly blocker: Container = new Container({ eventMode: "static", label: "blocker" });
    private width: number = 0;
    private height: number = 0;

    constructor() {
        this.view.visible = false;
        // Passive: an interactive ancestor would make PixiJS hit-test every sprite under it (see Screen.host).
        this.view.eventMode = "passive";
    }

    /** The tree, built on first use (after the renderer exists). */
    public get ui(): UiTree {
        if(!this.tree) {
            this.tree = buildUi(this.data, { name: this.name, components: this.components() });
            this.view.label = this.name;
            this.blocker.eventMode = this.blocksInput ? "static" : "none";
            this.view.addChild(this.blocker, this.tree.root);
            this.applySize();
            this.onCreate();
        }
        return this.tree;
    }

    public get root(): Container {
        return this.ui.root;
    }

    public isShown(): boolean {
        return this.view.visible;
    }

    public show(): void {
        // Built before it is shown, so onShow() can use the elements.
        this.ui;
        const wasShown: boolean = this.view.visible;
        this.view.visible = true;
        if(!wasShown)this.onShow();
    }

    public hide(): void {
        if(!this.view.visible)return;
        this.view.visible = false;
        this.onHide();
    }

    public setSize(width: number, height: number): void {
        this.width = width;
        this.height = height;
        if(this.tree)this.applySize();
    }

    /** Views only this overlay uses, by component type (see BuildUiOptions.components). */
    protected components(): Record<string, UiComponent | UiComponentFactory> {
        return {};
    }

    /** Once, after the tree is built: find elements, load textures. */
    protected onCreate(): void {
    }

    /** Every time it goes from hidden to shown. */
    protected onShow(): void {
    }

    /** Every time it goes from shown to hidden. */
    protected onHide(): void {
    }

    /** Element by id, or null when the layout has none. */
    protected find<T extends Container = Container>(id: string): T | null {
        return this.ui.has(id) ? this.ui.get<T>(id) : null;
    }

    private applySize(): void {
        this.tree?.setSize(this.width, this.height);
        this.blocker.hitArea = new Rectangle(0, 0, this.width, this.height);
    }
}
