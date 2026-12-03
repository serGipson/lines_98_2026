import { Container, Graphics } from "pixi.js";
import type { Layout } from "@pixi/layout";

export interface UiRectStyle {
    color: number;
    /** Opacity of the fill and border only; children keep theirs. */
    alpha: number;
    /** Corner radius in px. */
    radius: number;
    borderColor: number;
    /** Border width in px; 0 draws no border. */
    borderWidth: number;
}

const DEFAULT_STYLE: UiRectStyle = {
    color: 0x000000,
    alpha: 1,
    radius: 0,
    borderColor: 0xffffff,
    borderWidth: 0
};

/**
 * Filled (rounded) rectangle sized by layout. It can hold children, so it works
 * as a panel: give it flex styles and put the content inside.
 */
export class UiRect extends Container {
    private readonly graphics: Graphics = new Graphics();
    private style: UiRectStyle = { ...DEFAULT_STYLE };
    private boxWidth: number = 0;
    private boxHeight: number = 0;

    constructor() {
        super();
        this.addChild(this.graphics);
        this.on("layout", (layout: Layout) => {
            this.resizeTo(layout.computedLayout.width, layout.computedLayout.height);
        });
    }

    public setStyle(style: Partial<UiRectStyle>): void {
        this.style = { ...this.style, ...style };
        this.redraw();
    }

    /** Box size in px; inside a layout it comes from the layout. */
    public resizeTo(width: number, height: number): void {
        this.boxWidth = width;
        this.boxHeight = height;
        this.redraw();
    }

    private redraw(): void {
        const { color, alpha, radius, borderColor, borderWidth } = this.style,
            width: number = this.boxWidth,
            height: number = this.boxHeight,
            graphics: Graphics = this.graphics;

        graphics.clear();
        if(width <= 0 || height <= 0)return;

        const corner: number = Math.max(0, Math.min(radius, width * .5, height * .5));
        graphics.roundRect(0, 0, width, height, corner).fill({ color, alpha });
        if(borderWidth > 0) {
            // Inside the box, so the border doesn't change the element's size.
            const half: number = borderWidth * .5;
            graphics.roundRect(half, half, width - borderWidth, height - borderWidth, Math.max(0, corner - half))
                .stroke({ color: borderColor, width: borderWidth, alpha });
        }
    }
}
