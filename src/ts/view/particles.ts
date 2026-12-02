import { Graphics, Text, Texture } from "pixi.js";
import { PI } from "../constants";
import { PIXI_GRAPHICS, PIXI_SPRITE, PIXI_TEXT } from "./pixiBuilder";
import { cloneObject, getRnd, getRndInteger } from "../helpingFunctiouns";
import { animObj, Ease, Tween } from "../animation";
import { Empty, Point } from "../interfaces";
import Spark from "./Spark";
import UiContainer from "./ui/adaptive/UiContainer";
import { pixiBuilder } from "./pixiBuilder";
import { loader } from "../logic/loader";
import { events } from "../logic/events";
import { UPDATE_EVENT } from "./stage";
import { toTextStyleOptions } from "./ui/adaptive/textStyle";

export interface PartsAnimData {
    count?: any,
    size?: any,
    size2?: any,
    radius?: any,
    time?: any,
    wait?: any,
    color?: any,
    speed?: any,
    alpha?: any,
    rotation?: any,
    speedRotation?: any,
    end?: any,
    L?: any,
    x?: any,
    y?: any,
    gravity?: any,
    slowdown?: any,
    self?: any,
    isLocal?: boolean,
    type?: string,
    texture?: string,
    frame?: string,
    anchor?: Point,
    lineStyle?: any,
    round?: number
};

export const PART_TYPE_CIRC: string = "circ";
export const PART_TYPE_IMAGE: string = "image";
export const PART_TYPE_RECT: string = "rect";
export const PART_TYPE_ROUNDED_RECT: string = "rounded_rect";
export const PART_TYPE_TRIANGLE: string = "triangle";

export const SPARK_CLASS_NAME: string = "Spark";

/**
 * Fills the shape just drawn on a particle and strokes it if the particle has a lineStyle.
 * lineStyle is passed to Graphics.stroke() as is ({ width, color, alpha, alignment });
 * note that in PixiJS 8 alignment 1 means inside and 0 outside (the opposite of v7).
 */
function fillPart(part: Graphics, data: { color?: any, lineStyle?: any }): void {
    part.fill({ color: data.color, alpha: 1 });
    if(data.lineStyle)part.stroke(data.lineStyle);
}

export class Particles extends UiContainer {
    private pool: Array<any> = [];

    private defAnim: PartsAnimData = {
        x: 0,
        y: 0,
        count: 0,
        size: 0,
        radius: 0,
        time: 0,
        wait: 0,
        color: 0xffffff,
        speed: 0,
        isLocal: false,
        alpha: 1,
        rotation: 0,
        slowdown: 0,
        end: {
            alpha: 0
        },
        L: {min: 0, max: PI * 2}
    };

    constructor() {
        super();
        this.init();
    }

    private init(): void {
        this.initEvents();

        pixiBuilder.initClass(SPARK_CLASS_NAME, {
            cl: Spark,
            cleaner: (el: Spark) => {
                el.clear();
            },
            generator: () => {
                return new Spark();
            }
        });
    }

    private initEvents(): void {
        events.on(UPDATE_EVENT, this.update.bind(this));
    }

    public convert(self: any, p: Point): Point {
        if(!p)return {x: 0, y: 0};
        if(!self)return p;

        if(!self.getGlobalPosition)return p;

        // Fresh global position (PixiJS 8 updates worldTransform only while rendering).
        const g: { x: number, y: number } = self.getGlobalPosition();

        return {
            x: g.x,
            y: g.y
        };
    }

    public matchScale(): number {
        //match
        return 1;
    }

    public sparksAnim(p0: Point = {x: 0, y: 0}, p1: Point = {x: 0, y: 0}, r: number = 100, t: number = 500, wt: number = 0): Promise<any> {
        const spark: Spark = pixiBuilder.get(SPARK_CLASS_NAME);
        this.addChild(spark);
        spark.position.set(p0.x, p0.y);
        spark.setSize(r);
        spark.play();
        return this.collectAnim(spark, p1, t, wt)
            .then(() => {
                if(spark.parent)spark.parent.removeChild(spark);
                spark.scale.set(1);
                spark.stop();
                pixiBuilder.put(spark);
                return Promise.resolve();
            });
    }

    public textAnim(str: string = "+", p: Point = {x: 0, y: 0}, t: number = 1000, style: any = {}): Promise<any> {
        style = style || {};

        return new Promise(() => {
            const text: Text = pixiBuilder.get(PIXI_TEXT),
                defStyle: any = {
                    fill: 0xffffff,
                    fontSize: 28,
                    fontFamily: "MPLUS-Bold",
                };

            text.style = toTextStyleOptions(Object.keys(style).reduce((iter: any, key: string) => {
                iter[key] = style[key];
                return iter;
            }, defStyle));
            text.text = String(str) || "";
            text.anchor.set(0.5);
            text.scale.set(0);
            text.position.set(p.x, p.y);

            this.addChild(text);

            Tween.get(text, animObj)
                .wait(t * 0.8)
                .to({alpha: 0}, t * 0.2)
                .call(() => {
                    pixiBuilder.put(text);
                });

            Tween.get(text.position, animObj)
                .to({y: p.y - 100}, t, Ease.quadOut);

            Tween.get(text.scale, animObj)
                .to({x: 1, y: 1}, t * 0.2, Ease.backOut)
                .call(() => {
                    text.scale.set(1);
                });
        });
    }

    private searchScale(obj: any): number {
        if(!obj)return 1;
        return obj.scale.x * this.searchScale(obj.parent);
    }

    public collectAnim(obj: any, p: Point, t: number = 700, wt: number = 0, func: any = Ease.backIn, s?: number | Empty): Promise<any> {
        if(!obj || !p)return Promise.resolve();

        return new Promise((resolve: any) => {
            const ts: any = this.getWorldTransform(obj);
            obj.position.set(ts.x, ts.y);
            obj.scale.set(ts.s);
            this.addChild(obj);

            Tween.get(obj, animObj)
                .wait(wt)
                .to({y: p.y}, t, func);

            Tween.get(obj)
                .wait(wt)
                .to({x: p.x}, t)
                .call(resolve);

            if(s) {
                Tween.get(obj.scale, animObj)
                    .wait(wt)
                    .to({x: s, y: s}, t, Ease.quadIn);
            }
        });
    }

    private matchNumber(opts: any): number {
        if(!opts)return 0;

        if(Array.isArray(opts)) {
            if(!opts.length)return 0;
            return opts[getRndInteger(0, opts.length - 1)];
        } else if(typeof opts === "number") {
            return opts;
        } else if(opts.min !== undefined && opts.max !== undefined) {
            return getRnd(opts.min, opts.max);
        }

        return 0;
    }

    private checkValue(v: any, def: any): any {
        return v === undefined ? def : v;
    }

    private generDataForPart(data: PartsAnimData, ts: any): PartsAnimData {
        const res: PartsAnimData = {};

        Object.keys(data).forEach((key: string) => {
            if(key === "count")return;

            if(typeof data[key] === "string" || key === "lineStyle" || key === "isLocal" || key === "self") {
                res[key] = data[key];
            } else {
                res[key] = key === "end" ? this.generDataForPart(data[key], ts) : this.matchNumber(data[key]);
            }
        });

        res["x"]*=ts.s;
        res["x"]+=ts.x;
        res["y"]*=ts.s;
        res["y"]+=ts.y;
        res["radius"]*=ts.s;
        res["size"]*=ts.s;
        if(res["size2"] !== undefined)res["size2"]*=ts.s;
        res["speed"]*=ts.s;
        res["gravity"]*=ts.s;
        res["slowdown"]*=ts.s;

        if(res["round"])res["round"]*=ts.s;

        return res;
    }

    public anim(data: PartsAnimData): void {
        Object.keys(this.defAnim).forEach((key: string) => {
            data[key] = this.checkValue(data[key], cloneObject(this.defAnim[key]));
        });

        const getTs: any = () => {
            return data.isLocal ? {x: 0, y: 0, s: 1} : this.getWorldTransform(data.self);
        };

        const ts: any = getTs();

        for(let i: number = 0, l: number = this.matchNumber(data.count); i < l; i+=1) {
            const prtData: PartsAnimData = this.generDataForPart(data, ts);
            if(prtData.wait) {
                setTimeout(() => {
                    this.gener(this.generDataForPart(data, getTs()));
                }, prtData.wait);
            } else {
                this.gener(prtData);
            }
        }
    }

    public getWorldTransform(obj: any): any {
        if(!obj)return {
            x: 0,
            y: 0,
            s: 1
        };

        // In PixiJS 8 worldTransform is refreshed only while rendering; getGlobalPosition()
        // computes the position from the parent chain right now (v7 code called updateTransform() first).
        const global: { x: number, y: number } = obj.getGlobalPosition();

        return {
            x: global.x,
            y: global.y,
            s: this.searchScale(obj)
        };
    }

    private gener(data: PartsAnimData): void {
        if(!data)return;

        const D: number = Math.max(data.size, data.end.size || 0),
            R: number = D * 0.5,
            D2: number = Math.max(data.size2 || data.size, data.end.size2 || data.end.size || 0),
            R2: number = D2 * 0.5,
            cos: number = Math.cos(data.L),
            sin: number = Math.sin(data.L),
            t: number = data.time,
            wait: number = t * (data.end?.wait !== undefined ? data.end.wait : 0),
            dt: number = Math.max(0, t - wait);
        let scale: number = 1;


        //types: circle, rect, triangle, light, img

        //gener part
        let part: any = null;

        switch(data.type) {
            case PART_TYPE_IMAGE:
                part = pixiBuilder.get(PIXI_SPRITE);
                part.texture = loader.findTexture(data.texture || "", data.frame) || Texture.EMPTY;
                const anchor: Point = data.anchor || {x: 0.5, y: 0.5};
                part.anchor.set(anchor.x === undefined ? 0.5 : anchor.x, anchor.y === undefined ? 0.5 : anchor.y);
                scale = Math.min(D / part.width, D2 / part.height);
                break;
            case PART_TYPE_RECT:
                part = pixiBuilder.get(PIXI_GRAPHICS);
                part.rect(-R, -R2, D, D2);
                fillPart(part, data);
                break;
            case PART_TYPE_ROUNDED_RECT:
                part = pixiBuilder.get(PIXI_GRAPHICS);
                part.roundRect(-R, -R2, D, D2, data.round || 0);
                fillPart(part, data);
                break;
            case PART_TYPE_TRIANGLE:
                part = pixiBuilder.get(PIXI_GRAPHICS);
                part.moveTo(0, -R2);
                part.lineTo(R, R2);
                part.lineTo(-R, R2);
                part.closePath();
                fillPart(part, data);
                break;
            default:
                part = pixiBuilder.get(PIXI_GRAPHICS);
                if(Math.abs(R - R2) > Number.EPSILON) {
                    part.ellipse(0, 0, R, R2);
                } else {
                    part.circle(0, 0, R);
                }
                fillPart(part, data);
                break;
        }

        if(!part)return;

        part["G_anim"] = {
            g: data.gravity || 0,
            slowdown: data.slowdown || 0,
            t: t,
            maxT: t,
            dr: data.speedRotation,
            dx: data.speed * cos,
            dy: data.speed * sin,
            wait: wait,
            ds: data.end.size !== undefined ? (scale * (data.end.size / D - data.size / D) / dt) : 0,
            da: data.end.alpha !== undefined ? ((data.end.alpha - data.alpha) / dt) : 0
        };
        part.position.set(data.x + cos * data.radius, data.y + sin * data.radius);

        part.alpha = data.alpha;
        part.scale.set(scale * (data.size || 0) / D);
        part.rotation = data.rotation;

        this.add(part);
        if(data.isLocal && data.self) {
            data.self.addChild(part);
        } else {
            this.addChild(part);
        }
    }

    private add(prt: Graphics): void {
        if(!prt)return;
        this.pool.push(prt);
    }

    private remove(prt: Graphics): void {
        if(!prt)return;

        const n: number = this.pool.indexOf(prt);

        if(n >= 0)this.pool.splice(n, 1);

        this._remove(prt);
    }

    private _remove(prt: Graphics): void {
        if(!prt)return;
        pixiBuilder.put(prt);
    }

    public clear(): void {
        this.pool.forEach(this._remove.bind(this));
        this.pool.length = 0;
    }

    public update(dt: number): void {
        const removes: Array<Graphics> = [];

        this.pool.forEach((prt: Graphics) => {
            if(!prt || !prt["G_anim"])return;

            const anim: any = prt["G_anim"],
                k: number = dt / 1000;

            //update
            //position
            anim.dy+=anim.g*k;
            if(anim.slowdown) {
                anim.dy-=anim.dy * anim.slowdown * k;
                anim.dx-=anim.dx * anim.slowdown * k;
            }

            prt.position.set(prt.position.x + anim.dx * k, prt.position.y + anim.dy * k);

            prt.rotation+=(anim.dr || 0)*k;

            if((anim.maxT - anim.t) >= anim.wait) {
                //alpha
                if(anim.da)prt.alpha+=anim.da*dt;
                //scale
                if(anim.ds)prt.scale.set(prt.scale.x + anim.ds * dt);
            }

            //check
            anim.t-=dt;
            if(anim.t <= 0)removes.push(prt);
        });

        removes.forEach((prt: Graphics) => {
            this.remove(prt);
        });
    }
};

export const particles: Particles = new Particles();