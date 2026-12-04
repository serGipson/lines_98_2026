import { Overlay } from "../ui/overlay";
import type { UiNodeData } from "../ui/uiData";
import backgroundUi from "./layouts/background.json";

/** What is behind the screens: for now a plain color over the whole screen (layouts/background.json). */
export class Background extends Overlay {
    protected readonly name: string = "background";
    protected readonly data: UiNodeData = backgroundUi as UiNodeData;
    protected readonly blocksInput: boolean = false;
}

export const background: Background = new Background();
