import { storage } from "../storages/storage";
import { LEVEL_PROGRESS_STORAGE_KEY } from "../storages/storageItems";
import { FieldData } from "./interfaces";

/** The game the player left unfinished, or null. */
export function loadSavedGame(): FieldData | null {
    const save: any = storage.get(LEVEL_PROGRESS_STORAGE_KEY);
    if(!Array.isArray(save?.matrix))return null;
    return save;
}

/** Keeps the game to continue it later; null forgets it (the game ended). */
export function saveGame(data: FieldData | null): void {
    storage.set(LEVEL_PROGRESS_STORAGE_KEY, data ?? {});
    storage.localSave();
}
