import { Assets, Texture } from "pixi.js";
import adapter from "../../adapter";
import { DEFAULT_AVATAR, getChosenAvatar } from "../logic/playerAvatar";
import { findTextureByPath } from "../ui/uiComponents";
import type { UiAvatar } from "../ui/widgets/UiAvatar";

/** A player's picture from the platform (a url); rejects when it can't be loaded. */
export function loadAvatarTexture(url: string): Promise<Texture> {
    return Assets.load<Texture>({ alias: url, src: url, loadParser: "loadTextures" });
}

/**
 * Shows a player's picture from the platform (a url) in the avatar once it loads.
 * With no url, or when it fails to load (or `isWanted` says no by then), the avatar keeps its picture.
 */
export function loadAvatar(avatar: UiAvatar, url: string, isWanted: () => boolean = () => true): void {
    if(!url)return;
    loadAvatarTexture(url)
        .then((texture: Texture) => {
            if(avatar.destroyed || !isWanted())return;
            avatar.setTexture(texture);
        })
        .catch(() => {});
}

/** The current player's avatar: the one they chose, else their platform picture, else the default one. */
export function showPlayerAvatar(avatar: UiAvatar): void {
    const chosen = getChosenAvatar();
    avatar.setTexture(findTextureByPath(`avatars/${chosen ?? DEFAULT_AVATAR}`));
    // A choice made while the picture loads wins over it.
    if(!chosen)loadAvatar(avatar, adapter.player.getAvatar(), () => !getChosenAvatar());
}
