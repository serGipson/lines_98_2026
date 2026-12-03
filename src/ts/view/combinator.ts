import { Container } from "pixi.js";
import { stage, UPDATE_EVENT } from "./stage";
import { events } from "../logic/events";
import { screens } from "../ui/screens";
import { tweens } from "../ui/tween";
import { UiButton } from "../ui/widgets/UiButton";
import { sound } from "./audio/sound";
import { background } from "./background";
import { particles } from "./particles";
import { preloader } from "./preloader";
import { coverOverlay } from "./overlays/CoverOverlay";
import { loaderOverlay } from "./overlays/LoaderOverlay";
import { notifications } from "./notifications";
import { pauseOverlay } from "./pause";

/** Everything on the stage, in drawing order; sizes the layers to the screen. */
export class Combinator extends Container {
    public init(): void {
        this.addChild(
            background.view,
            screens.view,
            particles,
            loaderOverlay.view,
            preloader.view,
            notifications.view,
            coverOverlay.view,
            pauseOverlay.view
        );
        background.show();

        stage.addChild(this);
        // Animations of the new UI run on the game's update, so they stop while the game is paused.
        events.on(UPDATE_EVENT, (deltaMs: number) => tweens.update(deltaMs));
        UiButton.onAnyPress = () => sound.play({ key: "click", volume: .7 });
    }

    /** Called by the stage with the screen size. */
    public resizeTo(fullWidth: number, fullHeight: number): void {
        // The game screen keeps the same space free (layouts/gameScreen.json).
        const topPanelHeight: number = Math.min(fullHeight * .095, fullWidth * .17),
            bottomPanelHeight: number = topPanelHeight * 1.16;

        [
            screens,
            preloader,
            loaderOverlay,
            coverOverlay,
            pauseOverlay
        ].forEach((element) => element.setSize(fullWidth, fullHeight));

        // The picture's point at 89% of its height stays at the top of the bottom panel.
        background.setSize(fullWidth, (fullHeight - bottomPanelHeight) / .89);

        notifications.setSize(fullWidth * .8);
        notifications.view.position.set(fullWidth * .1, topPanelHeight);
    }
};

export const combinator: Combinator = new Combinator();