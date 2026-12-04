import { events } from "../logic/events";
import { screens } from "../ui/screens";
import { background } from "./background";
import { notifications } from "./notifications";
import { coverOverlay } from "./overlays/CoverOverlay";
import { loaderOverlay } from "./overlays/LoaderOverlay";
import { particles } from "./particles";
import { pauseOverlay } from "./pause";
import { preloader } from "./preloader";
import { RESIZE_EVENT, stage } from "./stage";

/**
 * Puts the game's layers on the stage, from the bottom up, and keeps them sized to the screen.
 * Once, after stage.init().
 */
export function mountLayers(): void {
    stage.addChild(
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

    events.on(RESIZE_EVENT, resizeLayers);
    resizeLayers(stage.getWidth(), stage.getHeight());
}

function resizeLayers(fullWidth: number, fullHeight: number): void {
    // The main screen keeps about the same space free for its top bar (layouts/mainScreen.json).
    const topPanelHeight: number = Math.min(fullHeight * .095, fullWidth * .17),
        bottomPanelHeight: number = topPanelHeight * 1.16;

    [
        screens,
        preloader,
        loaderOverlay,
        coverOverlay,
        pauseOverlay
    ].forEach((layer) => layer.setSize(fullWidth, fullHeight));

    // The picture's point at 89% of its height stays at the top of the bottom panel.
    background.setSize(fullWidth, (fullHeight - bottomPanelHeight) / .89);

    notifications.setSize(fullWidth * .8);
    notifications.view.position.set(fullWidth * .1, topPanelHeight);
}
