import adapter from "../../adapter";
import { HOUR, MINUTE } from "../constants";
import { events } from "./events";
import { flags } from "./flags";

export const UPDATE_INTERVAL_MS: number = MINUTE * 10;
/** The device clock went this far from the last update (sleep, a changed clock): update at once. */
export const MAX_TIME_DIFF_MS: number = HOUR;
/** Asks no more often than this, even when updates fail (no network, a blocked server). */
export const MIN_RETRY_INTERVAL_MS: number = MINUTE;

/**
 * Time of the platform's server (adapter.getServerTime), kept going by the device clock
 * between updates. Until the first answer it is the device time.
 */
export class ServerTime {
    private serverTime: number = 0;
    private localTime: number = 0;
    /** When the last request was made (Date.now()), whether it succeeded or not. */
    private lastAttemptTime: number = 0;
    private updating: Promise<void> | null = null;

    /** `now`: the device clock (tests give their own). */
    constructor(private readonly now: () => number = Date.now) {
        this.init();
    }

    public init(): Promise<void> {
        return this.update().then(() => this.initEvents());
    }

    private initEvents(): void {
        events.on("update", () => {
            if(Math.abs(this.getDiffOfLastUpdate()) < MAX_TIME_DIFF_MS)return;
            this.update();
        });

        setInterval(() => this.update(), UPDATE_INTERVAL_MS);
    }

    /** Asks the platform for its time; at most one request at a time and one per MIN_RETRY_INTERVAL_MS. */
    public update(): Promise<void> {
        if(this.updating)return this.updating;
        if(this.lastAttemptTime > 0 && this.now() - this.lastAttemptTime < MIN_RETRY_INTERVAL_MS)return Promise.resolve();
        this.lastAttemptTime = this.now();

        this.updating = adapter.init()
            .then(() => adapter.getServerTime())
            .then((serverTime: number) => {
                if(!Number.isFinite(serverTime) || serverTime <= 0)throw new Error(`Wrong server time: ${serverTime}`);
                this.serverTime = serverTime;
                this.localTime = this.now();
            })
            .catch((error: unknown) => {
                console.warn("ServerTime update error", error);
            })
            .finally(() => {
                this.updating = null;
            });
        return this.updating;
    }

    public get(): number {
        if(this.localTime === 0)return this.now();
        return this.getDiffOfLastUpdate() + this.serverTime;
    }

    public getDiffOfLastUpdate(): number {
        return this.now() - this.localTime;
    }
};

export class NoServerTime extends ServerTime {
    public init(): Promise<void> {
        return Promise.resolve();
    }

    public get(): number {
        return Date.now();
    }

    public update(): Promise<void> {
        return Promise.resolve();
    }
};

export const serverTime = flags.get("no_server_time") ? new NoServerTime() : new ServerTime();
