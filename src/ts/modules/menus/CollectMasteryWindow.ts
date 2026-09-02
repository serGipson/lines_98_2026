import { animObj, packAnimToPromise, Tween } from "../../animation";
import { PI, SECOND } from "../../constants";
import { matchAngle, setPromisesTimer } from "../../helpingFunctiouns";
import { Point } from "../../interfaces";
import UiGraphics from "../../ui/adaptive/UiGraphics";
import { BUBBLES_CENTER_BUILDER_KEY, BubblesCenter } from "../../ui/BubblesCenter";
import { VISUAL_BUBBLE_BUILDER_KEY } from "../core/builders";
import { ScoreBubble } from "../core/ScoreBubble";
import { VisualBubble } from "../core/VisualBubble";
import { particles } from "../particles";
import { pixiBuilder } from "../pixiBuilder";
import { playPopSound } from "../popSound";
import { sound } from "../sound";
import { stepsCounter } from "../stepsCounter";
import { Menu } from "./Menu";

export class CollectMasteryWindow extends Menu {
    public isWindow: boolean = true;

    private back: UiGraphics = new UiGraphics(0, 1);
    private bubble: ScoreBubble = new ScoreBubble();

    protected create(): Promise<any> {
        super.create();
        this.addChild(this.back, this.bubble);
        this.back.eventMode = "dynamic";
        this.back.alpha = 0;
        return this.bubble.init();
    }

    public open(callback?: any): Promise<any> {
        super.open();
        this.anim()
            .then(() => callback?.());
        return Promise.resolve(this);
    }

    private async anim(): Promise<any> {
        const steps: number = stepsCounter.get(),
            actualScore: number = this.bubble.getActualScore(),
            startedScore: number = actualScore - steps;

        this.bubble.setScore(startedScore);

        await this.bubble.show();
        await this.collectSteps(steps);
        await setPromisesTimer(SECOND);

        sound.play({ key: "move", volume: .5 });

        await this.bubble.hide();
        await this.closeItself();
    }

    private collectSteps(count: number): Promise<any> {
        return Promise.all(Array.from({length: count}, (_, i) => {
            return setPromisesTimer(SECOND * .2 * Math.pow(i, .8))
                .then(() => {
                    playPopSound(.17);

                    const bubble: VisualBubble = pixiBuilder.get(VISUAL_BUBBLE_BUILDER_KEY),
                        bubblesCenter: BubblesCenter = pixiBuilder.get(BUBBLES_CENTER_BUILDER_KEY);

                    bubble.addChild(bubblesCenter);

                    stepsCounter.set(count - 1 - i);

                    bubble.setRadius(stepsCounter.getDiameter() * .5);
                    bubblesCenter.setRadius(stepsCounter.getDiameter() * .5);

                    const stepsCounterPosition: any = pixiBuilder.getWorldPosition(stepsCounter),
                        C: Point = {
                            x: stepsCounter.x + stepsCounter.getWidth() * .5,
                            y: stepsCounter.y + stepsCounter.getHeight() * .5
                        },
                        startPosition: Point = {x: stepsCounterPosition.x + C.x, y: stepsCounterPosition.y + C.y},
                        keys: Array<string> = ["x", "y"];
                    bubble.position.set(startPosition.x, startPosition.y);
                    bubble.setFrame("dark blue");
                    particles.addChild(bubble);

                    if(i % 2)keys.reverse();

                    bubblesCenter.play();

                    bubble.animShow(SECOND * .25)
                        .then(() => setPromisesTimer(SECOND * .2))
                        .then(() => bubble.animHide(SECOND * .25));

                    const anim: any = Tween.get(bubble.position, animObj),
                        centerPosition: Point = pixiBuilder.getWorldPosition(this.bubble),
                        R: number = this.bubble.getRadius() * (.7 + Math.random() * .2),
                        L0: number = matchAngle(centerPosition, startPosition),
                        dL: number = Math.random() * PI * .2 * (i % 2 ? -1 : 1),
                        L: number = L0 + dL,
                        endPosition: Point = {x: centerPosition.x + R * Math.cos(L), y: centerPosition.y + R * Math.sin(L)};
                    anim.to({[keys[0]]: endPosition[keys[0]]}, SECOND * .7, (x: number) => {
                        return Math.sin(x * PI / 2);
                    });
                    anim.call(() => {
                        pixiBuilder.put(bubblesCenter, BUBBLES_CENTER_BUILDER_KEY);
                        this.bubble.shake();
                        pixiBuilder.put(bubble, VISUAL_BUBBLE_BUILDER_KEY);
                    });

                    Tween.get(bubble.position, { loop: false })
                        .to({[keys[1]]: endPosition[keys[1]]}, SECOND * .7);

                    return packAnimToPromise(anim);
                })
                .then(() => {
                    playPopSound(.6);
                    this.bubble.addScore(1);
                });
        }));
    }

    public resize(): void {
        super.resize();

        this.resizeBack();
        this.resizeBubble();
    }

    private resizeBack(): void {
        this.back?.setSize(this.getWidth(), this.getHeight());
    }

    private resizeBubble(): void {
        this.bubble?.setSize(Math.min(this.getWidth() * .5, this.getHeight() * .3));
        this.bubble?.position.set(this.getWidth() * .5, this.getHeight() * .5);
    }
};