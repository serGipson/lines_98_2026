import { Container, Graphics, Sprite, Text, Texture } from "pixi.js";
import { Empty, Point } from "../interfaces";
import ObjectsCache from "../logic/ObjectsCache";
import { Tween } from "../animation";
import { loader } from "../logic/loader";
import { toTextStyleOptions } from "./ui/adaptive/textStyle";

export interface ClassData {
    cl?: any,
    generator?: any,
    cleaner?: any,
    init?: any
};

export interface ISoftPoint {
    x?: number,
    y?: number
};

export interface IPixiJson {
    type: string,
    position?: ISoftPoint,
    scale?: ISoftPoint,
    anchor?: ISoftPoint,
    alpha?: number,
    visible?: boolean,
    rotation?: number,
    operations?: Array<IOperation>,
    children?: Array<IPixiJson>,
    texture?: string,
    frame?: string
}

export interface IOperation {
    func: string,
    options?: Array<any>
};

export interface WorldTransform extends Point {
    s: number,
    sy?: number
};

export const PIXI_CONTAINER: string = "Container";
export const PIXI_TEXT: string = "Text";
export const PIXI_SPRITE: string = "Sprite";
export const PIXI_GRAPHICS: string = "Graphics";

export const DEFAULT_CLEANER: any = (el: any) => {
    if(!el)return;
    if(el.parent)el.parent.removeChild(el);
    if(el.clear) {
        el.clear();
    } else if(el.clean) {
        el.clean();
    }
};

export const DEFAULT_GENERATOR: any = (cl: any, game: any) => {
    return new cl(game);
};

export const DEFAULT_INIT: any = () => {};

export class PixiBuilder extends ObjectsCache {
    private markName: string = "gipi_smart_builder_key";

    private cleaners: any = {

    };

    private generators: any = {

    };

    private classes: any = {

    };

    private inits: any = {

    };

    constructor() {
        super();
        this.initPIXI();
    }

    private initPIXI(): void {
        const data: any = {
            pixiElem: {
                cleaner: (el: any) => {
                    if(el.parent?.removeChild)el.parent.removeChild(el);
                    if(el.position?.set)el.position.set(0);
                    if(el.anchor?.set)el.anchor.set(0);
                    if(el.scale?.set)el.scale.set(1);
                    el.alpha = 1;
                    el.rotation = 0;

                    el.visible = true;

                    el.cursor = undefined;
                    el.eventMode = "passive";
                    el.removeAllListeners();
        
                    if(el.children && el.children.length) {
                        el.children.slice(0).forEach((sub: any) => this.put(sub));
                    }
                    el.children.length = 0;

                    //Tween
                    ([el, el.position, el.scale]).forEach((el: any) => {
                        if(el)Tween.removeTweens(el);
                    });
                }
            },
            [PIXI_GRAPHICS]: {
                cl: Graphics,
                cleaner: (el: Graphics) => {
                    el.clear();
                    this.getCleaner("pixiElem")(el);
                },
                generator: () => {
                    return new Graphics();
                }
            },
            [PIXI_TEXT]: {
                cl: Text,
                cleaner: (el: Text) => {
                    el.text = "";
                    el.style = {};
                    this.getCleaner("pixiElem")(el);
                },
                init: (text: Text, str: string, style: any) => {
                    text.text = String(str);
                    text.style = toTextStyleOptions(style || {});
                },
                generator: () => {
                    return new Text({ text: "" });
                }
            },
            [PIXI_SPRITE]: {
                cl: Sprite,
                cleaner: (el: Sprite) => {
                    el.texture = Texture.EMPTY;
                    this.getCleaner("pixiElem")(el);
                },
                generator: () => {
                    return new Sprite();
                },
                init: (el: Sprite, texture?: Texture) => {
                    if(texture)el.texture = texture;
                }
            },
            [PIXI_CONTAINER]: {
                cl: Container,
                cleaner: (el: Container) => {
                    this.getCleaner("pixiElem")(el);
                },
                generator: () => {
                    return new Container();
                }
            }
        };

        Object.keys(data).forEach((type: string) => {
            this.initClass(type, data[type]);
        });
    }

    public initClass(type: string, data: ClassData): void {
        if(!type || !data)return;

        this.addClass(type, data.cl);
        this.addGenerator(type, data.generator);
        this.addCleaner(type, data.cleaner);
        this.addInit(type, data.init);
    }

    public getInit(type: string): any {
        return this.inits[type] || null;
    }

    public addInit(type: string, v: any): void {
        if(type)this.inits[type] = v || DEFAULT_INIT;
    }

    public getClass(type: string): any {
        return this.classes[type] || null;
    }

    public getGenerator(type: string): any {
        return this.generators[type] || null;
    }

    public getPIXICleaner(): any {
        return this.getCleaner("pixiElem");
    }

    public getCleaner(type: string): any {
        return this.cleaners[type] || null;
    }

    public addGenerator(type: string, v: any): void {
        if(type)this.generators[type] = v || DEFAULT_GENERATOR;
    }

    public addClass(type: string, v: any): void {
        if(type && v)this.classes[type] = v;
    }

    public addCleaner(type: string, v: any): void {
        if(type)this.cleaners[type] = v || DEFAULT_CLEANER;
    }

    public searchType(obj: any): string | Empty {
        if(!obj)return undefined;

        if(obj[this.markName])return obj[this.markName];

        let res: string = "";
        
        Object.keys(this.classes).every((type: string) => {
            if(obj instanceof this.classes[type]) {
                res = type;
                return false;
            }

            return true
        });

        return res;
    }

    public generNewObject(type: string): any {
        const gen: any = this.getGenerator(type);
        if(!gen)return null;
        const obj: any = gen(this.getClass(type));
        this.markIt(obj, type);
        return obj;
    }

    public markIt(obj: any, type: string): void {
        const key: string = this.markName;
        if(!obj || !type || obj[key])return;
        obj[key] = type;
    }

    public get(type: string, ...args): any {
        const obj: any = super.get(type) || this.generNewObject(type);

        if(!obj)return obj;

        const init: any = this.getInit(type);

        if(init)init(obj, ...args);

        return obj;
    }

    public put(obj: any, type?: string, ...args): void {
        if(!obj)return;

        if(!type)type = this.searchType(obj) || "";
        this.markIt(obj, type);

        if(!type)return;

        if(this.cleaners.hasOwnProperty(type)) {
            this.cleaners[type](obj, type, ...args);
        }

        super.put(obj, type);
    }

    public gener(data: IPixiJson): any {
        const el: any = this.get(data.type || PIXI_CONTAINER);

        if(data.visible !== undefined)el.visible = data.visible;
        if(data.position !== undefined)el.position.set(data.position.x || 0, data.position.y || 0);
        if(data.scale !== undefined)el.scale.set(data.scale.x || 1, data.scale.y || 1);
        if(data.anchor !== undefined)el.anchor.set(data.anchor.x || 0, data.anchor.y || 0);
        if(data.rotation !== undefined)el.rotation = data.rotation || 0;
        if(data.alpha !== undefined)el.alpha = data.alpha;
        if(data.type === PIXI_SPRITE && data.texture)el.texture = loader.findTexture(data.texture, data.frame);

        if(data.operations)data.operations.forEach((op: IOperation) => {
            try {
                el[op.func](...(op.options || []));
            } catch(e) {
                console.error(e);
            }
        });

        if(data.children?.length)data.children.forEach((subData: IPixiJson) => {
            el.addChild(this.gener(subData));
        });

        return el;
    }

    //extra

    public getWorldPosition(obj: any): Point {
        if(!obj)return {
            x: 0,
            y: 0
        };

        // Fresh global position (PixiJS 8 updates worldTransform only while rendering).
        const global: Point = obj.getGlobalPosition();

        return {
            x: global.x,
            y: global.y
        };
    }

    public getSafeWorldTransform(el: any): WorldTransform {
        const arr: Array<any> = [],
            p: Point = {x :0, y: 0},
            s: Point = {x: 1, y: 1};

        do {
            arr.push(el);
            el = el.parent;
        } while(!!el)

        arr.reverse().forEach((el: any) => {
            p.x+=el.x * s.x;
            p.y+=el.y * s.y;

            s.x*=el.scale.x;
            s.y*=el.scale.y;
        });

        return {
            x: p.x,
            y: p.y,
            s: s.x,
            sy: s.y
        };
    }

    public getWorldTransform(obj: any): WorldTransform {
        if(!obj)return {
            x: 0,
            y: 0,
            s: 1
        };

        const p: any = this.getWorldPosition(obj);

        return {
            x: p.x,
            y: p.y,
            s: this.searchWorldScale(obj)
        };
    }

    public searchWorldScale(obj: any): number {
        if(!obj)return 1;
        return obj.scale.x * this.searchWorldScale(obj.parent);
    }
};

export const pixiBuilder = new PixiBuilder();