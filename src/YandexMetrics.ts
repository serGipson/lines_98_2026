import BaseAnalytics from "./BaseAnalytics";

const YANDEX_METRICS_ID: number = 105392020;

initYm();

function initYm(): void {
    const m: any = window,
        i: string = "ym";
    m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
    m[i].l=1*(Date.now());
    includeScript("https://mc.yandex.ru/metrika/tag.js");
}

function includeScript(src) {
    if(!src)return;
    for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === src) { return; }}
    const script = document.createElement("script");
    script.src = src;
    document.head.appendChild(script);
}

export default class YandexMetrics extends BaseAnalytics {
    private inited: Array<number> = [];

    public init(): void {
        if(this.inited.includes(YANDEX_METRICS_ID)) {
            return;
        }

        this.inited.push(YANDEX_METRICS_ID);

        this.send(YANDEX_METRICS_ID, "init", {
            clickmap:true,
            trackLinks:true,
            accurateTrackBounce:true
        });

        this.initNoscript(YANDEX_METRICS_ID);
    }

    private initNoscript(id: number): void {
        const div: any = document.createElement("div");
        div.innerHTML = `<img src="https://mc.yandex.ru/watch/${id}" style="position:absolute; left:-9999px;" alt="" />`;
        document.body.appendChild(div);
    }

    public reachGoal(goal: string): void {
        this.send(YANDEX_METRICS_ID, "reachGoal", goal);
    }

    public send(id: number, ...args: Array<any>): void {
        if(!this.inited.includes(id)) {
            console.warn("<YandexMetrics> not inited", id, ...args);
            this.init();
        }

        const ym: any = window["ym"];

        if(!ym) {
            console.warn("<YandexMetrics> ym is not defined", id, ...args);
            return;
        }

        try {
            console.log("<YandexMetrics> send", id, ...args);
            ym(id, ...args);
        } catch(e) {
            console.error("<YandexMetrics>", e);
        }
    }
};