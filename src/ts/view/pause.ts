import adapter from "../../adapter";
import { PAUSE_EVENT, RESUME_EVENT } from "../../adapterConstants";
import { crjs } from "../animation";
import { Text } from "pixi.js";
import { Overlay } from "../ui/overlay";
import type { UiNodeData } from "../ui/uiData";
import pauseOverlayUi from "./layouts/pauseOverlay.json";
import { localization } from "../logic/localization";
import { muteAllSounds, unmuteAllSounds } from "./audio/sound";
import { stage } from "./stage";

export class PauseCore {
    public async init(): Promise<any> {
        await adapter.init();
        adapter.on(PAUSE_EVENT, this.pause.bind(this));
        adapter.on(RESUME_EVENT, this.resume.bind(this));
    }

    public pause(): void {
        pauseOverlay.show();
        setTimeout(() => {
            stage.pause();
            crjs.Ticker.paused = true;
        }, 40);
        muteAllSounds();
    }

    public resume(): void {
        pauseOverlay.hide();
        setTimeout(() => {
            stage.resume();
            crjs.Ticker.paused = false;
        }, 40);
        unmuteAllSounds();
    }
};

/** Darkens the game and says "Pause" while the platform pauses the game (an ad, a hidden tab). */
export class PauseOverlay extends Overlay {
    protected readonly name: string = "pauseOverlay";
    protected readonly data: UiNodeData = pauseOverlayUi as UiNodeData;

    protected onShow(): void {
        // The language may have been loaded after the label was built.
        this.ui.get<Text>("title").text = localization.get("pause");
    }
};

export const pauseCore = new PauseCore();
export const pauseOverlay: PauseOverlay = new PauseOverlay();
