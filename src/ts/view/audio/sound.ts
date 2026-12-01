import {Howl, Howler} from 'howler';
import { Empty, Point3D } from '../../interfaces';
import antiMuteIOS from './antiMuteIOS';
import { storage } from '../../logic/storages/storage';
import { SOUND_VOLUME_STORAGE_KEY } from '../../logic/storages/storageItems';
import adapter from '../../../adapter';
import { AUDIO_OFF_EVENT, AUDIO_ON_EVENT, PAUSE_EVENT, RESUME_EVENT } from '../../../adapterConstants';

const update: any = () => {
        const shouldMute = muted || !adapter.isSoundEnabled();
        Howler.mute(shouldMute);
    };

let muted: boolean = false;

adapter.init()
    .then(() => {
        [PAUSE_EVENT, RESUME_EVENT, AUDIO_OFF_EVENT, AUDIO_ON_EVENT].forEach((event: string) => {
            adapter.on(event, update);
        });
    });

export function muteAllSounds(): void {
    muted = true;
    update();
};

export function unmuteAllSounds(): void {
    muted = false;
    update();
};

antiMuteIOS("./sounds/silence.mp3");

export interface SoundUnitData {
    key: string,
    volume?: number,
    loop?: boolean,
    p3d?: Point3D
};

export class Sound {
    private pool: any = {};
    private commonVolume: number = 0;//0-1
    private maxVolume: number = 1;

    constructor(readonly storageKey: string) {
        //this.updateVolume();
    }

    public updateVolume(): void {
        this.setCommonVolume(storage.get(this.storageKey) * this.maxVolume);
    }

    public get(name: string = ""): any {
        return this.pool[name];
    }

    public add(name: string = "", url: string = ""): Promise<any> {
        if(!name)return Promise.resolve(undefined);

        return new Promise((resolve: any) => {
            const sound: any = new Howl({
                src: [url],
                onload: () => {
                    resolve(sound);
                },
                onerror: (e) => {
                    console.error(e);
                    resolve(undefined);
                }
            });

            this.pool[name] = sound;
        });
    }

    public setCommonVolume(v: number = 1): void {
        this.commonVolume = v;
    }

    public getCommonVolume(): number {
        return this.commonVolume;
    }

    public volumeTo(key: string, id: number, v: number, t: number): void {
        const sound: any = this.get(key);
        if(!sound)return;
        const commonVolume: number = this.getCommonVolume();
        if(commonVolume === 0) {
            sound.volume(0, id);
            return;
        }
        
        sound.fade(sound.volume(id), v * commonVolume, t, id);
    }

    public volume(key: string, v: number, id?: number): void {
        this.callFunc(key, "volume", v * this.getCommonVolume(), id);
    }

    public stop(key: string, id?: number): void {
        this.callFunc(key, "stop", id);
    }

    public pause(key: string, id?: number): void {
        this.callFunc(key, "pause", id);
    }

    public rate(key: string, rate: number, id?: number): void {
        this.callFunc(key, "rate", rate, id);
    }

    public seek(key: string, time: number, id?: number): void {
        this.callFunc(key, "seek", time, id);
    }

    private callFunc(key: string, func: string, ...args: Array<any>): void {
        const sound: any = this.get(key);
        if(!sound)return;
        sound[func](...args);
    }

    public play(data?: SoundUnitData | Empty): number {
        if(!data)return -1;
        const sound: any = this.get(data.key);
        if(!sound)return -1;
        const volume: number = (data.volume !== undefined ? data.volume : 1) * this.getCommonVolume(),
            _3d: Point3D | Empty = data.p3d;
        sound.loop(data.loop || false);
        sound.volume(volume * this.getCommonVolume());
        if(_3d)sound.pos(_3d.x, _3d.y, _3d.z);
        return sound.play();
    }
};

export const sound = new Sound(SOUND_VOLUME_STORAGE_KEY);