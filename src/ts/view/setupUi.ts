import { Texture } from "pixi.js";
import { loader } from "../logic/loader";
import { localization } from "../logic/localization";
import { configureUi } from "../ui/uiResources";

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
