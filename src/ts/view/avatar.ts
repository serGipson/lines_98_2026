import { Assets, Sprite, Texture } from "pixi.js";
import adapter from "../../adapter";
import { DEFAULT_AVATAR, getChosenAvatar } from "../logic/playerAvatar";
import { findTextureByPath } from "../ui/uiComponents";

/**
 * Shows a player's picture from the platform (a url) in the sprite once it loads.
 * With no url, or when it fails to load (or `isWanted` says no by then), the sprite keeps its texture.
 */
export function loadAvatar(sprite: Sprite, url: string, isWanted: () => boolean = () => true): void {
    if(!url)return;
    Assets.load<Texture>({ alias: url, src: url, loadParser: "loadTextures" })
        .then((texture: Texture) => {
            if(sprite.destroyed || !isWanted())return;
            setTexture(sprite, texture);
        })
        .catch(() => {});
}

/** The current player's avatar: the one they chose, else their platform picture, else the default one. */
export function showPlayerAvatar(sprite: Sprite): void {
    const chosen = getChosenAvatar();
    setTexture(sprite, findTextureByPath(`avatars/${chosen ?? DEFAULT_AVATAR}`));
    // A choice made while the picture loads wins over it.
    if(!chosen)loadAvatar(sprite, adapter.player.getAvatar(), () => !getChosenAvatar());
}

function setTexture(sprite: Sprite, texture: Texture): void {
    sprite.texture = texture;
    sprite.layout?.forceUpdate();
}
