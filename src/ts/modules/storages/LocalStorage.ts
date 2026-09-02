import adapter from "../../../adapter";

export class LocalStorage {
    private storage: any = null;

    private cache: any = {};

    constructor(readonly pref: string = "") {
        this.init();
    }

    private init(): void {
        adapter.init()
            .then(() => {
                this.storage = adapter.storage.getLocalStorage();
            })
            .catch((e: any) => {
                console.error(e);
            });
    }

    public getData(keys: Array<string>): any {
        if(!this.storage)return {};
        return keys.reduce((data: any, key: string) => {
            const value: any = this.storage.getItem(this.generItemName(key));
            this.cache[key] = value;
            data[key] = value;
            return data;
        }, {});
    }

    public save(data: any): void {
        if(!this.storage)return;
        try {
            Object.keys(data).forEach((key: string) => {
                if(this.cache[key] === data[key])return;
                this.cache[key] = data[key];
                this.storage.setItem(this.generItemName(key), data[key]);
            });
        } catch(e) {
            console.error(e);
        }
    }

    private generItemName(key: string): string {
        return "G_" + this.pref + "_" + key;
    }
};