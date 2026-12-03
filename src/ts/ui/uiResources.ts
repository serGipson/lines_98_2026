import { Texture } from "pixi.js";

/**
 * Where the UI takes textures and texts from. The UI doesn't know the game's loader
 * or languages: the game hands them over once at start, before any UI is built.
 *
 *     configureUi({
 *         findTexture: (path) => myLoader.texture(path),
 *         getText: (key) => myTexts.get(key)
 *     });
 */
export interface UiResources {
    /** Texture by its path in the UI data ("ui/close"); Texture.EMPTY when there is none. */
    findTexture(path: string): Texture;
    /** Text by its key in the UI data ("textKey"). */
    getText(key: string): string;
}

/** Until the game configures it: no textures, keys shown as they are. */
let resources: UiResources = {
    findTexture: () => Texture.EMPTY,
    getText: (key: string) => key
};

export function configureUi(value: Partial<UiResources>): void {
    resources = { ...resources, ...value };
}

export function getUiResources(): UiResources {
    return resources;
}
