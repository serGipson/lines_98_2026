/**
 * Keeps objects for reuse, so often made views (balls, particles) aren't created
 * and garbage-collected all the time.
 *
 *     const ballPool = new Pool(() => new Ball(), (ball) => ball.clean());
 *     const ball = ballPool.get();
 *     ballPool.put(ball);
 */
export class Pool<T> {
    private readonly free: Array<T> = [];

    /**
     * @param create - Makes a new object when there is no free one.
     * @param clean - Brings an object back to its starting state when it is put back.
     */
    constructor(private readonly create: () => T, private readonly clean: (item: T) => void = () => undefined) {
    }

    /** A free object, or a new one. */
    public get(): T {
        return this.free.pop() ?? this.create();
    }

    /** Cleans the object and keeps it for the next get(); putting it twice keeps it once. */
    public put(item: T): void {
        if(this.free.includes(item))return;
        this.clean(item);
        this.free.push(item);
    }

    /** How many objects wait to be reused. */
    public get size(): number {
        return this.free.length;
    }
}
