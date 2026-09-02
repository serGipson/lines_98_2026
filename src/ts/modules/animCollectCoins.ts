import { Sprite } from "pixi.js-legacy";
import { PIXI_SPRITE, pixiBuilder, WorldTransform } from "./pixiBuilder";
import { coinsPanel } from "./coinsPanel";
import { loader } from "./loader";
import { particles } from "./particles";
import { animObj, Ease, Tween } from "../animation";
import { sound } from "./sound";

interface ShowCoinParams {
    coin: Sprite;
    transform: WorldTransform;
    time?: number;
    delay?: number;
};

export interface CollectCoinsParams {
    transform: WorldTransform;
    time?: number;
    delay?: number;
    value?: number
};

interface MoveAndTransformCoinParams {
    coin: Sprite;
    time?: number;
};

export function animCollectCoins(params: CollectCoinsParams): Promise<void> {
    const {transform, time = 700, delay = 0, value = 0} = params;

    const coin: Sprite = createCoin(transform);

    return animShowCoin({ coin, transform, delay })
        .then(() => animMoveAndTransformCoin({ coin, time }))
        .then(() => {
            coinsPanel.add(value);
            hideAndRemoveCoin(coin);
        });
};

function createCoin(transform: WorldTransform): Sprite {
    const coin: Sprite = pixiBuilder.get(PIXI_SPRITE, loader.getTexture("ui", "coin"));
    coin.anchor.set(.5);
    coin.scale.set(transform.s);
    coin.position.set(transform.x, transform.y);
    particles.addChild(coin);

    return coin;
};

function animShowCoin(params: ShowCoinParams): Promise<void> {
    return new Promise((resolve: any) => {
        const {coin, transform, time = 500, delay = 0} = params;
        coin.visible = false;
        coin.scale.set(0);

        Tween.get(coin.scale, animObj)
            .wait(delay)
            .call(() => {
                coin.visible = true;
                sound.play({
                    key: "collect",
                    volume: .5
                });
            })
            .to({x: transform.s, y: transform.s}, time, Ease.backOut)
            .call(() => {
                resolve();
            });
    });
};

function animMoveAndTransformCoin(params: MoveAndTransformCoinParams): Promise<void> {
    return new Promise((resolve: any) => {
        const { coin, time = 600 } = params,
            transform: WorldTransform = coinsPanel.getIconTransform();
        Tween.get(coin.position, animObj)
            .to({y: transform.y}, time, Ease.BackIn);
        Tween.get(coin.position, { loop: false })
            .to({x: transform.x}, time, Ease.quadIn)
            .call(() => {
                resolve();
            });
    });
};

function hideAndRemoveCoin(coin: Sprite): void {
    pixiBuilder.put(coin);
};