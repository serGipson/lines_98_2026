import { GAME_CODE } from "../../constants";
import { LocalStorage } from "./localStorage";
import { RemoteStorage } from "./RemoteStorage";
import { VirtualStorage, NUMBER_TYPE, ARRAY_TYPE, STRING_TYPE, BOOLEAN_TYPE } from "./VirtualStorage";
import adapter from "../../../adapter";
import { Events } from "../events";
import { getParamsFromGET } from "../../helpingFunctiouns";

export const USER_ID_STORAGE_KEY: string = "user_id";
export const FIRST_START_STORAGE_KEY: string = "first_start";
export const LAST_START_STORAGE_KEY: string = "last_start";
export const TIME_IN_GAME_STORAGE_KEY: string = "time_in_game";

export const MUSIC_VOLUME_STORAGE_KEY: string = "music_volume";
export const SOUND_VOLUME_STORAGE_KEY: string = "sound_volume";

export const LEVEL_STORAGE_KEY: string = "level";
export const SCORE_STORAGE_KEY: string = "score";
export const LIFES_STORAGE_KEY: string = "lifes";
export const PIGGY_STORAGE_KEY: string = "piggy";
export const IS_USED_BEGINNERS_SET_STORAGE_KEY: string = "is_used_beginners_set";
export const LAST_TIME_OF_COINS_FREE_STORAGE_KEY: string = "last_time_of_coins_free";

export const ACHIVES_STORAGE_KEY: string = "achives";
export const REACHED_ACHIVES_STORAGE_KEY: string = "reached_achives";
export const SHOWN_ACHIVES_STORAGE_KEY: string = "shown_achives";

export const EXTRA_BUBBLES_STORAGE_KEY: string = "extra_bubbles";
export const HINT_STORAGE_KEY: string = "hint";
export const AUTO_COLLECT_STORAGE_KEY: string = "auto_collect";

export const EXTRA_LIFES_STORAGE_KEY: string = "extra_lifes";

export const SPEND_COINS_STORAGE_KEY: string = "spend_coins";
export const GAIN_COINS_STORAGE_KEY: string = "gain_coins";

export const DEPOSIT_HEARTS_STORAGE_KEY: string = "deposit_hearts";

export const DAYS_HISTORY_STORAGE_KEY: string = "days_history";

export const DID_USE_FREE_LIFES_STORAGE_KEY: string = "did_use_free_lifes";

export class Storage {
    private pref: string = GAME_CODE;

    private lastTimeInGame: number = 0;

    private pool: any = {
        [USER_ID_STORAGE_KEY]: {type: STRING_TYPE, value: ""},
        [FIRST_START_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},
        [LAST_START_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},
        [TIME_IN_GAME_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},

        [MUSIC_VOLUME_STORAGE_KEY]: {type: NUMBER_TYPE, value: 1},
        [SOUND_VOLUME_STORAGE_KEY]: {type: NUMBER_TYPE, value: 1},

        [LEVEL_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},
        [SCORE_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},
        [LIFES_STORAGE_KEY]: {type: ARRAY_TYPE, value: []},
        [PIGGY_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},
        [IS_USED_BEGINNERS_SET_STORAGE_KEY]: {type: BOOLEAN_TYPE, value: false},
        [LAST_TIME_OF_COINS_FREE_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},

        [ACHIVES_STORAGE_KEY]: {type: ARRAY_TYPE, value: []},
        [REACHED_ACHIVES_STORAGE_KEY]: {type: ARRAY_TYPE, value: []},
        [SHOWN_ACHIVES_STORAGE_KEY]: {type: ARRAY_TYPE, value: []},

        [EXTRA_BUBBLES_STORAGE_KEY]: {type: NUMBER_TYPE, value: 5},
        [HINT_STORAGE_KEY]: {type: NUMBER_TYPE, value: 5},
        [AUTO_COLLECT_STORAGE_KEY]: {type: NUMBER_TYPE, value: 5},

        [EXTRA_LIFES_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},

        [SPEND_COINS_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},
        [GAIN_COINS_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},

        [DEPOSIT_HEARTS_STORAGE_KEY]: {type: NUMBER_TYPE, value: 0},

        [DAYS_HISTORY_STORAGE_KEY]: {type: ARRAY_TYPE, value: []},

        [DID_USE_FREE_LIFES_STORAGE_KEY]: {type: BOOLEAN_TYPE, value: false},
    };

    private virtual: VirtualStorage;
    private local: LocalStorage;
    private remote: RemoteStorage;

    readonly events: Events = new Events();

    constructor() {
        this.virtual = new VirtualStorage(this.pool);
        this.local = new LocalStorage(this.pref);
        this.remote = new RemoteStorage();
    }

    public has(key: string): boolean {
        return this.virtual.has(key);
    }

    public get(key: string): any {
        return this.virtual.get(key);
    }

    public set(key: string, value: any): void {
        this.virtual.set(key, value);
        this.callEvent(key);
    }

    public add(key: string, value: any): void {
        this.virtual.add(key, value);
        this.callEvent(key);
    }

    public max(key: string, value: any): void {
        this.virtual.max(key, value);
        this.callEvent(key);
    }

    public min(key: string, value: any): void {
        this.virtual.min(key, value);
        this.callEvent(key);
    }

    public isEnough(key: string, value: any): boolean {
        return this.virtual.isEnough(key, value);
    }

    public async load(): Promise<any> {
        await adapter.init();
        this.initUserId();

        const keys: Array<string> = this.virtual.getKeysForLoad(),
            localData: any = this.local.getData(keys),
            saves: Array<any> = [];

        return this.remote.load(keys)
            .then((arr: Array<any>) => {
                if(arr && arr.length)saves.push(...arr);
                if(this.isOwner(localData))saves.push(localData);

                console.log("LOAD SAVES", {
                    saves,
                    localData,
                    keys
                });
            })
            .catch(() => {})
            //debug
            .finally(() => this.virtual.boot(saves))//getParamsFromGET("blank") ? [] : 
            .then(() => this.writeStartTime());
    }

    public save(): Promise<any> {
        this.localSave();
        return this.remoteSave();
    }

    public localSave(): void {
        this.writeTimeInGame();
        this.local.save(this.virtual.getData());
    }

    public remoteSave(): Promise<any> {
        return this.remote.save(this.virtual.getData());
    }

    private callEvent(key: string): void {
        this.events.emit(key, this.get(key));
    }

    private writeStartTime(): void {
        const t: number = Date.now();
    
        if(this.get(FIRST_START_STORAGE_KEY) <= 0) {
            this.set(FIRST_START_STORAGE_KEY, t);
        }
    
        this.set(LAST_START_STORAGE_KEY, t);

        this.startTimeInGame();
    }

    private startTimeInGame(): void {
        this.lastTimeInGame = Date.now();
    }

    private writeTimeInGame(): void {
        const t: number = Date.now(),
            delta: number = t - this.lastTimeInGame;
        if(t < 1)return;
        this.lastTimeInGame = t;
        this.add(TIME_IN_GAME_STORAGE_KEY, delta);
    }

    private initUserId(): void {
        this.set(USER_ID_STORAGE_KEY, adapter.player.getId());
    }

    private isOwner(data: any): boolean {
        if(!data)return false;
        const idFromData = data[USER_ID_STORAGE_KEY],
            actualId = this.get(USER_ID_STORAGE_KEY);
        return idFromData == actualId || (!idFromData && !actualId);
    }
};

export const storage = new Storage();