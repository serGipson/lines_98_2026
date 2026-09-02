import { animObj, Ease, packAnimToPromise, Tween } from "../../animation";
import { SECOND } from "../../constants";
import { Point } from "../../interfaces";
import UiContainer from "../../ui/adaptive/UiContainer";
import { BubblesCenter } from "../../ui/BubblesCenter";
import { particles } from "../particles";
import { pixiBuilder } from "../pixiBuilder";
import { stage } from "../stage";
import { topPanel } from "../topPanel";
import { CollectData } from "./interfaces";
import { VisualBubble } from "./VisualBubble";

class CollectPart extends UiContainer {
    private bubble: VisualBubble = new VisualBubble();
    private bublesCenter: BubblesCenter = new BubblesCenter();

    constructor() {
        super();
        this.addChild(this.bublesCenter, this.bubble);
        this.bublesCenter.setNextBubleTime({ from: 10, to: 40 });
    }

    public async anim(collectData: CollectData): Promise<void> {
        this.bubble.setFrame("orange");
        this.bublesCenter.setFrame("orange");
        this.initSize();
        this.position.set(collectData.center.x, collectData.center.y);
        particles.addChild(this);

        await this.animShow();

        this.bublesCenter.play();

        await this.animMove();

        this.bublesCenter.stop();

        topPanel.addProgressValue(1);
        pixiBuilder.put(this);
    }

    private initSize(): void {
        this.setSize(stage.getWidth() * .07);
    }

    private animShow(): Promise<void> {
        this.scale.set(0);
        const anim = Tween.get(this.scale, animObj);
        anim.to({ x: 1, y: 1 }, SECOND * .3, Ease.quadOut);
        return packAnimToPromise(anim);
    }

    private animMove(): Promise<void> {
        const anim = Tween.get(this.position, animObj);
        anim.to(this.getEndPoint(), SECOND, Ease.quadIn);
        return packAnimToPromise(anim);
    }

    private getEndPoint(): Point {
        return topPanel.getProgressBarPosition();
    }

    public resize(): void {
        this.bubble?.setSize(this.getWidth());
        this.bublesCenter?.setSize(this.getWidth() * 1.2);
    }
};

const COLLECT_PART_BUILDER_KEY: string = "collectPart";

pixiBuilder.initClass(COLLECT_PART_BUILDER_KEY, { cl: CollectPart });

export { CollectPart, COLLECT_PART_BUILDER_KEY };