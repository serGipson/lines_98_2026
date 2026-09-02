import { animObj, Ease, packAnimToPromise, Tween } from "../animation";
import { PI, SECOND } from "../constants";
import { getRnd, setPromisesTimer } from "../helpingFunctiouns";
import { Point } from "../interfaces";
import { VisualBubble } from "../modules/core/VisualBubble";
import { particles } from "../modules/particles";
import { pixiBuilder } from "../modules/pixiBuilder";

interface AnimBubbleData {
    position: Point;
    radius: number;
};

class AnimBubble extends VisualBubble {
    public anim(data: AnimBubbleData): Promise<any> {
        this.spawn();
        this.setRadius(data.radius);
        this.setFrame("def");
        this.position.set(data.position.x, data.position.y);
        this.animShow(200);
        return this.animMove()
            .then(() => this.animHide(70));
    }

    private animMove(): Promise<any> {
        const time: number = (Math.random() + 1.5) * SECOND * .5,
            p0: Point = {x: this.position.x, y: this.position.y},
            a: number = 20,
            q: number = 2,
            dv: number = Math.random(),
            anim: any = Tween.get(this.position, animObj),
            h: number = time * .2;

        anim.to({y: p0.y - h}, time, (v: number) => {
            this.position.x = p0.x + Math.sin((dv + v) * PI * q) * a;
            return v;
        });

        return packAnimToPromise(anim);
    }

    private spawn(): void {
        particles.addChild(this);   
    }
};

const ANIM_BUBBLE_BUILDER_KEY: string = "animBubble";

pixiBuilder.initClass(ANIM_BUBBLE_BUILDER_KEY, {
    cl: AnimBubble,
    generator: () => {
        return new AnimBubble();
    }
});

export { AnimBubble, ANIM_BUBBLE_BUILDER_KEY };