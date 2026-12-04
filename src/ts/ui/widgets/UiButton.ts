import { CanvasTextMetrics, Container, FederatedPointerEvent, Graphics, Sprite, Text, Texture } from "pixi.js";
import type { Layout } from "@pixi/layout";
import { easeBackOut, easeOutCubic, tween } from "../tween";

export interface UiButtonStyle {
    /** Background color when there is no background texture. */
    color: number;
    /** Corner radius as a share of the height: 0 square .. .5 round ends. */
    radius: number;
    textColor: number;
    /** Largest font size in px; the text also shrinks to fit the button. */
    maxFontSize: number;
}

const DEFAULT_STYLE: UiButtonStyle = {
    color: 0x2A92E7,
    radius: .3,
    textColor: 0xffffff,
    maxFontSize: 48
};

/** Darker bottom edge that makes the button look raised, as a share of the height. */
const SHADOW_DEPTH: number = .08;
const PRESSED_SCALE: number = .92;
/** Space between the icon and the text, as a share of the height. */
const ICON_GAP: number = .15;

/**
 * Button of the new UI. Its size comes from the layout (width / height / aspectRatio);
 * the background, text and icon are fitted into it.
 */
export class UiButton extends Container {
    /** Called on every press of every button before its callback (the game plays the click sound). */
    public static onAnyPress: (() => void) | null = null;

    /** Scaled when pressed, around the button's center. */
    private readonly content: Container = new Container();
    private readonly background: Graphics = new Graphics();
    private readonly backgroundSprite: Sprite = new Sprite();
    private readonly icon: Sprite = new Sprite();
    /** Cuts the icon to a circle when it is round (setIconRound). */
    private readonly iconMask: Graphics = new Graphics();
    private iconRound: boolean = false;
    private readonly caption: Text = new Text({ text: "", style: { fontFamily: "main", fontWeight: "bold", fill: 0xffffff } });

    private style: UiButtonStyle = { ...DEFAULT_STYLE };
    private callback: (() => void) | null = null;
    private enabled: boolean = true;
    private pressed: boolean = false;
    private boxWidth: number = 0;
    private boxHeight: number = 0;

    constructor() {
        super();
        this.backgroundSprite.visible = false;
        this.icon.anchor.set(.5);
        this.icon.visible = false;
        this.caption.anchor.set(.5);
        this.iconMask.visible = false;
        this.content.addChild(this.background, this.backgroundSprite, this.icon, this.iconMask, this.caption);
        this.addChild(this.content);

        this.eventMode = "static";
        this.cursor = "pointer";
        this.on("pointerdown", this.onDown, this);
        this.on("pointerup", this.onUp, this);
        this.on("pointerupoutside", this.onCancel, this);
        this.on("pointerleave", this.onCancel, this);

        this.on("layout", (layout: Layout) => {
            this.resizeTo(layout.computedLayout.width, layout.computedLayout.height);
        });
    }

    public setCallback(callback: (() => void) | null): void {
        this.callback = callback;
    }

    public setText(text: string): void {
        this.caption.text = text;
        this.redraw();
    }

    public getText(): string {
        return this.caption.text;
    }

    /** Icon next to the text (or alone in the middle when there is no text); null removes it. */
    public setIcon(texture: Texture | null): void {
        this.icon.texture = texture ?? Texture.EMPTY;
        this.icon.visible = !!texture && texture !== Texture.EMPTY;
        this.redraw();
    }

    /**
     * A round icon fills a circle as high as the icon: a picture of any proportions is scaled
     * to cover it and cut to it (avatars).
     */
    public setIconRound(round: boolean): void {
        this.iconRound = round;
        this.icon.mask = round ? this.iconMask : null;
        this.iconMask.visible = round;
        this.redraw();
    }

    /** Turn of the icon in radians. */
    public setIconRotation(rotation: number): void {
        this.icon.rotation = rotation;
    }

    /** Stretched background image instead of the drawn one; null goes back to the drawn one. */
    public setBackgroundTexture(texture: Texture | null): void {
        const hasTexture: boolean = !!texture && texture !== Texture.EMPTY;
        this.backgroundSprite.texture = texture ?? Texture.EMPTY;
        this.backgroundSprite.visible = hasTexture;
        this.background.visible = !hasTexture;
        this.redraw();
    }

    public getStyle(): Readonly<UiButtonStyle> {
        return this.style;
    }

    public setStyle(style: Partial<UiButtonStyle>): void {
        this.style = { ...this.style, ...style };
        this.caption.style.fill = this.style.textColor;
        this.redraw();
    }

    public setEnabled(enabled: boolean): void {
        this.enabled = enabled;
        this.eventMode = enabled ? "static" : "none";
        this.content.alpha = enabled ? 1 : .5;
        if(!enabled)this.onCancel();
    }

    public isEnabled(): boolean {
        return this.enabled;
    }

    /** Box size in px; inside a layout it comes from the layout. */
    public resizeTo(width: number, height: number): void {
        this.boxWidth = width;
        this.boxHeight = height;
        this.redraw();
    }

    private onDown(event: FederatedPointerEvent): void {
        if(!this.enabled || event.button > 0)return;
        this.pressed = true;
        tween(this.content.scale, { x: PRESSED_SCALE, y: PRESSED_SCALE }, { duration: 80, ease: easeOutCubic });
    }

    private onUp(): void {
        if(!this.pressed)return;
        this.release();
        UiButton.onAnyPress?.();
        this.callback?.();
    }

    private onCancel(): void {
        if(!this.pressed)return;
        this.release();
    }

    private release(): void {
        this.pressed = false;
        tween(this.content.scale, { x: 1, y: 1 }, { duration: 250, ease: easeBackOut });
    }

    private redraw(): void {
        const width: number = this.boxWidth,
            height: number = this.boxHeight;
        if(width <= 0 || height <= 0)return;

        // Content is drawn around (0, 0) so pressing scales it around the center.
        this.content.position.set(width * .5, height * .5);

        const left: number = -width * .5,
            top: number = -height * .5,
            radius: number = Math.min(width, height) * this.style.radius,
            shadow: number = height * SHADOW_DEPTH;
        this.background.clear()
            .roundRect(left, top, width, height, radius).fill(darken(this.style.color, .3))
            .roundRect(left, top, width, height - shadow, radius).fill(this.style.color);

        this.backgroundSprite.position.set(left, top);
        this.backgroundSprite.setSize(width, height);

        this.fitContent(width, height - (this.background.visible ? shadow : 0));
    }

    /** Icon and text side by side, centered, as large as the box allows. */
    private fitContent(width: number, height: number): void {
        const centerY: number = -(this.boxHeight - height) * .5,
            padding: number = height * .2,
            availableWidth: number = width - padding * 2,
            availableHeight: number = height - padding * 2,
            hasText: boolean = this.caption.text.length > 0;

        /** Width the icon takes (a round one: its circle); iconWidth adds the gap to the text. */
        let iconSize: number = 0;
        if(this.icon.visible) {
            const iconHeight: number = availableHeight * (hasText ? .9 : 1),
                texture: Texture = this.icon.texture,
                // A round icon covers its circle with the shorter side of the picture.
                fitSide: number = this.iconRound ? Math.min(texture.width, texture.height) : texture.height;
            this.icon.scale.set(iconHeight / Math.max(1, fitSide));
            iconSize = this.iconRound ? iconHeight : this.icon.width;
        }
        let iconWidth: number = iconSize;

        let textWidth: number = 0;
        if(hasText) {
            this.caption.scale.set(1);
            this.caption.style.fontSize = Math.max(1, Math.min(this.style.maxFontSize, availableHeight * .8));
            const metrics: CanvasTextMetrics = CanvasTextMetrics.measureText(this.caption.text, this.caption.style),
                gap: number = iconWidth > 0 ? height * ICON_GAP : 0,
                scale: number = Math.min(1, (availableWidth - iconWidth - gap) / Math.max(1, metrics.width));
            this.caption.scale.set(Math.max(.1, scale));
            textWidth = metrics.width * this.caption.scale.x;
            iconWidth += gap;
        }

        const totalWidth: number = iconWidth + textWidth,
            startX: number = -totalWidth * .5;
        this.icon.position.set(startX + iconSize * .5, centerY);
        if(this.iconRound)this.iconMask.clear().circle(this.icon.x, this.icon.y, iconSize * .5).fill(0xffffff);
        this.caption.position.set(startX + iconWidth + textWidth * .5, centerY);
    }
}

function darken(color: number, amount: number): number {
    const factor: number = 1 - amount,
        red: number = Math.round(((color >> 16) & 0xff) * factor),
        green: number = Math.round(((color >> 8) & 0xff) * factor),
        blue: number = Math.round((color & 0xff) * factor);
    return (red << 16) | (green << 8) | blue;
}
