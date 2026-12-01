import { Sound } from "./sound";
import { MUSIC_VOLUME_STORAGE_KEY } from "../../logic/storages/storageItems";

export class Music {
    private sound: Sound;

    private musicKey: string = "";
    private musicId: number = 0;

    constructor(storageKey: string) {
        this.sound = new Sound(storageKey);
    }

    public play(key: string): void {
        this.stop();

        this.musicKey = key;

        this.musicId = this.sound.play({
            key,
            loop: true
        });
    }

    public stop(): void {
        if(!this.musicKey)return;
        this.sound.stop(this.musicKey, this.musicId);
        this.musicKey = "";
        this.musicId = 0;
    }

    public volumeTo(v: number, t: number): void {
        if(!this.musicKey)return;
        this.sound.volumeTo(this.musicKey, this.musicId, v, t);
    }

    public updateVolume(): void {
        this.sound.updateVolume();
        this.volumeTo(this.sound.getCommonVolume(), 0);
    }

    public add(name: string = "", url: string = ""): void {
        this.sound.add(name, url);
    }
};

export const music = new Music(MUSIC_VOLUME_STORAGE_KEY);