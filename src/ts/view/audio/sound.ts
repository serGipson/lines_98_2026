import { sound as pixiSound, type IMediaInstance } from "@pixi/sound";
import { Ticker } from "pixi.js";
import { Empty } from "../../interfaces";
import antiMuteIOS from "./antiMuteIOS";
import { storage } from "../../logic/storages/storage";
import { SOUND_VOLUME_STORAGE_KEY } from "../../logic/storages/storageItems";
import adapter from "../../../adapter";
import { AUDIO_OFF_EVENT, AUDIO_ON_EVENT, PAUSE_EVENT, RESUME_EVENT } from "../../../adapterConstants";
import type { SoundName } from "../../../res/resources";
import { loader } from "../../logic/loader";

const update = (): void => {
    const shouldMute = muted || !adapter.isSoundEnabled();
    if (shouldMute) pixiSound.muteAll();
    else pixiSound.unmuteAll();
};

let muted: boolean = false;

adapter.init().then(() => {
    [PAUSE_EVENT, RESUME_EVENT, AUDIO_OFF_EVENT, AUDIO_ON_EVENT].forEach((event: string) => {
        adapter.on(event, update);
    });
});

export function muteAllSounds(): void {
    muted = true;
    update();
}

export function unmuteAllSounds(): void {
    muted = false;
    update();
}

antiMuteIOS("./sounds/silence.mp3");

export interface SoundUnitData {
    /** A single sound or an audio sprite clip (available once its bundle is loaded). */
    key: SoundName;
    volume?: number;
    loop?: boolean;
}

/**
 * A group of sounds with a common volume (sounds / music each have their own setting).
 * Sounds come from the loaded AssetPack bundles; play() returns an id for stop/volume calls.
 */
export class Sound {
    private commonVolume: number = 0; // 0-1
    private maxVolume: number = 1;
    private lastId: number = 0;
    private instances: Map<number, { key: string; instance: IMediaInstance; volume: number }> = new Map();

    constructor(readonly storageKey: string) {}

    public updateVolume(): void {
        this.setCommonVolume(storage.get(this.storageKey) * this.maxVolume);
    }

    public setCommonVolume(v: number = 1): void {
        this.commonVolume = v;
        this.instances.forEach((data) => {
            data.instance.volume = data.volume * v;
        });
    }

    public getCommonVolume(): number {
        return this.commonVolume;
    }

    public isLoaded(key: SoundName): boolean {
        return pixiSound.exists(loader.getClipSprite(key) ?? key);
    }

    public play(data?: SoundUnitData | Empty): number {
        if (!data) return -1;
        if (!this.isLoaded(data.key)) {
            console.warn(`Sound not loaded: ${data.key}`);
            return -1;
        }
        const volume = data.volume !== undefined ? data.volume : 1;
        // A clip is played from its audio sprite: play("sfx", { sprite: "click" }).
        const sprite = loader.getClipSprite(data.key);
        const result = pixiSound.play(sprite ?? data.key, {
            volume: volume * this.getCommonVolume(),
            loop: data.loop || false,
            ...(sprite ? { sprite: data.key } : {}),
        });
        // A loaded sound returns the instance right away; a promise means it's still decoding.
        if (result instanceof Promise) return -1;

        const id = ++this.lastId;
        this.instances.set(id, { key: data.key, instance: result, volume });
        const forget = () => this.instances.delete(id);
        result.on("end", forget);
        result.on("stop", forget);
        return id;
    }

    public stop(key: string, id?: number): void {
        if (id !== undefined) {
            this.instances.get(id)?.instance.stop();
            return;
        }
        this.instances.forEach((data) => {
            if (data.key === key) data.instance.stop();
        });
    }

    public volume(key: string, v: number, id?: number): void {
        this.instances.forEach((data, instanceId) => {
            if (data.key !== key || (id !== undefined && id !== instanceId)) return;
            data.volume = v;
            data.instance.volume = v * this.getCommonVolume();
        });
    }

    /** Fades an instance to `v` (0-1, relative to the common volume) over `t` ms. */
    public volumeTo(key: string, id: number, v: number, t: number): void {
        const data = this.instances.get(id);
        if (!data || data.key !== key) return;
        const from = data.instance.volume;
        const to = v * this.getCommonVolume();
        data.volume = v;
        if (t <= 0 || to === 0 && this.getCommonVolume() === 0) {
            data.instance.volume = to;
            return;
        }
        let elapsed = 0;
        const step = (ticker: Ticker) => {
            elapsed += ticker.deltaMS;
            const k = Math.min(1, elapsed / t);
            data.instance.volume = from + (to - from) * k;
            if (k >= 1 || !this.instances.has(id)) Ticker.shared.remove(step);
        };
        Ticker.shared.add(step);
    }
}

export const sound = new Sound(SOUND_VOLUME_STORAGE_KEY);
