import { Container, Sprite } from "pixi.js-legacy";
import UiContainer from "./ui/adaptive/UiContainer";
import { events } from "../logic/events";
import { pixiBuilder } from "./pixiBuilder";
import { loader } from "../logic/loader";
import { getRnd, getRndInteger, matchAngle } from "../helpingFunctiouns";
import { PI, SECOND } from "../constants";
import { Point } from "../interfaces";
import UiText from "./ui/adaptive/UiText";
import { animObj, Ease, Tween } from "../animation";

export class CompletedLevelAnimation extends UiContainer {
    private pool: Array<any> = [];
    private wrap: Container = new Container();
    private status: boolean = false;

    constructor() {
        super();
        this.addChild(this.wrap);
        this.initEvents();
    }

    public play(): void {
        this.gener(50);
        this.status = true;
    }

    public stop(): void {
        console.log("STOP");
        this.status = false;
        this.clear();
    }

    public update(dt: number, f: number): void {
        if(!this.status)return;
        this.pool.slice(0).filter((part: any) => !part.update?.(dt, f)).forEach(this.removeParticle.bind(this));
        if(!this.pool.length)this.stop();
    }

    private removeParticle(part: any): void {
        if(!part)return;
        const n: number = this.pool.indexOf(part);
        if(n >= 0)this.pool.splice(n, 1);
        this.wrap.removeChild(part);
        pixiBuilder.put(part);
    }

    private initEvents(): void {
        events.on("update", this.update.bind(this));
    }

    private gener(count: number): void {
        for(let i: number = 0; i < count; i++) {
            const particle: ParticleSpark = pixiBuilder.get(PARTICLE_COMPLETED_LEVEL_CLASS_NAME);
            particle.gener();
            this.wrap.addChild(particle);
            this.pool.push(particle);
        }
    }

    private clear(): void {
        //
    }

    public resize(): void {
        this.wrap.position.set(this.getWidth() * .5, this.getHeight());
        this.wrap.scale.set(Math.min(this.getWidth() / 600, this.getHeight() / 1000));
    }
};

export class ParticleSpark extends Sprite {
    private time: number = 0;
    private power: Point = {x: 0, y: 0};

    private up: boolean = true;

    constructor() {
        super();
        this.anchor.set(.5);
    }

    public gener(): void {
        this.clear();
        this.texture = loader.getTexture("confetti", "p" + getRndInteger(1, 6));
        this.scale.set(getRnd(.7, 1) * .6);
        this.upAnim();
    }

    private upAnim(): void {
        const maxPowerY: number = getRnd(.8, 1) * 3500,
            time: number = getRnd(.1, 1) * SECOND * .5;
        this.power.x = getRnd(-1, 1) * 400;
        this.power.y = -maxPowerY;
        Tween.get(this.power, animObj)
            .to({y: this.power.y * .1}, time)
            .call(() => this.downAnim());
    }

    private downAnim(): void {
        this.up = false;

        const timeStep: number = getRnd(.7, 1) * SECOND * .8,
            sign: number = Math.sign(this.power.x),
            amplitude: number = getRnd(100, 200) * sign,
            maxYPower: number = getRnd(100, 200) * 2,
            rotationAngle: number = PI * .25 * -sign;

        Tween.get(this, {overwrite: true, loop: false})
            .to({rotation: 0}, timeStep * 2, Ease.quadIn);

        Tween.get(this.power, {overwrite: true, loop: false})
            .to({x: 0, y: maxYPower}, timeStep * 2, Ease.quadInOut)
            .call(() => {
                this.rotation = 0;
                Tween.get(this, {overwrite: true, loop: true})
                    .to({rotation: rotationAngle}, timeStep, Ease.quadOut)
                    .to({rotation: -rotationAngle}, timeStep * 2, Ease.quadInOut)
                    .to({rotation: 0}, timeStep, Ease.quadIn);
                Tween.get(this.power, {overwrite: false, loop: true})
                    .to({x: -amplitude}, timeStep, Ease.quadOut)
                    .to({x: 0}, timeStep, Ease.quadIn)
                    .to({x: amplitude}, timeStep, Ease.quadOut)
                    .to({x: 0}, timeStep, Ease.quadIn);
            });
    }

    public clear(): void {
        this.stopAnim();
        this.position.set(0, 100);
        this.rotation = 0;
        this.scale.set(1);
        this.time = 0;
        this.power = {x: 0, y: 0};
        this.up = true;
    }

    private stopAnim(): void {
        Tween.removeTweens(this);
        Tween.removeTweens(this.power);
    }

    public update(dt: number, f: number): boolean {
        const k: number = dt / SECOND;
        this.time+=dt;
        return this.updatePosition(k);
    }

    private updatePosition(k: number = .01): boolean {
        this.position.x+=this.power.x * k;
        this.position.y+=this.power.y * k;
        if(this.up) {
            this.rotation = matchAngle({x: 0, y: 0}, this.power);
            return true;
        }
        return this.check();
    }

    private check(): boolean {
        return this.position.y < 100;
    }
};

export class CompletedText extends UiContainer {
    private text: UiText = new UiText();

    constructor() {
        super();
        this.addChild(this.text);
    }

    public setText(text: string): void {
        this.text.setText(text);
        this.text.setStyle({fontSize: 24, fontWeight: "bold", fill: 0xffffff});
        this.text.setAnchor(.5);
        //this.text.setPosition(0, -this.getHeight() * .5);
    }
};

const PARTICLE_COMPLETED_LEVEL_CLASS_NAME: string = "particleCompletedLevel";
pixiBuilder.initClass(PARTICLE_COMPLETED_LEVEL_CLASS_NAME, {cl: ParticleSpark});

export const completedLevelAnimation: CompletedLevelAnimation = new CompletedLevelAnimation();