import { Container } from "pixi.js-legacy";
import { STARTED_BUBBLE_RADIUS } from "./constants";
import Matter from "matter-js";
import { events } from "../events";
import { UPDATE_EVENT } from "../stage";
import UiContainer from "../../ui/adaptive/UiContainer";
import { setPromisesTimer } from "../../helpingFunctiouns";
import { setBodyDynamic, setBodyStatic, setBodyZero, setCircleBodyRadius } from "./physicsFunctions";
import { animObj, Ease, packAnimToPromise, Tween } from "../../animation";
import { SECOND } from "../../constants";
import { particles } from "../particles";
import { animShakeBubble, VisualBubble } from "./VisualBubble";
import { WordsContainer } from "./WordsContainer";
import { BlinkCircle } from "./BlinkCircle";
import { sound } from "../sound";
import UiSprite, { NONE_FIT_TYPE } from "../../ui/adaptive/UiSprite";

const BUBBLE_FRAMES: Array<string> = ["def",  "def", "green", "dark blue", "violet"];

export class Bubble extends UiContainer {
    private wordsContainer: WordsContainer = new WordsContainer();
    private circle: BlinkCircle = new BlinkCircle();
    private visualBubble: VisualBubble = new VisualBubble();
    private image: Container = new Container();
    private wrap: Container = new Container();
    private body: Matter.Body = Matter.Bodies.circle(0, 0, STARTED_BUBBLE_RADIUS, {
        restitution: .7,
        friction: 0.01,
        frictionAir: 0.02,
        density: 2
    });

    private light: Light = new Light();

    private callback: any = null;

    private __over: boolean = true;
    private __frozen: boolean = false;

    private updateFn: any = null;

    constructor() {
        super();
        this.body.plugin.bubble = this;

        const diameter: number = STARTED_BUBBLE_RADIUS * 2;
        this.visualBubble.setSize(diameter);
        this.circle.setSize(diameter);
        this.wordsContainer.setSize(diameter);

        this.updateFn = this.update.bind(this);

        this.image.addChild(this.circle, this.visualBubble, this.wordsContainer, this.light);
        this.wrap.addChild(this.image);
        this.addChild(this.wrap);
        this.clean();
        this.initEvents();
    }

    public animWrong(): Promise<any> {
        return Promise.all([
            this.circle.animBlink(0xff0000),
            this.wordsContainer.animShake()
        ]);
    }

    public highlight(): void {
        this.visualBubble.setFrame("orange");
        this.animShake();
    }

    public unhighlight(): void {
        this.updateFrame();
    }

    private updateFrame(): void {
        this.visualBubble.setFrame(BUBBLE_FRAMES[this.getWordsCount() % BUBBLE_FRAMES.length]);
    }

    public animCollect(): Promise<void> {
        this.animShake();

        const time: number = SECOND * .3;

        Tween.get(this.scale, animObj)
            .to({x: .7, y: .7}, time, Ease.backIn);

        return setPromisesTimer(time)
            .then(() => {
                sound.play({ key: "pop_1", volume: .5 });
                this.animCollectParts();
            });
    }

    private animCollectParts(): void {
        const r: number = 100;

        particles.anim({
            x: 0,
            y: 0,
            count: 40,
            alpha: 1,
            self: this,
            isLocal: false,
            size: {min: r * .07, max: r * .15},
            radius: {min: 0, max: r},
            speed: {min: r * 2, max: r * 4},
            time: {min: 1000, max: 2000},
            slowdown: 1.5,
            color: 0xffffff,
            lineStyle: {
                width: r * .01,
                color: 0xffffff,
                alpha: 1
            },
            gravity: r * 2,
            end: {
                alpha: 0,
                size: 0
            }
        });

        particles.anim({
            x: 0,
            y: 0,
            count: 1,
            alpha: 1,
            self: this,
            isLocal: false,
            size: r * .8,
            radius: 0,
            speed: 0,
            time: 250,
            color: 0xffffff,
            lineStyle: {
                width: r * .05,
                color: 0xffffff,
                alpha: 1
            },
            end: {
                alpha: 0,
                size: r * 3
            }
        });
    }

    public getWordsCount(): number {
        return this.getWords().length;
    }

    public getRadius(): number {
        const count: number = this.getWordsCount();
        return STARTED_BUBBLE_RADIUS * Math.max(1, Math.pow(count, .45));
    }

    private matchScale(): number {
        return this.getRadius() / STARTED_BUBBLE_RADIUS;
    }

    public freeze(): void {
        this.__frozen = true;
        setBodyStatic(this.getBody());
        events.offFor(UPDATE_EVENT, this.updateFn);
        this.image.alpha = .7;
        this.light.show();
    }

    public unfreeze(): void {
        this.__frozen = false;
        setBodyDynamic(this.getBody());
        events.on(UPDATE_EVENT, this.updateFn);
        this.image.alpha = 1;
        this.light.hide();
    }

    public over(): void {
        if(this.__over)return;
        this.overAnim();
        this.__over = true;
        this.light.show();
    }

    private overAnim(): void {
        const time: number = SECOND * .3;
        animBubbleScale(this.getBody(), {
            time,
            object: this.image,
            value: this.matchScale() * 1.1
        })
        .then(() => {
            animBubbleScale(this.getBody(), {
                time,
                object: this.image,
                value: this.matchScale()
            })
        });

        this.animShake();
    }

    public animShake(): void {
        animShakeBubble(this);
    }

    public animBorn(): void {
        this.visualBubble.animShow();
        this.animShake();
    }

    public out(): void {
        if(!this.__over)return;
        this.__over = false;
        this.light.hide();
    }

    private initEvents(): void {
        this.on("pointerdown", () => {
            this.callback?.();
        });
    }

    public setCallback(callback: any): void {
        this.callback = callback;
    }

    public setInteractive(v: boolean = true): void {
        this.eventMode = v ? "dynamic" : "none";
        this.cursor = v ? "pointer" : "none";
    }

    public addWord(...strs: Array<string>): void {
        this.wordsContainer.addWord(...strs);
        this.updateBubbleScale();
        this.updateFrame();
    }

    public updateBubbleScale(): void {
        animBubbleScale(this.getBody(), {
            time: SECOND * .5,
            object: this.image,
            value: this.matchScale()
        });

        this.animShake();
    }

    public animSetWord(word: string): Promise<any> {
        return this.wordsContainer.animSetWord(word);
    }

    public getWords(): Array<string> {
        return this.wordsContainer.getWords();
    }

    public update(): void {
        this.position.x = this.body.position.x;
        this.position.y = this.body.position.y;
        //this.rotation = this.body.angle;
    }

    public getBody(): Matter.Body {
        return this.body;
    }

    public clean(): void {
        this.cleanBody();
        this.wordsContainer.removeAllWords();
        this.updateFrame();
        this.update();
        this.callback = null;
        this.setInteractive(false);
        this.out();
        this.freeze();
        this.unhighlight();
    }

    private cleanBody(): void {
        setBodyZero(this.getBody());
    }
};

interface AnimData {
    time: number;
    delay?: number;
    func?: any;
    object: any;
    value: number;
};

function animBubbleScale(body: Matter.Body, data: AnimData): Promise<any> {
    const { time, delay, func, object, value } = data;
    if(!object)return Promise.resolve();

    setCircleBodyRadius(body, STARTED_BUBBLE_RADIUS * value);

    const anim: any = Tween.get(object.scale, animObj);

    if(delay)anim.wait(delay);

    anim.to({x: value, y: value}, time, Ease.quadOut);

    return packAnimToPromise(anim);
};

class Light extends UiSprite {
    constructor() {
        super();
        this.setFitType(NONE_FIT_TYPE);
        this.setAnchor(.5);
        this.setTexture("bubbles", "light");
        this.scale.set(.42);
        this.hide(false);
    }

    public show(boolean = true) {
        this.visible = boolean;
        
        if(!boolean) {
            this.alpha = 1;
            return;
        }

        this.alphaAnim(1, SECOND * .3);
    }

    public hide(boolean = true) {
        if(!boolean) {
            this.visible = false;
            return;
        }

        this.alphaAnim(0, SECOND * .3)
            .then(() => {
                this.visible = false;
            });
    }

    private alphaAnim(v: number = 1, time: number = SECOND): Promise<any> {
        const anim: any = Tween.get(this, animObj);

        anim.to({alpha: v}, time, Ease.quadOut);

        return packAnimToPromise(anim);
    }
}