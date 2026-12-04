import type { FrameName } from "../../res/resources";
import { storage } from "./storages/storage";
import { PLAYER_AVATAR_STORAGE_KEY } from "./storages/storageItems";

export type AvatarName = FrameName<"avatars">;

/** Avatars the player can choose from (origins/images/avatars), in the order of the picker. */
export const PLAYER_AVATARS: ReadonlyArray<AvatarName> = ["avatar_def", "avatar_1", "avatar_4", "avatar_5"];
/** Shown when the player chose none and the platform has no picture of them. */
export const DEFAULT_AVATAR: AvatarName = "avatar_def";

/** The avatar the player chose, or null when they chose none (the platform's picture is shown then). */
export function getChosenAvatar(): AvatarName | null {
    const name: string = String(storage.get(PLAYER_AVATAR_STORAGE_KEY) ?? "");
    return (PLAYER_AVATARS as ReadonlyArray<string>).includes(name) ? name as AvatarName : null;
}

/**
 * Keeps the player's choice: one of PLAYER_AVATARS, or null for their platform picture (no choice).
 * Listeners of storage.events (PLAYER_AVATAR_STORAGE_KEY) hear about it.
 */
export function chooseAvatar(name: AvatarName | null): void {
    if(getChosenAvatar() === name)return;
    storage.set(PLAYER_AVATAR_STORAGE_KEY, name ?? "");
    storage.save();
}
