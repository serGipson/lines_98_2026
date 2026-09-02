import { cloneObject, formatDataTo } from "../../helpingFunctiouns";
import { Empty } from "../../interfaces";
import { serverTime } from "../serverTime";
import { TIME_IN_GAME_STORAGE_KEY } from "./storage";

export const NUMBER_TYPE: string = "number";
export const ARRAY_TYPE: string = "array";
export const STRING_TYPE: string = "string";
export const BOOLEAN_TYPE: string = "boolean";
export const OBJECT_TYPE: string = "object";

export type Item = {
    type: string,
    value: any
};

export const TIME_OF_SAVING_KEY: string = "time_of_saving";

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
            const preValue: any = save[key],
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

    public getKeysForLoad(): Array<string> {
        return this.getKeys().concat(TIME_OF_SAVING_KEY);
    }

    public initItem(key: string, v: any): void {
        const item: Item | Empty = this.getItem(key);
        if(!item)return;
        if(v === undefined || v === null)v = item.value;
        this.set(key, v);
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