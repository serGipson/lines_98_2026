import { Assets, Sprite, Texture } from "pixi.js";

/**
 * Shows a player's picture from the platform (a url) in the sprite once it loads.
 * With no url, or when it fails to load, the sprite keeps the texture it has.
 */
export function loadAvatar(sprite: Sprite, url: string): void {
    if(!url)return;
    Assets.load<Texture>({ alias: url, src: url, loadParser: "loadTextures" })
        .then((texture: Texture) => {
            if(sprite.destroyed)return;
            sprite.texture = texture;
            sprite.layout?.forceUpdate();
        })
        .catch(() => {});
}
