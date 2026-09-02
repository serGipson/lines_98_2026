import { Container } from "pixi.js-legacy";
import UiContainer from "../ui/adaptive/UiContainer";
import { animObj, Tween } from "../animation";
import { PART_TYPE_CIRC, particles } from "./particles";

const GREEN: number = 0x00ff00;

export default class Spark extends UiContainer {
    private wrap: Container = new Container();

    constructor() {
        super();
        this.addChild(this.wrap);
    }

    public play(): void {
        this.scale.set(1);
        this.startAnim();
    }

    private startAnim(): void {
        const t: number = 300,
            ds: number = 0.07;

        Tween.get(this.wrap, animObj)
            .call(() => {
                particles.anim({
                    x: 0,
                    y: 0,
                    color: [0xffffff, GREEN],//0xffcc00
                    count: 100,
                    alpha: 1,
                    size: {min: 5, max: 20},
                    wait: {min: 0, max: t * 2},
                    //rotation: {min: 0, max: Math.PI * 2},
                    radius: {min: 0, max: 10},
                    
                    //size2: {min: 2, max: 4},
                    time: t * 2,
                    speed: {min: 100, max: 300},
                    slowdown: 4,
                    gravity: 100,
                    end: {
                        wait: 0,
                        size: 0,
                        alpha: 1
                    },
                    self: this.wrap,
                    type: PART_TYPE_CIRC
                });                
            })
            .to({}, t * 2)
            .loop = -1;
    }

    public stop(): void {
        this.scale.set(0);
        Tween.removeTweens(this.wrap);
    }

    public resize(): void {
        
    }

    public clear(): void {
        this.stop();
        this.setSize(100);
    }
};