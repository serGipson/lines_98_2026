import { LazyObject } from "./LazyObject";

// Base class for modules that need a one-time async initialization.
// Subclasses implement _init(); callers use init(), which runs _init() once
// and shares the same result with every caller.
export abstract class LazyModule {
    private lazyObject: LazyObject = new LazyObject(() => {
        return this._init();
    });

    public init(): Promise<void> {
        return this.lazyObject.get();
    }

    protected abstract _init(): Promise<any>;
}
