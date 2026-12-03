import { Container, Graphics } from "pixi.js";
import { events } from "../logic/events";
import { buildUi, UiTree } from "../ui/buildUi";
import type { UiNodeData } from "../ui/uiData";
import { RESIZE_EVENT, stage } from "../view/stage";

/**
 * Shows a layout file the game isn't showing (a new one, or one opened from the list)
 * over the game, on a dark backdrop. One at a time.
 */
export class PreviewLayer {
    private readonly view: Container = new Container({ label: "editorPreview" });
    private readonly backdrop: Graphics = new Graphics();
    private tree: UiTree | null = null;

    constructor() {
        this.view.addChild(this.backdrop);
        events.on(RESIZE_EVENT, () => this.resize());
    }

    public getTree(): UiTree | null {
        return this.tree;
    }

    /** Builds the file's UI and shows it instead of the one shown before. Throws when it can't be built. */
    public open(name: string, data: UiNodeData): UiTree {
        // Built first: if it fails, the one shown now stays.
        const tree: UiTree = buildUi(data, { name });
        this.close();
        this.tree = tree;
        this.view.addChild(tree.root);
        // On top of the game's layers, which may have been added after the editor started.
        stage.getStage().addChild(this.view);
        this.resize();
        return tree;
    }

    public close(): void {
        if(!this.tree)return;
        this.tree.destroy();
        this.tree = null;
        this.view.removeFromParent();
    }

    private resize(): void {
        const width: number = stage.getWidth(),
            height: number = stage.getHeight();
        this.backdrop.clear().rect(0, 0, width, height).fill({ color: 0x000000, alpha: .75 });
        this.tree?.setSize(width, height);
    }
}
