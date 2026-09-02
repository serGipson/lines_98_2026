import { SECOND } from "./constants";

console.log("!!!!!!!!!!!!!!!!!!DEBUG!!!!!!!!!!!!!!!!!!!!");

const HOST = "wss://bbb.dra.games/";
const EXPIRED_CODE = 4000;

export default class Session {
    private websocket: WebSocket | null = null;
    private pingsInterval: any = null;
    private isOpen: boolean = false;

    constructor() {

    }

    public getSessionId(): string {
        const userId: string = "hkiEuoh8GB+8txuU0+o39rqwWK/u4uSXgCC1tRR8/lU=",
            gameCode: string = "CARDS_JIG_Yandex";
        return gameCode + "_" + userId;
    }

    public open(): void{
        console.log("OPEN SESSION");

        if(!this.isOpen) {
            this.isOpen = true;
            this.openWebsocket();
        }
    }

    public close(): void {
        this.closeWebsocket();
    }

    private openWebsocket(): void {
        //
        const websocket = new WebSocket(HOST + "?session_id=" + this.getSessionId());
        //new WebSocket(HOST, this.getSessionId());
        websocket.onopen = () => {
            console.log("Session websocket opened");
            this.runPingsInterval();
        };
        websocket.onmessage = (event) => {
            console.log("Session websocket message", event);
        };
        websocket.onclose = (event) => {
            console.log("Session websocket closed", event);
            this.onClose(event?.code === EXPIRED_CODE);
        };
        websocket.onerror = (event) => {
            console.error("Session websocket error", event);
            this.closeWebsocket();
        };
        this.websocket = websocket;
    }

    private closeWebsocket(): void {
        if(!this.websocket)return;
        this.websocket.close();
        this.websocket = null;
    }

    private onClose(isExpired: boolean): void {
        this.websocket = null;
        this.clearPingsInterval();

        if(isExpired) {
            //
            console.log("-----------------------------------------------------------------");
            console.log("OPA!");
        } else {
            setTimeout(() => {
                this.openWebsocket();
            }, SECOND);
        }
    }

    private runPingsInterval(): void {
        this.clearPingsInterval();
        this.pingsInterval = setInterval(() => {
            if(!this.websocket)return;
            this.websocket.send('{"type":"ping"}');
        }, SECOND * 30);
    }

    private clearPingsInterval(): void {
        if(this.pingsInterval)clearInterval(this.pingsInterval);
        this.pingsInterval = null;
    }
};

function startNewSession(): void {
    const session: Session = new Session();
    session.open();
}

startNewSession();

/*private test(): void {
    console.log("test");

    this.getData().then((gameData: any) => {
        const calendarData: any = parseJSON(gameData.calendar);
        console.log("test game data", gameData);
        console.log("calendar", calendarData);
        calendarData.completedDaysCount = 10;
        gameData.calendar = JSON.stringify(calendarData);

        return this.setData(gameData);
    })
    .catch((error: any) => {
        console.error("test error", error);
    });
}

private getData(): Promise<any> {
    return fetch("https://bbb.dra.games/api/get-data", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            game_code: "CARDS_JIG_Ok",
            player_id: "543818037406"
        })
    }).then((response: Response) => response.json())
    .then((e: any) => {
        console.log("getData", e.data.game_data);
        return parseJSON(e.data.game_data);
    });
}

private setData(data: any): Promise<any> {
    return fetch("https://bbb.dra.games/api/save-data", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            game_code: "CARDS_JIG_Ok",
            player_id: "173758345138",
            game_data: JSON.stringify(data)
        })
    }).then((response: Response) => response.json())
    .then((e: any) => {
        return parseJSON(e.data.game_data);
    });
}
    */