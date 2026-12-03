import { Container, Graphics, Sprite, Texture } from "pixi.js";
import { PI } from "../constants";
import { cloneObject, getRnd, getRndInteger } from "../helpingFunctiouns";
import { Point } from "../interfaces";
import { Pool } from "./pool";
import { loader } from "../logic/loader";
import { events } from "../logic/events";
import { UPDATE_EVENT } from "./stage";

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

/**
 * Fills the shape just drawn on a particle and strokes it if the particle has a lineStyle.
 * lineStyle is passed to Graphics.stroke() as is ({ width, color, alpha, alignment });
 * note that in PixiJS 8 alignment 1 means inside and 0 outside (the opposite of v7).
 */
function fillPart(part: Graphics, data: { color?: any, lineStyle?: any }): void {
    part.fill({ color: data.color, alpha: 1 });
    if(data.lineStyle)part.stroke(data.lineStyle);
}

/** Position and scale of an object on the stage. */
export interface WorldTransform extends Point {
    s: number;
}

type Part = Sprite | Graphics;

/** Back to a fresh particle: off the stage, default transform. */
function resetPart(part: Part): void {
    part.removeFromParent();
    part.position.set(0);
    part.scale.set(1);
    part.alpha = 1;
    part.rotation = 0;
    part.visible = true;
    delete (part as any)["G_anim"];
}

const spritePool: Pool<Sprite> = new Pool(() => new Sprite(), (sprite: Sprite) => {
    resetPart(sprite);
    sprite.texture = Texture.EMPTY;
    sprite.anchor.set(0);
});
const graphicsPool: Pool<Graphics> = new Pool(() => new Graphics(), (graphics: Graphics) => {
    resetPart(graphics);
    graphics.clear();
});

export class Particles extends Container {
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
    }

    private initEvents(): void {
        events.on(UPDATE_EVENT, this.update.bind(this));
    }

    private searchScale(obj: any): number {
        if(!obj)return 1;
        return obj.scale.x * this.searchScale(obj.parent);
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

    public getWorldTransform(obj: any): WorldTransform {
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
                part = spritePool.get();
                part.texture = loader.findTexture(data.texture || "", data.frame) || Texture.EMPTY;
                const anchor: Point = data.anchor || {x: 0.5, y: 0.5};
                part.anchor.set(anchor.x === undefined ? 0.5 : anchor.x, anchor.y === undefined ? 0.5 : anchor.y);
                scale = Math.min(D / part.width, D2 / part.height);
                break;
            case PART_TYPE_RECT:
                part = graphicsPool.get();
                part.rect(-R, -R2, D, D2);
                fillPart(part, data);
                break;
            case PART_TYPE_ROUNDED_RECT:
                part = graphicsPool.get();
                part.roundRect(-R, -R2, D, D2, data.round || 0);
                fillPart(part, data);
                break;
            case PART_TYPE_TRIANGLE:
                part = graphicsPool.get();
                part.moveTo(0, -R2);
                part.lineTo(R, R2);
                part.lineTo(-R, R2);
                part.closePath();
                fillPart(part, data);
                break;
            default:
                part = graphicsPool.get();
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

    private _remove(prt: Part): void {
        if(!prt)return;
        if(prt instanceof Sprite)spritePool.put(prt);
        else graphicsPool.put(prt);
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