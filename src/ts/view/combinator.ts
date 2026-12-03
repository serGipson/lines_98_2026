import UiContainer from "./adaptive/UiContainer";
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

export class Combinator extends UiContainer {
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

    public resize(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            // The game screen keeps the same space free (layouts/gameScreen.json).
            topPanelHeight: number = Math.min(fullHeight * .095, fullWidth * .17),
            bottomPanelHeight: number = topPanelHeight * 1.16;

        particles.setSize(fullWidth, fullHeight);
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