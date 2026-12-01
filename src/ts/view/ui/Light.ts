import { Container, Point, Sprite } from "pixi.js-legacy";
import { animObj, Ease, Tween } from "../../animation";
import UiContainer from "./adaptive/UiContainer";
import { loader } from "../../logic/loader";

export default class Light extends UiContainer {
    private flash: Container = new Container();

    private instr: Array<any> = [
        {
            scale: {x: 2, y: 2}
        },
        {
            position: {x: 70, y: -50},
            alpha: .5,
            scale: {x: .5, y: .9},
            anchor: {x: .5, y: .7},
            rotation: Math.PI * .5
        },
        {
            position: {x: 100, y: 50},
            scale: {x: .5, y: .9},
            alpha: .5,
            anchor: {x: .5, y: .7},
            rotation: -Math.PI * .4
        },
        {
            position: {x: -50, y: -10},
            scale: {x: .9, y: .7},
            alpha: .5,
            anchor: {x: .3, y: .5},
            rotation: -Math.PI * .6
        },
        {
            position: {x: -60, y: 30},
            scale: {x: .9, y: .4},
            alpha: .5,
            anchor: {x: .25, y: .5},
            rotation: Math.PI * .3
        },
        {
            position: {x: -60, y: 0},
            scale: {x: .9, y: .5},
            alpha: .5,
            anchor: {x: .4, y: .5},
            rotation: -Math.PI * .5
        },
        {
            position: {x: 0, y: -40},
            scale: {x: .6, y: .9},
            alpha: .5,
            anchor: {x: .5, y: .7},
            rotation: Math.PI * .38
        },
        {
            position: {x: 50, y: 0},
            scale: {x: .9, y: .4},
            alpha: .5,
            anchor: {x: .75, y: .5},
            rotation: Math.PI * .35
        }
    ];

    private pool: Array<Sprite> = [];

    private status: boolean = true;

    constructor() {
        super();
        this.addChild(this.flash);
        this.generFlash();
        this.clear();
    }

    public clear(): void {
        this.hide(0);
    }

    private generFlash(): void {
        this.instr.forEach(() => {
            const sprite: Sprite = new Sprite(loader.getTexture("lights", "o"));
            this.flash.addChild(sprite);
            this.pool.push(sprite);
        });
    }

    public setTexture(texture: string, frame?: string): void {
        this.pool.forEach((sprite: Sprite) => {
            sprite.texture = loader.getTexture(texture, frame);
        });
    }

    public start(): void {
        this.stop();

        this.pool.forEach((sprite: Sprite, i: number) => {
            const data: Sprite = this.instr[i];

            if(!data)return;

            const scale: Point = data.scale || {x: 1, y: 1},
                position: Point = data.position || {x: 0, y: 0},
                anchor: Point = data.anchor || {x: .5, y: .5},
                rotation: number = data.rotation || 0;

            position.x *= 1/8;
            position.y *= 1/8;

            sprite.scale.set(scale.x || 1, scale.y || 1);
            sprite.position.set(position.x || 0, position.y || 0);
            sprite.alpha = data.alpha || 1;
            sprite.anchor.set(anchor.x || 0, anchor.y || 0);

            sprite.rotation = 0;

            if(rotation) {
                Tween.get(sprite, animObj)
                    .to({rotation: Math.sign(rotation) * (Math.PI * 2)}, 1000 * Math.PI * 2 / Math.abs(rotation))
                    .loop = -1;
            }
        });
    }

    public stop(): void {
        this.pool.forEach((sprite: Sprite) => {
            Tween.removeTweens(sprite);
        });
    }

    public show(t: number = 500): Promise<any> {
        if(this.status)return Promise.resolve();
        this.status = true;

        this.start();

        this.flash.visible = true;

        return new Promise((resolve: any) => {
            Tween.get(this.flash, animObj)
                .to({alpha: 1}, t);

            Tween.get(this.flash.scale, animObj)
                .to({x: 1, y: 1}, t, Ease.backOut)
                .call(() => {
                    resolve();
                });
        });
    }

    public hide(t: number = 500): Promise<any> {
        if(!this.status)return Promise.resolve();
        this.status = false;

        return new Promise((resolve: any) => {
            Tween.get(this.flash, animObj)
                .to({alpha: 0}, t);

            Tween.get(this.flash.scale, animObj)
                .to({x: 0, y: 0}, t, Ease.backIn)
                .call(() => {
                    this.flash.visible = false;
                    this.stop();
                    resolve();
                });
        })
            .then(() => this.stop());
    }

    public setSize(w: number, h?: number): void {
        super.setSize(Math.min(w, h || w));
    }

    public resize(): void {
        this.scale.set(this.getWidth() / 120);
    }
};