import { Sprite } from "pixi.js";
import { loader } from "../logic/loader";
import { Overlay } from "../ui/overlay";
import type { UiNodeData } from "../ui/uiData";
import backgroundUi from "./layouts/background.json";

/** The picture behind the field; it covers its box, cut around a point low in the picture. */
export class Background extends Overlay {
    protected readonly name: string = "background";
    protected readonly data: UiNodeData = backgroundUi as UiNodeData;
    protected readonly blocksInput: boolean = false;

    protected onCreate(): void {
        loader.loadResourcesPackage("first").then(() => {
            const image: Sprite = this.ui.get<Sprite>("image");
            image.texture = loader.getTexture("ui", "back");
            image.layout?.forceUpdate();
        });
    }
}

export const background: Background = new Background();
