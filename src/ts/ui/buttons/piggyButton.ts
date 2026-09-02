import { animObj, Ease, Tween } from "../../animation";
import { Point } from "../../interfaces";
import { Container, Graphics, Sprite } from "pixi.js-legacy";
import { getBetween, setPromisesTimer } from "../../helpingFunctiouns";
import { MainIconButton } from "./MainIconButton";
import { events } from "../../modules/events";
import { sound } from "../../modules/sound";
import { loader } from "../../modules/loader";
import { PIGGY_STORAGE_KEY, storage } from "../../modules/storages/storage";
import { PIGGY_MAX_CAPACITY, PIGGY_UPDATE_EVENT } from "../../modules/menus/piggy/PiggyWidow";
import { PIXI_SPRITE, pixiBuilder } from "../../modules/pixiBuilder";
import { menus, PIGGY_WINDOW_NAME } from "../../modules/menus/menus";
import { mechanics, PIGGY_MECHANIC_KEY } from "../../modules/mechanics";

const COIN_ANIM_TIME: number = 700;
const COIN_STEP: number = 20;

const MASK_POINTS: Point[] = [
    {
        x: -200,
        y: -200
    },
    {
        x: -200,
        y: 0
    },
    {
        x: -12,
        y: -33
    },
    {
        x: 3,
        y: -39
    },
    {
        x: 200,
        y: -38
    },
    {
        x: 200,
        y: -200
    }
];

export default class PiggyButton extends MainIconButton {
    private maskGraphics: Graphics = new Graphics();
    private coinsWrap: Container = new Container();
    private animWrap: Container = new Container();

    private coinsCount: number = 0;

    public isOpened(): boolean {
        return mechanics.isAvailable(PIGGY_MECHANIC_KEY);
    }

    public update(): void {
        this.visible = this.isOpened();
        this.updateCoinsCount();
    }

    public addCoins(v: number): void {
        this.setCoinsCount(this.getCoinsCount() + v);
    }

    public updateCoinsCount(): void {
        this.setCoinsCount(storage.get(PIGGY_STORAGE_KEY));
    }

    public setCoinsCount(v: number): void {
        this.coinsCount = getBetween(v, 0, PIGGY_MAX_CAPACITY);
        this.setPercent(this.coinsCount / PIGGY_MAX_CAPACITY * 100);
    }

    public getCoinsCount(): number {
        return this.coinsCount;
    }

    public setPercent(v: number): void {
        this.info.setText(Math.floor(v) + "%");
        if(v >= 100) {
            this.mark();
        } else {
            this.unmark();
        }
    }

    protected create(): void {
        super.create();
        this.setSprite({
            texture: "ui",
            frame: "pig"
        });

        this.coinsWrap.mask = this.maskGraphics;

        this.animWrap.addChild(this.maskGraphics, this.coinsWrap);
        this.wrap.addChild(this.animWrap);
        this.animWrap.scale.set(3);
        this.resize();
        this.updateCoinsCount();
        this.setAnchor(.5);
        this.drawMask();

        this.setCallback(() => {
            menus.open(PIGGY_WINDOW_NAME);
        });

        this.coinsWrap.visible = this.maskGraphics.visible = false;

        events.on(PIGGY_UPDATE_EVENT, () => {
            this.updateCoinsCount();
        });
    }

    private createCoin(): Sprite {
        const coin: Sprite = pixiBuilder.get(PIXI_SPRITE, loader.getTexture("ui", "coin"));
        coin.visible = false;
        coin.anchor.set(0.5);
        coin.scale.set(0.05);
        coin.position.set(-100, -100);

        return coin;
    }

    private animCollectCoin(coin: Sprite): Promise<any> {
        this.coinsWrap.addChild(coin);

        return new Promise((resolve: any) => {
            Tween.get(coin.position, animObj)
                .to({x: 2}, COIN_ANIM_TIME);

            Tween.get(coin.position, {loop: false})
                .to({y: 0}, COIN_ANIM_TIME, Ease.backIn)
                .call((() => {
                    pixiBuilder.put(coin);
                    sound.play({
                        key: "pop"
                    });
                    this.bounceAnim();
                    resolve();
                }));
        });
    }

    private animWrongCoin(coin: Sprite): Promise<any> {
        this.animWrap.addChild(coin);

        return new Promise((resolve: any) => {
            Tween.get(coin.position, animObj)
                .to({x: -5}, COIN_ANIM_TIME)
                .to({x: 80}, COIN_ANIM_TIME);

            Tween.get(coin.position, {loop: false})
                .to({y: -35}, COIN_ANIM_TIME, Ease.backIn)
                .call((() => {
                    sound.play({
                        key: "wrong",
                        volume: .5
                    });
                    this.bounceAnim();

                    Tween.get(coin, animObj)
                        .wait(COIN_ANIM_TIME * 0.3)
                        .to({alpha: 0}, COIN_ANIM_TIME * 0.7);
                }))
                .to({y: -60}, COIN_ANIM_TIME * 0.5, Ease.quadOut)
                .to({y: 0}, COIN_ANIM_TIME * 0.5, Ease.quadIn)
                .call(() => {
                    pixiBuilder.put(coin);
                    resolve();
                });
        });
    }

    public animPutCoins(coins: number): Promise<any> {
        if(!this.isOpened())return Promise.resolve();
        
        const start: number = this.getCoinsCount(),
            max: number = PIGGY_MAX_CAPACITY,
            step: number = COIN_STEP;
        let rest: number = coins,
            actual: number = start;

        this.coinsWrap.visible = this.maskGraphics.visible = true;
        const proms: Promise<void>[] = [];
        for(let i: number = 0, l: number = Math.ceil(coins / COIN_STEP); i < l; i+=1) {
            const coin: Sprite = this.createCoin(),
                isCollect: boolean = actual < max;
            actual += step;
            proms.push(setPromisesTimer(i * 120)
                .then(() => {
                    coin.visible = true;
                    if(isCollect) {
                        return this.animCollectCoin(coin)
                            .then(() => {
                                const v: number = Math.min(rest, step);
                                rest -= v;
                                this.addCoins(v);
                            });
                    }
                    return this.animWrongCoin(coin);
                }));
        }

        return Promise.all(proms)
            .then(() => {
                this.coinsWrap.visible = this.maskGraphics.visible = false;
                this.updateCoinsCount();
                events.emit(PIGGY_UPDATE_EVENT);
            });
    }

    private drawMask(): void {
        const gr: Graphics = this.maskGraphics,
            scale: number = .81;

        gr.clear();

        gr.beginFill(0, 1);
        gr.position.set(0, 0);

        MASK_POINTS.forEach((p: Point, i: number) => {
            gr[i === 0 ? "moveTo" : "lineTo"](p.x * scale, p.y * scale);
        });
        gr.closePath();
    }
};

export const piggyButton = new PiggyButton();