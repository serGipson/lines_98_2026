export class LazyObject {
    private _called: boolean = false;
    private _completed: boolean = false;
    private _result: any;
    private waiters: { resolve: (result: any) => void, reject: (error: any) => void }[] = [];

    constructor(readonly init: () => Promise<any>) {

    }

    public get(): Promise<any> {
        if(this._completed)return Promise.resolve(this._result);
        const promise: Promise<any> = this.newPromise();
        this.act();
        return promise;
    }

    private act(): void {
        if(this._called)return;
        this._called = true;
        
        this.init()
            .then((result: any) => {
                this.callWaiters(true, result);
            })
            .catch((error: any) => {
                this.callWaiters(false, error);
            });
    }

    private newPromise(): Promise<any> {
        return new Promise((resolve, reject) => {
            this.waiters.push({ resolve, reject });
        });
    }

    private callWaiters(isSuccess: boolean, result?: any): void {
        this._completed = true;
        this._result = result;

        this.waiters.forEach(waiter => {
            if(isSuccess)waiter.resolve(result);
            else waiter.reject(result);
        });

        this.waiters = [];
    }
};