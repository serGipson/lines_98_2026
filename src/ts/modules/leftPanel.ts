import { animObj, Ease, packAnimToPromise, Tween } from "../animation";
import { SECOND } from "../constants";
import { piggyButton } from "../ui/buttons/piggyButton";
import { SidePanel } from "../ui/SidePanel";
import { combinator } from "./combinator";
import { stage } from "./stage";

export class LeftPanel extends SidePanel {
    constructor() {
        super();
        this.setAnchor(0, 0);
        this.addElement(piggyButton);
    }

    public async animPutCoins(coins: number): Promise<void> {
        const width: number = this.getWidth(),
            padding: number = stage.getMainPadding(),
            isLeft: boolean = this.anchor.x < .5,
            dx: number = (width + padding) * (isLeft ? -1 : 1),
            time: number = SECOND * .5;

        piggyButton.position.x = dx;

        this.up();

        this.show();

        const showTween = Tween.get(piggyButton.position, animObj);
        showTween.to({ x: 0 }, time, Ease.backOut);

        await packAnimToPromise(showTween);

        await piggyButton.animPutCoins(coins);

        const hideTween = Tween.get(piggyButton.position, animObj);
        hideTween.to({ x: dx }, time, Ease.backIn);

        await packAnimToPromise(hideTween);

        this.hide();

        this.down();

        piggyButton.position.x = 0;
    }

    private up(): void {
        combinator.addChild(this);
    }

    private down(): void {
        combinator.addChildAt(this, 4);
    }
};

export const leftPanel = new LeftPanel();