import { cloneObject, formatDataTo } from "../../helpingFunctiouns";
import { Empty } from "../../interfaces";
import { serverTime } from "../serverTime";
import { RENAMED_STORAGE_KEYS, TIME_IN_GAME_STORAGE_KEY } from "./storageItems";
import { Item } from "./interfaces";
import { ARRAY_TYPE, NUMBER_TYPE, OBJECT_TYPE, STRING_TYPE, BOOLEAN_TYPE, TIME_OF_SAVING_KEY } from "./constants";

export class VirtualStorage {
    private storage: any = {};

    constructor(items: any) {
        this.initStorage(items);
    }

    public has(key: string): boolean {
        return this.getItem(key) !== undefined;
    }

    public get(key: string): any {
        const item: Item | Empty = this.getItem(key);
        if(!item)return undefined;
        const v: any = formatDataTo(item.value, item.type);
        return cloneObject(v);// || this.getDefValue(item.type);
    }

    public set(key: string, value: any): any {
        const item: Item | Empty = this.getItem(key);
        if(!item)return undefined;
        item.value = formatDataTo(value, item.type);
        return value;
    }

    public add(key: string, value: any): any {
        const item: Item | Empty = this.getItem(key);
        if(!item)return undefined;
        
        switch(item.type) {
            case ARRAY_TYPE:
                item.value.push(value);
                break;
            case NUMBER_TYPE:
                item.value = (Number(item.value) || 0) + (Number(value) || 0);
                break;
            case STRING_TYPE:
                item.value = String(item.value) + String(value);
                break;
            default:
                break;
        }
        return item.value;
    }

    public max(key: string, value: any): any {
        const item: Item | Empty = this.getItem(key);
        if(!item)return undefined;
        item.value = Math.max(item.value, value);
        return item.value;
    }

    public min(key: string, value: any): any {
        const item: Item | Empty = this.getItem(key);
        if(!item)return undefined;
        item.value = Math.min(item.value, value);
        return item.value;
    }

    public isEnough(key: string, value: number): boolean {
        if(!this.getItem(key))return false;
        return this.get(key) >= value;
    }

    public boot(saves: Array<any>): void {
        if(!saves || !saves.length)return;

        console.log("BOOT SAVES", saves);

        const save: any = saves.sort((a: any, b: any) => {
                return b[TIME_IN_GAME_STORAGE_KEY] - a[TIME_IN_GAME_STORAGE_KEY];
            })[0] || null;

        if(!save)return;

        this.getKeys().forEach((key: string) => {
            const item: Item | Empty = this.getItem(key);
            if(!item)return;
            const preValue: any = readSavedValue(save, key),
                isEmpty: boolean = preValue === undefined || preValue === null;
            item.value = (isEmpty ? item.value : formatDataTo(preValue, item.type)) || this.getDefValue(item.type);
        });
    }

    public getData(): any {
        return this.getKeys().reduce((res: any, key: string) => {
            const item: Item | Empty = this.getItem(key);
            if(!item)return;
            res[key] = this.prepareDataForSave(item.value, item.type);
            return res;
        }, {
            [TIME_OF_SAVING_KEY]: serverTime.get()
        });
    }

    public getKeys(): Array<string> {
        return Object.keys(this.storage);
    }

    /** The keys to ask saves for; old names of renamed keys too, so older saves still load. */
    public getKeysForLoad(): Array<string> {
        return this.getKeys().concat(Object.values(RENAMED_STORAGE_KEYS), TIME_OF_SAVING_KEY);
    }
    
    private initStorage(obj: any): void {
        if(!obj)return;
        Object.keys(obj).forEach((key: string) => {
            const preItem: Item = obj[key],
                preValue: any = preItem.value,
                type: string = preItem.type;
            this.storage[key] = {
                type,
                value: formatDataTo(preValue, type) || this.getDefValue(type)
            };
        });
    }

    private getItem(key: string): Item | Empty {
        return this.storage[key] || undefined;
    }

    private getDefValue(type: string = NUMBER_TYPE): any {
        switch(type) {
            case STRING_TYPE:
                return "";
            case OBJECT_TYPE:
                return {};
            case ARRAY_TYPE:
                return [];
            case BOOLEAN_TYPE:
                return false;
            default:
                return 0;
        }
    }

    private prepareDataForSave(data: any, type?: string): any {
        switch(type) {
            case ARRAY_TYPE:
            case OBJECT_TYPE:
                return JSON.stringify(data);
            case BOOLEAN_TYPE:
                return data ? "+" : "";
            default:
                return data;
        }
    }
};

/** A key's value in a save; a save older than the key's rename has it under the old name. */
function readSavedValue(save: any, key: string): any {
    const value: any = save[key],
        oldKey: string | undefined = RENAMED_STORAGE_KEYS[key];
    if((value === undefined || value === null) && oldKey)return save[oldKey];
    return value;
}
