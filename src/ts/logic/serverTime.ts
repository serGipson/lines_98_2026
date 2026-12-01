import { HOUR, MINUTE } from "../constants";
import { events } from "./events";
import { flags } from "./flags";

export const API_URL: string = "https://bbb.dra.games/api";

export const UPDATE_INTERVAL_MS: number = MINUTE * 10;
export const MAX_TIME_DIFF_MS: number = HOUR;

export interface Request {
    url: string;
    data?: any;
    contentType?: string;
    retries?: number;
    method?: string;
};

export class ServerTime {
    private serverTime: number = 0;
    private localTime: number = 0;

    constructor() {
        this.init();
    }

    public init(): Promise<any> {
        return this.update()
            .then(() => {
                this.initEvents();
            });
    }

    private initEvents(): void {
        events.on("update", () => {
            if(Math.abs(this.getDiffOfLastUpdate()) < MAX_TIME_DIFF_MS)return;
            this.update();
        });

        setInterval(() => {
            this.update();
        }, UPDATE_INTERVAL_MS);
    }

    public update(): Promise<any> {
        return server.time()
            .then((serverTime: number) => {
                this.serverTime = serverTime;
                this.localTime = Date.now();

                console.log("serverTime", {
                    serverTime: this.serverTime,
                    localTime: this.localTime,
                    get: this.get(),
                    diff: this.localTime - this.serverTime,
                });
            })
            .catch((e: any) => {
                console.error("ServerTime init error", e);
            });
    }

    public get(): number {
        return this.getDiffOfLastUpdate() + this.serverTime;
    }

    public getDiffOfLastUpdate(): number {
        return Date.now() - this.localTime;
    }
};

export class NoServerTime extends ServerTime {
    public init(): Promise<any> {
        return Promise.resolve();
    }

    public get(): number {
        return Date.now();
    }

    public update(): Promise<any> {
        return Promise.resolve();
    }
};

class Server {
    public api(): Promise<any> {
        return this.request({
            url: API_URL,
            data: {}
        });
    }

    public time(): Promise<any> {
        return this.api()
            .then((e: any) => e.timestamp);
    }

    public request(data: Request): Promise<any> {
        const defaultRequest: Request = {
            url: "",
            contentType: "application/json",
            retries: 0,
            data: null,
            method: "POST"
        };

        data = { ...defaultRequest, ...data };

        let retries: number = data.retries || 0;
        
        return new Promise((resolve: Function, reject: Function) => {
            const attempt = () => {
                this.requestAttempt(data)
                    .then((e: any) => {
                        resolve(e);
                    })
                    .catch((e: any) => {
                        if(retries > 0) {
                            retries--;
                            attempt();
                        } else {
                            reject(e);
                        }
                    });
            };

            attempt();
        });
    }

    private requestAttempt(data: Request): Promise<any> {
        console.log("requestAttempt", data);
        return fetch(data.url, {
                method: data.method,
                headers: {
                    "Content-Type": data.contentType || "application/json"
                },
                body: JSON.stringify(data.data)
            })
            .then((e: any) => e.json())
            .then((e: any) => {
                console.log("SERVER request success", {
                    ...data,
                    response: e
                });
                return e;
            })
            .catch((e: any) => {
                console.error("SERVER request error", {
                    ...data,
                    response: e
                });
                return Promise.reject(e);
            });
    }
};

export const server = new Server();
export const serverTime = flags.get("no_server_time") ? new NoServerTime() : new ServerTime();