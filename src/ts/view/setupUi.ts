import { Texture } from "pixi.js";
import { events } from "../logic/events";
import { loader } from "../logic/loader";
import { localization } from "../logic/localization";
import { tweens } from "../ui/tween";
import { configureUi } from "../ui/uiResources";
import { UiButton } from "../ui/widgets/UiButton";
import { sound } from "./audio/sound";
import { UPDATE_EVENT } from "./stage";

/** Hands the game's textures and texts to the UI (src/ts/ui knows nothing about the game). */
configureUi({
    findTexture: (path: string): Texture => {
        // "ui/arrow" is the frame "arrow" of the spritesheet "ui"; "dark_gradient" is a single image.
        const slash: number = path.indexOf("/");
        return slash < 0
            ? loader.findTexture(path)
            : loader.findTexture(path.slice(0, slash), path.slice(slash + 1));
    },
    getText: (key: string): string => localization.get(key)
});

// Animations run on the game's update, so they stop while the game is paused.
events.on(UPDATE_EVENT, (deltaMs: number) => tweens.update(deltaMs));

UiButton.onAnyPress = () => sound.play({ key: "click", volume: .7 });
