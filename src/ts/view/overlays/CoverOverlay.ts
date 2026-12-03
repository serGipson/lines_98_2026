import { Overlay } from "../../ui/overlay";
import type { UiNodeData } from "../../ui/uiData";
import coverOverlayUi from "../layouts/coverOverlay.json";

/**
 * Invisible cover that takes every click while the game waits for something
 * (a prize from the server). With keys, several waits can hold it at once:
 * it hides when the last one lets go.
 */
export class CoverOverlay extends Overlay {
    protected readonly name: string = "coverOverlay";
    protected readonly data: UiNodeData = coverOverlayUi as UiNodeData;

    private keys: Set<string> = new Set();

    /** Shows the cover until hideWithKey(key); returns the key (a new one when none is given). */
    public showWithKey(key: string = this.generateKey()): string {
        this.keys.add(key);
        this.show();
        return key;
    }

    public hideWithKey(key: string): void {
        this.keys.delete(key);
        this.hide();
    }

    /** Hides it unless a key still holds it. */
    public hide(): void {
        if(this.keys.size)return;
        super.hide();
    }

    /** Hides it whatever keys hold it. */
    public permanentHide(): void {
        this.keys.clear();
        this.hide();
    }

    private generateKey(): string {
        let key: string;
        do {
            key = Math.random().toString(36).substring(2, 15);
        } while(this.keys.has(key));
        return key;
    }
}

export const coverOverlay: CoverOverlay = new CoverOverlay();
