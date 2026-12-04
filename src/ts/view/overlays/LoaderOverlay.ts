import { Container, Sprite, Texture } from "pixi.js";
import { loader } from "../../logic/loader";
import { Overlay } from "../../ui/overlay";
import { easeBackOut, easeInCubic, easeInOutCubic, easeOutCubic, tween, tweens } from "../../ui/tween";
import type { UiNodeData } from "../../ui/uiData";
import loaderOverlayUi from "../layouts/loaderOverlay.json";

const SPINNER_URL: string = "./res/images/loader.png";
/** Quick operations end before this, so the screen doesn't blink. */
const APPEAR_DELAY: number = 100;
/** How high the spinner jumps, of its size. */
const JUMP_HEIGHT: number = .32;

/** Dims the game and shows a bouncing spinner while a purchase, an ad or a server call runs. */
export class LoaderOverlay extends Overlay {
    protected readonly name: string = "loaderOverlay";
    protected readonly data: UiNodeData = loaderOverlayUi as UiNodeData;

    /** Changes on every show and hide, so a bounce loop of an earlier show stops. */
    private run: number = 0;

    protected onCreate(): void {
        loader.load([SPINNER_URL]).then((resources: Record<string, Texture>) => {
            const texture: Texture | undefined = Object.values(resources)[0];
            if(!texture)return;
            const spinner: Sprite = this.ui.get<Sprite>("spinner");
            spinner.texture = texture;
            spinner.layout?.forceUpdate();
        });
    }

    protected onShow(): void {
        const run: number = ++this.run;
        this.root.alpha = 0;
        tween(this.root, { alpha: 1 }, { delay: APPEAR_DELAY, duration: 150 });
        this.bounce(run);
    }

    protected onHide(): void {
        this.run++;
        const spinner: Container = this.ui.get("spinner");
        [this.root, spinner, spinner.scale, spinner.position].forEach((target) => tweens.stop(target));
        spinner.scale.set(1);
        spinner.position.set(0);
    }

    /** Squash, jump, fall, again, until the overlay hides. */
    private async bounce(run: number): Promise<void> {
        const spinner: Container = this.ui.get("spinner"),
            isRunning = (): boolean => run === this.run;

        while(isRunning()) {
            const height: number = (spinner.layout?.computedLayout.height ?? 0) * JUMP_HEIGHT;
            await tween(spinner.scale, { x: 1.2, y: .85 }, { duration: 300, ease: easeInOutCubic });
            if(!isRunning())return;
            await Promise.all([
                tween(spinner.scale, { x: 1, y: 1 }, { duration: 600, ease: easeBackOut }),
                tween(spinner.position, { y: -height }, { duration: 450, ease: easeOutCubic })
            ]);
            if(!isRunning())return;
            await tween(spinner.position, { y: 0 }, { duration: 450, ease: easeInCubic });
        }
    }
}

export const loaderOverlay: LoaderOverlay = new LoaderOverlay();
