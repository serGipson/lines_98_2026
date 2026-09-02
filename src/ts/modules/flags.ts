import adapter from "../../adapter";

export class Flags {
    public get(key: string): any {
        return adapter.getFlag(key);
    }

    public getBoolean(key: string): boolean {
        return [true, "yes", 1, "1", "true"].includes(this.get(key));
    }
};

export const flags: Flags = new Flags();