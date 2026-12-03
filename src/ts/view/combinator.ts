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
import { coverContainer } from "./coverContainer";
import { loaderContainer } from "./loaderContainer";
import { notifications } from "./notifications";
import { pauseScreen } from "./pause";

export class Combinator extends UiContainer {
    public init(): void {
        this.addChild(
            background,
            screens.view,
            particles,
            loaderContainer,
            preloader,
            notifications,
            coverContainer,
            pauseScreen
        );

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

        [
            preloader,
            particles,
            loaderContainer,
            coverContainer,
            pauseScreen
        ].forEach((element: any) => element.setSize(fullWidth, fullHeight));

        screens.setSize(fullWidth, fullHeight);

        background.setSize(fullWidth, fullHeight - bottomPanelHeight);
        background.position.set(0, fullHeight - bottomPanelHeight);

        notifications.setSize(fullWidth * .8);
        notifications.position.set(fullWidth * .1, topPanelHeight);
    }
};

export const combinator: Combinator = new Combinator();