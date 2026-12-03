import { Container, Graphics } from "pixi.js";
import { SECOND } from "../../constants";
import { easeOutQuad, tween } from "../../ui/tween";

export interface RippleData {
    color?: number;
    /** Radius the ring grows to. */
    radius?: number;
    startRadius?: number;
    time?: number;
    /** Line width at the start, of the radius; it thins to 0 at the end. */
    maxWidthFactor?: number;
}

/** A ring that grows from the center and fades into a thin line. */
export class Ripple extends Container {
    private readonly graphics: Graphics = new Graphics();
    private readonly progress: { value: number } = { value: 0 };

    constructor() {
        super();
        this.addChild(this.graphics);
    }

    /** Plays once; resolves at the end (or with false when stopped). */
    public start({ color = 0xffffff, radius = 50, startRadius = 0, time = .5 * SECOND, maxWidthFactor = .4 }: RippleData): Promise<boolean> {
        this.progress.value = 0;
        return tween(this.progress, { value: 1 }, {
            duration: time,
            ease: easeOutQuad,
            onUpdate: () => {
                const factor: number = Math.max(this.progress.value, .001),
                    current: number = startRadius + (radius - startRadius) * factor;
                this.graphics.clear();
                this.graphics.circle(0, 0, current)
                    .stroke({ width: current * maxWidthFactor * (1 - factor), color, alpha: 1 });
            }
        });
    }
};
