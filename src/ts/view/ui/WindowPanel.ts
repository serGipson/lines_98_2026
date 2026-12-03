import { Container, Sprite } from "pixi.js";
import { FancyButton } from "@pixi/ui";
import { loader } from "../../logic/loader";
import { sound } from "../audio/sound";
import UiText from "./adaptive/UiText";
import { LegacyTextStyle } from "./adaptive/textStyle";
import { Column } from "./layout/Column";

/**
 * Background art of a window and where its decorations sit on it (in the art's pixels).
 * Everything specific to a picture lives here, so windows only describe their content.
 */
export interface PanelSkin {
    texture: string;
    frame: string;
    /** Title box, centered horizontally; titleY is the box center measured from the top. */
    titleY: number;
    titleWidth: number;
    titleHeight: number;
    /** Close button center, measured from the top-right corner. */
    closeRight: number;
    closeTop: number;
    closeSize: number;
}

/** The light window with a teal header (settings, restart confirmation). */
export const SETTINGS_PANEL_SKIN: PanelSkin = {
    texture: "ui",
    frame: "settings_back",
    titleY: 67,
    titleWidth: 300,
    titleHeight: 70,
    closeRight: 73,
    closeTop: 65,
    closeSize: 70,
};

export interface WindowPanelOptions {
    skin: PanelSkin;
    title: string;
    titleStyle?: LegacyTextStyle;
    titleMaxFontSize?: number;
    /** Shows the close button in the header and calls this when it is pressed. */
    onClose?: () => void;
    /** Where the content column sits: right under the header or against the bottom edge. */
    contentAlign?: "top" | "bottom";
    /** Distance from the header (align top) or from the bottom edge (align bottom). */
    contentPadding?: number;
    /** Space between content items. */
    contentGap?: number;
}

/**
 * Standard game window: background art, title in the header, close button in the corner
 * and a centered column for the content. Built on @pixi/ui (FancyButton, List).
 *
 * The panel is centered on its own origin, so the owner only positions and scales it.
 * Call arrange() after the content changes size (e.g. when a texture arrives).
 */
export class WindowPanel extends Container {
    readonly content: Column;

    private background: Sprite;
    private title: UiText = new UiText();
    private options: WindowPanelOptions;

    constructor(options: WindowPanelOptions) {
        super();
        this.options = options;

        const { skin } = options;
        this.background = new Sprite(loader.findTexture(skin.texture, skin.frame));
        this.content = new Column({ width: this.background.width, gap: options.contentGap ?? 0 });

        this.addChild(this.background, this.content);
        this.initTitle();
        if(options.onClose)this.initCloseButton(options.onClose);

        this.arrange();
    }

    public getPanelWidth(): number {
        return this.background.width;
    }

    public getPanelHeight(): number {
        return this.background.height;
    }

    /** Adds items to the content column (top to bottom). */
    public addContent(...items: Container[]): void {
        this.content.addChild(...items);
        this.arrange();
    }

    /** Re-arranges the content column and keeps the panel centered on its origin. */
    public arrange(): void {
        const width: number = this.getPanelWidth(),
            height: number = this.getPanelHeight(),
            { skin, contentAlign = "top", contentPadding = 0 } = this.options;

        this.pivot.set(width * .5, height * .5);

        this.content.setColumnWidth(width);
        const contentHeight: number = this.content.height,
            headerBottom: number = skin.titleY + skin.titleHeight * .5;
        this.content.y = contentAlign === "bottom"
            ? height - contentPadding - contentHeight
            : headerBottom + contentPadding;
    }

    private initTitle(): void {
        const { skin, title, titleStyle, titleMaxFontSize } = this.options;
        this.title.setSize(skin.titleWidth, skin.titleHeight);
        if(titleMaxFontSize)this.title.setMaxFontSize(titleMaxFontSize);
        this.title.setText(title);
        if(titleStyle)this.title.setStyle(titleStyle);
        this.title.setAnchor(.5);
        this.title.position.set(this.getPanelWidth() * .5, skin.titleY);
        this.addChild(this.title);
    }

    private initCloseButton(onClose: () => void): void {
        const { skin } = this.options,
            icon: Sprite = new Sprite(loader.getTexture("ui", "close"));

        icon.width = skin.closeSize;
        icon.height = skin.closeSize * icon.texture.height / icon.texture.width;

        const button: FancyButton = new FancyButton({
                defaultView: icon,
                anchor: .5,
                // Same feel as the game's SpriteButton: grow on hover, squeeze on press.
                animations: {
                    hover: { props: { scale: { x: 1.07, y: 1.07 } }, duration: 200 },
                    pressed: { props: { scale: { x: .9, y: .9 } }, duration: 50 }
                }
            });

        button.position.set(this.getPanelWidth() - skin.closeRight, skin.closeTop);
        button.onPress.connect(() => {
            sound.play({ key: "click", volume: .7 });
            onClose();
        });

        this.addChild(button);
    }
}
