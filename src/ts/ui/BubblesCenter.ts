import { PI } from "../constants";
import { getRnd } from "../helpingFunctiouns";
import { Span } from "../interfaces";
import { events } from "../modules/events";
import { pixiBuilder, WorldTransform } from "../modules/pixiBuilder";
import { UPDATE_EVENT } from "../modules/stage";
import UiContainer from "./adaptive/UiContainer";
import { ANIM_BUBBLE_BUILDER_KEY, AnimBubble } from "./AnimBubble";

class BubblesCenter extends UiContainer {
    private updateListener: any = null;
    private timeToNextBubble: number = 0;
    private nextBubleTime: Span = { from: 50, to: 200 };
    private frame: string = "def";

    public setFrame(frame: string): void {
        this.frame = frame;
    }

    public setNextBubleTime(nextBubleTime: Span): void {
        this.nextBubleTime = nextBubleTime;
    }

    public setRadius(radius: number): void {
        this.setSize(radius * 2);
    }

    public getRadius(): number {
        return Math.min(this.getWidth(), this.getHeight()) / 2;
    }

    public play(): void {
        this.initEvents();
    }

    public pause(): void {
        this.removeEvents();
    }

    public stop(): void {
        this.pause();
    }

    public spread(count: number = 10): void {
        for(let i = 0; i < count; i++) {
            this.spawnBubble();
        }
    }

    public spawnBubble(): void {
        const bubble: AnimBubble = pixiBuilder.get(ANIM_BUBBLE_BUILDER_KEY),
            tr: WorldTransform = pixiBuilder.getWorldTransform(this),
            R: number = this.getRadius() * tr.s,
            angle: number = Math.random() * PI * 2,
            a: number = R * .6 + Math.random() * R * .3,
            r: number = (Math.random() + .7) * R * .15,
            dx: number = Math.cos(angle) * a,
            dy: number = Math.sin(angle) * a;

        bubble.anim({
            position: {x: tr.x + dx, y: tr.y + dy},
            radius: r
        });

        bubble.setFrame(this.frame);
    }

    private update(dt: number): void {
        this.timeToNextBubble -= dt;
        if(this.timeToNextBubble > 0)return;
        this.timeToNextBubble = getRnd(this.nextBubleTime.from, this.nextBubleTime.to);
        this.spawnBubble();
    }

    private initEvents(): void {
        this.updateListener = events.on(UPDATE_EVENT, this.update.bind(this));
    }

    private removeEvents(): void {
        events.off(this.updateListener);
        this.updateListener = null;
    }

    public clean(): void {
        this.stop();
        this.removeFromParent();
        this.timeToNextBubble = 0;
        this.setFrame("def");
    }
};

const BUBBLES_CENTER_BUILDER_KEY: string = "bubblesCenter";

pixiBuilder.initClass(BUBBLES_CENTER_BUILDER_KEY, {
    cl: BubblesCenter,
    generator: () => {
        return new BubblesCenter();
    }
});

export { BubblesCenter, BUBBLES_CENTER_BUILDER_KEY };