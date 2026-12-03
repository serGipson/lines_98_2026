import { Container, Rectangle } from "pixi.js";
import { buildUi, UiTree } from "./buildUi";
import type { UiComponent, UiComponentFactory } from "./uiComponents";
import type { UiNodeData } from "./uiData";
import { easeBackIn, easeBackOut, easeOutCubic, tween, tweens } from "./tween";

/**
 * Screens and windows of the new UI.
 *
 * A screen is a class with a layout from view/layouts/<name>.json:
 *
 *     export class ReceiveScreen extends Screen<ReceiveProps> {
 *         public static readonly layer = WINDOWS_LAYER;
 *         protected readonly name = "receiveScreen";
 *         protected readonly data = receiveScreenUi as UiNodeData;
 *         protected onOpen(props: ReceiveProps): void { ... }
 *     }
 *
 *     const result = await screens.open(ReceiveScreen, { goods });
 *
 * open() resolves when the screen closes, with what it passed to close().
 * Opening a screen that is already open waits until it closes, so requests queue up.
 */

/** Layers from the bottom up; screens of a higher layer cover the lower ones. */
export const GAME_LAYER: string = "game";
export const WINDOWS_LAYER: string = "windows";
export const POPUPS_LAYER: string = "popups";
const LAYERS: Array<string> = [GAME_LAYER, WINDOWS_LAYER, POPUPS_LAYER];

/** Ids a layout may give elements to get the standard open / close animation. */
export const BACKDROP_ID: string = "backdrop";
export const PANEL_ID: string = "panel";

export abstract class Screen<Props = void, Result = void> {
    /** Layer the screen opens in; set it on the subclass. */
    public static readonly layer: string = WINDOWS_LAYER;

    /** Layout file name in src/ts/view/layouts (also how the editor finds the tree). */
    protected abstract readonly name: string;
    protected abstract readonly data: UiNodeData;

    /** Built on the first open (the renderer must be ready). */
    private tree: UiTree | null = null;
    /**
     * What the manager puts on the stage: the blocker, then the tree's root.
     * The root stays "passive": an interactive ancestor would make PixiJS hit-test every
     * sprite under it, and a sprite drawn over a button (or the field's grid) would take its clicks.
     */
    private readonly host: Container = new Container();
    /** Takes the clicks that miss the screen's elements, so nothing under the screen reacts. */
    private readonly blocker: Container = new Container({ eventMode: "static", label: "blocker" });
    private closing: ((result: Result) => void) | null = null;

    public get ui(): UiTree {
        if(!this.tree)throw new Error(`Screen "${this.name}" is used before it was opened`);
        return this.tree;
    }

    public get root(): Container {
        return this.ui.root;
    }

    public isOpen(): boolean {
        return !!this.closing;
    }

    /** Closes the screen; screens.open() of it resolves with the result. */
    public close(result: Result): void {
        const closing = this.closing;
        if(!closing)return;
        this.closing = null;
        closing(result);
    }

    /** Views only this screen uses, by component type (see BuildUiOptions.components). */
    protected components(): Record<string, UiComponent | UiComponentFactory> {
        return {};
    }

    /** Once, after the tree is built: find elements, set callbacks. */
    protected onCreate(): void {
    }

    /** Before the open animation, every time it opens. */
    protected onOpen(props: Props): void {
    }

    /** After the close animation. */
    protected onClosed(): void {
    }

    /** Standard: the backdrop fades in, the panel pops up. Override for another animation. */
    protected async animateIn(): Promise<void> {
        const backdrop: Container | null = this.find(BACKDROP_ID),
            panel: Container | null = this.find(PANEL_ID);
        if(!backdrop && !panel) {
            this.root.alpha = 0;
            await tween(this.root, { alpha: 1 }, { duration: 250 });
            return;
        }
        const animations: Array<Promise<unknown>> = [];
        if(backdrop) {
            backdrop.alpha = 0;
            animations.push(tween(backdrop, { alpha: 1 }, { duration: 250 }));
        }
        if(panel) {
            panel.scale.set(.6);
            panel.alpha = 0;
            animations.push(
                tween(panel.scale, { x: 1, y: 1 }, { duration: 400, ease: easeBackOut }),
                tween(panel, { alpha: 1 }, { duration: 150 })
            );
        }
        await Promise.all(animations);
    }

    protected async animateOut(): Promise<void> {
        const backdrop: Container | null = this.find(BACKDROP_ID),
            panel: Container | null = this.find(PANEL_ID);
        if(!backdrop && !panel) {
            await tween(this.root, { alpha: 0 }, { duration: 200 });
            return;
        }
        await Promise.all([
            backdrop ? tween(backdrop, { alpha: 0 }, { duration: 250, ease: easeOutCubic }) : null,
            panel ? tween(panel.scale, { x: .6, y: .6 }, { duration: 250, ease: easeBackIn }) : null,
            panel ? tween(panel, { alpha: 0 }, { duration: 250 }) : null
        ]);
    }

    /** Element by id, or null when the layout has none. */
    protected find<T extends Container = Container>(id: string): T | null {
        return this.ui.has(id) ? this.ui.get<T>(id) : null;
    }

    // Called by the ScreenManager only.

    /** @internal What goes on the stage. */
    public get view(): Container {
        return this.host;
    }

    /** @internal */
    public build(): Container {
        if(!this.tree) {
            this.tree = buildUi(this.data, { name: this.name, components: this.components() });
            this.host.label = this.name;
            this.host.addChild(this.blocker, this.tree.root);
            this.onCreate();
        }
        return this.host;
    }

    /** @internal Opens and resolves when the screen has been closed and its animation ended. */
    public async run(props: Props): Promise<Result> {
        const root: Container = this.root;
        const closed: Promise<Result> = new Promise((resolve) => this.closing = resolve);

        root.alpha = 1;
        root.visible = true;
        root.interactiveChildren = false;
        this.onOpen(props);
        await this.animateIn();
        if(this.closing)root.interactiveChildren = true;

        const result: Result = await closed;
        root.interactiveChildren = false;
        await this.animateOut();
        this.stopAnimations();
        root.visible = false;
        this.onClosed();
        return result;
    }

    /** @internal */
    public setSize(width: number, height: number): void {
        if(!this.tree)return;
        this.tree.setSize(width, height);
        this.blocker.hitArea = new Rectangle(0, 0, width, height);
    }

    private stopAnimations(): void {
        this.ui.views.forEach((view: Container) => {
            tweens.stop(view);
            tweens.stop(view.scale);
            tweens.stop(view.position);
        });
    }
}

type ScreenClass<S extends Screen<any, any>> = (new () => S) & { readonly layer: string };
type PropsOf<S> = S extends Screen<infer Props, any> ? Props : never;
type ResultOf<S> = S extends Screen<any, infer Result> ? Result : never;

/** Opens and closes screens; its `view` holds one container per layer. */
export class ScreenManager {
    public readonly view: Container = new Container();
    private readonly layers: Map<string, Container> = new Map();
    private readonly instances: Map<ScreenClass<any>, Screen<any, any>> = new Map();
    /** The last open() of each screen; the next one waits for it. */
    private readonly queues: Map<Screen<any, any>, Promise<unknown>> = new Map();
    private readonly openScreens: Array<Screen<any, any>> = [];
    private width: number = 0;
    private height: number = 0;

    constructor() {
        this.view.label = "screens";
        LAYERS.forEach((name: string) => {
            const layer: Container = new Container({ label: name });
            this.layers.set(name, layer);
            this.view.addChild(layer);
        });
    }

    /** Opens the screen and resolves with its result when it closes. */
    public open<S extends Screen<any, any>>(type: ScreenClass<S>, ...props: PropsOf<S> extends void ? [] : [PropsOf<S>]): Promise<ResultOf<S>> {
        const screen: S = this.get(type),
            previous: Promise<unknown> = this.queues.get(screen) ?? Promise.resolve(),
            run: Promise<ResultOf<S>> = previous.then(() => this.run(type, screen, props[0] as PropsOf<S>));
        this.queues.set(screen, run.catch(() => undefined));
        return run;
    }

    /** The screen's instance (created once). */
    public get<S extends Screen<any, any>>(type: ScreenClass<S>): S {
        let screen: Screen<any, any> | undefined = this.instances.get(type);
        if(!screen) {
            screen = new type();
            this.instances.set(type, screen);
        }
        return screen as S;
    }

    public isOpen(type: ScreenClass<any>): boolean {
        return !!this.instances.get(type)?.isOpen();
    }

    /** True while any screen of a layer above the game is open. */
    public hasOpenWindows(): boolean {
        return this.openScreens.some((screen) => (screen.constructor as ScreenClass<any>).layer !== GAME_LAYER);
    }

    public setSize(width: number, height: number): void {
        this.width = width;
        this.height = height;
        this.instances.forEach((screen) => screen.setSize(width, height));
    }

    private async run<S extends Screen<any, any>>(type: ScreenClass<S>, screen: S, props: PropsOf<S>): Promise<ResultOf<S>> {
        const layer: Container | undefined = this.layers.get(type.layer);
        if(!layer)throw new Error(`Screen layer "${type.layer}" does not exist`);

        const view: Container = screen.build();
        screen.setSize(this.width, this.height);
        layer.addChild(view);
        this.openScreens.push(screen);
        this.updateInput();

        try {
            return await screen.run(props);
        } finally {
            this.openScreens.splice(this.openScreens.indexOf(screen), 1);
            view.removeFromParent();
            this.updateInput();
        }
    }

    /** Only the topmost screen takes input. */
    private updateInput(): void {
        const top: Screen<any, any> | undefined = this.getTopScreen();
        this.openScreens.forEach((screen) => screen.view.eventMode = screen === top ? "passive" : "none");
    }

    private getTopScreen(): Screen<any, any> | undefined {
        // The last opened screen of the highest layer that has one.
        for(let index: number = LAYERS.length - 1; index >= 0; index--) {
            const inLayer: Array<Screen<any, any>> = this.openScreens
                .filter((screen) => (screen.constructor as ScreenClass<any>).layer === LAYERS[index]);
            if(inLayer.length)return inLayer[inLayer.length - 1];
        }
        return undefined;
    }
}

export const screens: ScreenManager = new ScreenManager();
