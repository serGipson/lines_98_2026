import { Container, Sprite, Text } from "pixi.js";
import adapter from "../../adapter";
import type { ImageName } from "../../res/resources";
import { loader } from "../logic/loader";
import { Overlay } from "../ui/overlay";
import { easeBackOut, easeInOutCubic, Easing, tween, tweens } from "../ui/tween";
import type { UiNodeData } from "../ui/uiData";
import preloaderUi from "./layouts/preloader.json";

/** How much the logo stretches when it breathes. */
const PULSE: number = .05;

/** The game's logo and a progress bar while the start resources load. */
export class Preloader extends Overlay {
    protected readonly name: string = "preloader";
    protected readonly data: UiNodeData = preloaderUi as UiNodeData;

    /** Changes on every show and hide, so a pulse loop of an earlier show stops. */
    private run: number = 0;

    /** Resources may start loading before the renderer exists: the value waits for show(). */
    private progress: number = 0;

    public setProgress(progress: number): void {
        this.progress = Math.min(1, Math.max(0, Number(progress) || 0));
        if(this.isShown())this.showProgress();
    }

    private showProgress(): void {
        this.ui.get("progressFill").layout = { width: `${this.progress * 100}%` };
        this.ui.get<Text>("progressText").text = `${Math.round(this.progress * 100)}%`;
    }

    protected onCreate(): void {
        this.loadLogo();
    }

    protected onShow(): void {
        this.showProgress();
        this.pulse(++this.run);
    }

    protected onHide(): void {
        this.run++;
        const logo: Container = this.ui.get("logo");
        tweens.stop(logo.scale);
        logo.scale.set(1);
    }

    private async loadLogo(): Promise<void> {
        // The logo depends on the language, which comes from the game config.
        await adapter.init();
        await loader.init();
        const logo = loader.localized("logo") as ImageName;
        await loader.loadResources([logo]);
        const sprite: Sprite = this.ui.get<Sprite>("logo");
        sprite.texture = loader.getTexture(logo);
        sprite.layout?.forceUpdate();
    }

    private async pulse(run: number): Promise<void> {
        const scale = this.ui.get("logo").scale,
            steps: Array<[number, number, number, Easing]> = [
                [1 + PULSE, 1 - PULSE, 500, easeInOutCubic],
                [1 - PULSE, 1 + PULSE, 500, easeInOutCubic],
                [1, 1, 900, easeBackOut]
            ];
        while(run === this.run) {
            for(const [x, y, duration, ease] of steps) {
                if(run !== this.run)return;
                await tween(scale, { x, y }, { duration, ease });
            }
        }
    }
}

export const preloader: Preloader = new Preloader();
