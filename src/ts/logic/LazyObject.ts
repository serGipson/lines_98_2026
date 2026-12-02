// Runs an async init function at most once at a time and caches its result.
// - Concurrent get() calls share the same in-flight attempt.
// - On success the result is cached forever.
// - On failure every waiter of that attempt is rejected and the object is reset,
//   so the NEXT explicit get() starts a new attempt. There is no automatic retry,
//   which means a permanently failing init cannot cause a retry loop.
export class LazyObject {
    private _completed: boolean = false;
    private _result: any;
    private pending: Promise<any> | null = null;

    constructor(readonly init: () => Promise<any>) {

    }

    public get(): Promise<any> {
        if(this._completed)return Promise.resolve(this._result);
        if(!this.pending)this.pending = this.act();
        return this.pending;
    }

    private act(): Promise<any> {
        // new Promise() also turns a synchronous throw inside init() into a rejection
        return new Promise((resolve) => resolve(this.init()))
            .then((result: any) => {
                this._completed = true;
                this._result = result;
                this.pending = null;
                return result;
            }, (error: any) => {
                this.pending = null;
                throw error;
            });
    }
};
