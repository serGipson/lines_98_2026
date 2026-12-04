import { Container, Graphics, Sprite, Texture } from "pixi.js";
import type { Layout } from "@pixi/layout";

/**
 * A picture cut to a circle in the middle of the box layout gives it (avatars). A picture of any
 * proportions covers the circle: its shorter side is the circle's diameter, the rest is cut off.
 *
 * It sizes its picture itself instead of a sprite's "objectFit": layout measures a sprite by its
 * bounds, and a mask cuts the bounds, so a masked sprite in a layout gets a wrong size.
 */
export class UiAvatar extends Container {
    private readonly picture: Sprite = new Sprite();
    private readonly circle: Graphics = new Graphics();
    private boxWidth: number = 0;
    private boxHeight: number = 0;

    constructor() {
        super();
        this.picture.anchor.set(.5);
        this.picture.mask = this.circle;
        this.addChild(this.picture, this.circle);
        this.on("layout", (layout: Layout) => {
            this.resizeTo(layout.computedLayout.width, layout.computedLayout.height);
        });
    }

    public setTexture(texture: Texture | null): void {
        this.picture.texture = texture ?? Texture.EMPTY;
        this.redraw();
    }

    public getTexture(): Texture {
        return this.picture.texture;
    }

    /** Box size in px; inside a layout it comes from the layout. */
    public resizeTo(width: number, height: number): void {
        this.boxWidth = width;
        this.boxHeight = height;
        this.redraw();
    }

    private redraw(): void {
        const width: number = this.boxWidth,
            height: number = this.boxHeight,
            diameter: number = Math.min(width, height),
            texture: Texture = this.picture.texture;
        this.circle.clear();
        if(diameter <= 0)return;

        this.picture.position.set(width * .5, height * .5);
        this.picture.scale.set(diameter / Math.max(1, Math.min(texture.width, texture.height)));
        this.circle.circle(width * .5, height * .5, diameter * .5).fill(0xffffff);
    }
}
