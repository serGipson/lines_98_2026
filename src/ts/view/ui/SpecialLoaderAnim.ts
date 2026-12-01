import { Container } from "pixi.js-legacy";
import UiContainer from "./adaptive/UiContainer";
import UiSprite from "./adaptive/UiSprite";
import { animObj, Ease, stopAnimations, Tween } from "../../animation";
import { loader } from "../../logic/loader";
import { SECOND } from "../../constants";

const SPRITE_SIZE: number = 100;

export default class SpecialLoaderAnim extends UiContainer {
    private wrap: Container = new Container();
    private sprite: UiSprite = new UiSprite();

    constructor() {
        super();
        this.init();
    }

    private init(): void {
        this.sprite.anchor.set(.5);
        this.wrap.addChild(this.sprite);
        this.addChild(this.wrap);
        this.setSize(800);
        this.sprite.setSize(SPRITE_SIZE);
        this.load();
    }

    private load(): void {
        const url: string = "./images/loader.png";
        loader.load([url])
            .then((res: any) => {
                console.log(res);
                this.sprite.texture = res[url];
                this.sprite.resize();
            });
    }

    public start(): void {
        this.stop();
        this.play();
    }

    public play(): void {
        this.pause();

        const dy: number = SPRITE_SIZE * .32,
            time: number = SECOND * .6;

        this.wrap.position.set(0);

        Tween.get(this.wrap.position, animObj)
            .to({y: 0}, time, Ease.quadInOut)
            .to({y: -dy}, time, Ease.quadInOut)
            .loop = -1;

        this.wrap.scale.set(1);
        Tween.get(this.wrap.scale, animObj)
            .to({x: 1.2, y: .85}, time * .5, Ease.quadInOut)
            .call(() => {
                Tween.get(this.wrap.position, animObj)
                    .to({y: -dy}, time, Ease.quadOut)
                    .to({y: 0}, time, Ease.quadInOut);
            })
            .to({x: 1, y: 1}, time * 1.5, Ease.elasticOut)
            .loop = -1;
    }

    public pause(): void {
        stopAnimations(this.wrap.scale);
        stopAnimations(this.wrap.position);
    }

    public stop(): void {
        this.pause();
    }

    public resize(): void {
        if(!this.sprite)return;
        this.scale.set(Math.min(this.getWidth(), this.getHeight()) / SPRITE_SIZE);
    }
};