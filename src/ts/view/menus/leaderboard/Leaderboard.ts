import { Container, Graphics } from "pixi.js";
import { SECOND } from "../../../constants";
import UiContainer from "../../ui/adaptive/UiContainer";
import SpecialLoaderAnim from "../../ui/SpecialLoaderAnim";
import { LEADERBOARD_ITEM_CLASS_NAME, LeaderboardItem } from "./Item";
import { Point } from "../../../interfaces";
import { Ease } from "../../../animation";
import { animObj } from "../../../animation";
import { Tween } from "../../../animation";
import adapter from "../../../../adapter";
import { Entry } from "../../../../adapterInterfaces";
import { notifications } from "../../notifications";
import { localization } from "../../../logic/localization";
import { pixiBuilder } from "../../pixiBuilder";

const UPDATE_INTERVAL: number = SECOND * 2;

export class Leaderboard extends UiContainer {
    private pool: Array<LeaderboardItem> = [];
    private content: Container = new Container();
    private loader: SpecialLoaderAnim = new SpecialLoaderAnim();
    private graphics: Graphics = new Graphics();

    private timeOfLastUpdate: number = 0;

    constructor(readonly leaderboardId?: string) {
        super();
        this.content.addChild(this.graphics);
        this.addChild(this.content, this.loader);
    }

    public isEmpty(): boolean {
        return !this.pool.length;
    }

    public gener(arr: Array<Entry>): void {
        this.clear();

        console.log("gener", arr);

        if(!arr || !arr.length)return;

        arr.forEach((data: Entry) => {
            const item: LeaderboardItem = pixiBuilder.get(LEADERBOARD_ITEM_CLASS_NAME);
            item.setData(data);
            this.content.addChildAt(item, 0);
            this.pool.push(item);
        });

        this.resize();
    }

    public clear(): void {
        this.pool.forEach((el: LeaderboardItem) => {
            pixiBuilder.put(el);
        });
        this.pool.length = 0;
    }

    public update(): void {
        const now: number = Date.now();
        if(now - this.timeOfLastUpdate < UPDATE_INTERVAL)return;
        this.timeOfLastUpdate = now;
        
        this.playLoaderIfNeed();

        const end: any = () => {
            this.loader.stop();
            this.loader.visible = false;
        };

        /*
        this.test();
        end();
        return;
        //*/
        
        adapter.leaderboards.getEntries(this.leaderboardId)
            .then((entries: Array<Entry>) => this.gener(entries))
            .catch(() => {
                notifications.add({
                    title: localization.get("error"),
                    duration: SECOND
                });
            })
            .finally(end);
    }

    private playLoaderIfNeed(): void {
        if(!this.isEmpty())return;
        this.loader.play();
        this.loader.visible = true;
    }

    public resize(): void {
        this.arrange();
        this.loader.setSize(this.getWidth() * .2);
    }

    private arrange(): void {
        const w: number = this.getWidth(),
            h: number = this.getHeight(),
            c: number = this.pool.length,
            isDotsThere: (item: LeaderboardItem, i: number) => boolean = (item: LeaderboardItem, i: number): boolean => {
                return i > 0 && item.getRate() - this.pool[i - 1].getRate() > 1;
            },
            needDots: boolean = this.pool.some(isDotsThere),
            dotsHeight: number = 30,
            dy: number = Math.min(90, (h - (needDots ? dotsHeight : 0)) / c, w * .14),
            b: number = Math.min(dy * 0.15, 12),
            h1: number = dy - b;

        let y: number = h1 * .5;

        this.pool.forEach((item: LeaderboardItem, i: number) => {
            if(isDotsThere(item, i)) {
                y+=dotsHeight;
                this.drawDots(y - dy * 0.5 - b * 1.5, b * 0.55);
            }

            item.setSize(w, h1);
            item.position.set(0, y);
            y+=dy;
        });

        const d: number = y - h1 * .5;

        this.content.position.set(0, (h - d) * .5);
    }

    private drawDots(y: number = 0, r: number = 2): void {
        if(!this.graphics)return;

        this.graphics.clear();

        const w: number = this.getWidth();

        for(let i: number = 0, l: number = 5, dx: number = Math.min(r * 5, w * 0.5 / l), x0: number = -(l - 1) * dx * 0.5; i < l; i+=1) {
            this.graphics.circle(x0 + dx * i, y, r);
            //drawHexagon({gr: this.graphics, R: r, x: x0 + dx * i, y: y});
        }
        // One fill for all the dots drawn above.
        this.graphics.fill({ color: 0xffffff, alpha: 0.5 });
    }
    
    private test(): void {
        this.gener([
            {
                id: "0",
                avatar: "",
                title: "Ne Jora",
                score: 121000000,
                rank: 1
            },
            {
                id: "1",
                avatar: "",
                title: "Ne Jora",
                score: 12000000,
                rank: 2
            },
            {
                id: "2",
                avatar: "",
                title: "Ne Jora",
                score: 1100009,
                rank: 3
            },
            {
                id: "3",
                avatar: "",
                title: "Ne Jora",
                score: 54,
                rank: 33
            },
            {
                id: "4",
                avatar: "",
                title: "Ne Jora",
                score: 51,
                rank: 34
            },
            {
                id: "5",
                avatar: "",
                title: "Ne Jora",
                score: 35,
                rank: 35
            },
            {
                id: "",
                avatar: "",
                title: "Jora",
                score: 27,
                rank: 36
            },
            {
                id: "6",
                avatar: "",
                title: "Ne Jora",
                score: 25,
                rank: 37
            },
            {
                id: "8",
                avatar: "",
                title: "Ne Jora",
                score: 20,
                rank: 38
            },
            {
                id: "9",
                avatar: "",
                title: "Ne Jora",
                score: 10,
                rank: 39
            }
        ]);
    }

    public animShow({time = 500, wait = 0} : {time?: number, wait?: number}): Promise<any> {
        return new Promise((resolve) => {
            this.scale.set(0);
            Tween.get(this.scale, animObj)
                .wait(wait)
                .to({x: 1, y: 1}, time, Ease.backOut)
                .call(resolve);
        })
    }

    public animHide({time = 500, wait = 0} : {time?: number, wait?: number}): Promise<any> {
        return new Promise((resolve) => {
            Tween.get(this.scale, animObj)
                .wait(wait)
                .to({x: 0, y: 0}, time, Ease.backIn)
                .call(resolve);
        })
    }
};

function drawHexagon({gr, R, x, y}: {gr: Graphics, R: number, x: number, y: number}): void {
    for(let i: number = 0, l: number = 6; i < l; i++) {
        const angle: number = Math.PI * 2 * i / l,
            point: Point = {
                x: x + Math.cos(angle) * R,
                y: y + Math.sin(angle) * R
            };
        gr[i ? "lineTo" : "moveTo"](point.x, point.y);
    }
    gr.closePath();
    //gr.endFill();
}