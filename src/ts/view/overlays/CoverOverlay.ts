import { Overlay } from "../../ui/overlay";
import type { UiNodeData } from "../../ui/uiData";
import coverOverlayUi from "../layouts/coverOverlay.json";

/**
 * Invisible cover that takes every click while the game waits for something
 * (a prize from the server).
 */
export class CoverOverlay extends Overlay {
    protected readonly name: string = "coverOverlay";
    protected readonly data: UiNodeData = coverOverlayUi as UiNodeData;
}

export const coverOverlay: CoverOverlay = new CoverOverlay();
