import { Sound } from "./sound";
import { MUSIC_VOLUME_STORAGE_KEY } from "../../logic/storages/storageItems";
import { loader } from "../../logic/loader";
import type { SingleSoundName } from "../../../res/resources";

export class Music {
    private sound: Sound;

    private musicKey: SingleSoundName | "" = "";
    private musicId: number = 0;

    constructor(storageKey: string) {
        this.sound = new Sound(storageKey);
    }

    /** Plays a looped track; loads it first if its bundle isn't loaded yet. */
    public async play(key: SingleSoundName): Promise<void> {
        this.stop();
        this.musicKey = key;

        if (!this.sound.isLoaded(key)) {
            await loader.loadResources([key]);
            if (this.musicKey !== key) return; // another track was requested meanwhile
        }

        this.musicId = this.sound.play({ key, loop: true });
    }

    public stop(): void {
        if (!this.musicKey) return;
        this.sound.stop(this.musicKey, this.musicId);
        this.musicKey = "";
        this.musicId = 0;
    }

    public volumeTo(v: number, t: number): void {
        if (!this.musicKey) return;
        this.sound.volumeTo(this.musicKey, this.musicId, v, t);
    }

    public updateVolume(): void {
        this.sound.updateVolume();
    }
}

export const music = new Music(MUSIC_VOLUME_STORAGE_KEY);
