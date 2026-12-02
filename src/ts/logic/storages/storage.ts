import { GAME_CODE } from "../../constants";
import { LocalStorage } from "./LocalStorage";
import { RemoteStorage } from "./RemoteStorage";
import { VirtualStorage } from "./VirtualStorage";
import adapter from "../../../adapter";
import { Events } from "../events";
import { FIRST_START_STORAGE_KEY, LAST_START_STORAGE_KEY, STORAGE_ITEMS, TIME_IN_GAME_STORAGE_KEY, USER_ID_STORAGE_KEY } from "./storageItems";
import { LazyModule } from "../LazyModule";

export class Storage extends LazyModule {
    private pref: string = GAME_CODE;

    private lastTimeInGame: number = 0;

    private pool: any = STORAGE_ITEMS;

    private virtual: VirtualStorage;
    private local: LocalStorage;
    private remote: RemoteStorage;

    readonly events: Events = new Events();

    constructor() {
        super();
        this.virtual = new VirtualStorage(this.pool);
        this.local = new LocalStorage(this.pref);
        this.remote = new RemoteStorage();
    }
    
    protected _init(): Promise<any> {
        return Promise.all([ adapter.init(), this.load() ]);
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