import adapter from "../../../adapter";

export class RemoteStorage {
    constructor() {
        
    }

    public load(keys: Array<string>): Promise<Array<any>> {
        return adapter.storage.get(keys);
    }

    public save(data: any): Promise<any> {
        return adapter.storage.set(data)
            .catch((err: any) => {
                console.error("save error", err);
            });
    }
};