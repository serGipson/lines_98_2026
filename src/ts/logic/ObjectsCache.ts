export default class ObjectsCache {
    protected pool: object = {};

    constructor() {

    }
    
    public get(type: string): any {
        if(this.pool.hasOwnProperty(type) && this.pool[type].length > 0) {
            return this.pool[type].pop();
        }
        
        return false;
    }
    
    public put(obj: any, type: string): void {
        if(!this.pool.hasOwnProperty(type)) {
            this.pool[type] = [];
        }

        if(this.pool[type].find((elm: any) => elm === obj))return;
        
        this.pool[type].push(obj);
    }
    
    public clear(): void {
        this.pool = {};
    }
};