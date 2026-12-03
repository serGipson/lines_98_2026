import { Color, ColorSource, Container, Sprite, Texture } from "pixi.js";
import type { Layout } from "@pixi/layout";
import { loader } from "../../../logic/loader";
import { localization } from "../../../logic/localization";
import { PI } from "../../../constants";
import UiContainer from "../adaptive/UiContainer";
import UiGraphics from "../adaptive/UiGraphics";
import UiSprite from "../adaptive/UiSprite";
import UiText from "../adaptive/UiText";
import { Button } from "../buttons/Button";
import { IconButton } from "../buttons/IconButton";
import type { UiProps } from "./uiData";

/** Creates the PixiJS object for one element of the UI data. */
export type UiComponentFactory = (props: UiProps) => Container;

/** Views of the older adaptive system: they lay out their own content in setSize(). */
export type AdaptiveView = UiContainer | UiSprite;

const boundViews: WeakSet<Container> = new WeakSet();

/** True for views whose position inside the layout box is set by bindToLayout (an anchor offset). */
export function isBoundToLayout(view: Container): boolean {
    return boundViews.has(view);
}

export function isAdaptiveView(view: Container): view is AdaptiveView {
    return view instanceof UiContainer || view instanceof UiSprite;
}

/**
 * Lets an adaptive view (UiContainer, UiSprite) live inside a layout: the box layout
 * computes for it becomes its size (setSize), and its anchor point is placed inside
 * that box, so the view lays out its own content exactly as before.
 */
export function bindToLayout<T extends AdaptiveView>(view: T): T {
    if(boundViews.has(view))return view;
    boundViews.add(view);

    // The view sizes itself: layout only places it and never scales it (it would scale sprites).
    view.computeLayoutData = (computed) => ({
        x: computed.left,
        y: computed.top,
        offsetX: 0,
        offsetY: 0,
        scaleX: 1,
        scaleY: 1
    });

    view.on("layout", (layout: Layout) => {
        const { width, height } = layout.computedLayout;
        view.setSize(width, height);
        // Inside a layout, position is an offset from the place layout computed.
        view.position.set(width * view.anchor.x, height * view.anchor.y);
    });

    return view;
}

/** "ui/arrow" is the frame "arrow" of the spritesheet "ui"; "dark_gradient" is a single image. */
export function findTextureByPath(path: string): Texture {
    const slash: number = path.indexOf("/");
    return slash < 0
        ? loader.findTexture(path)
        : loader.findTexture(path.slice(0, slash), path.slice(slash + 1));
}

function splitTexturePath(path: string): { texture: string, frame?: string } {
    const slash: number = path.indexOf("/");
    return slash < 0 ? { texture: path } : { texture: path.slice(0, slash), frame: path.slice(slash + 1) };
}

/** Text of an element: "textKey" is a localization key, "text" is shown as is. */
function readText(props: UiProps): string {
    if(typeof props.textKey === "string")return localization.get(props.textKey);
    return props.text === undefined ? "" : String(props.text);
}

function readNumber(value: unknown, fallback: number): number {
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

const builtInComponents: Record<string, UiComponentFactory> = {
    /** Box that groups and aligns its children. */
    container: () => new Container(),

    /**
     * Image. Layout scales it into its box; "objectFit": "contain" in the layout keeps proportions.
     * props: texture ("ui/frame" or "image")
     */
    sprite: (props) => new Sprite(findTextureByPath(String(props.texture ?? ""))),

    /**
     * Solid rectangle, e.g. a panel background.
     * props: color ("#000000" or 0x000000), alpha (0..1)
     */
    rect: (props) => new UiGraphics(
        new Color((props.color ?? 0x000000) as ColorSource).toNumber(),
        readNumber(props.alpha, 1)
    ),

    /**
     * Text that shrinks to fit its box.
     * props: text or textKey, style (text style), maxFontSize
     */
    text: (props) => {
        const text: UiText = new UiText();
        if(props.style)text.setStyle(props.style);
        if(props.maxFontSize !== undefined)text.setMaxFontSize(readNumber(props.maxFontSize, 64));
        text.setText(readText(props));
        return text;
    },

    /**
     * Big button with a text. Its height is always width / 2.5, so give it "aspectRatio": 2.5.
     * props: text or textKey, texture ("ui/play_button"), icon ("ui/coin")
     */
    button: (props) => {
        const button: Button = new Button();
        if(typeof props.texture === "string") {
            const { texture, frame } = splitTexturePath(props.texture);
            button.setTexture(texture, frame);
        }
        if(typeof props.icon === "string")button.setIcon(splitTexturePath(props.icon));
        button.setText(readText(props));
        return button;
    },

    /**
     * Square button with an icon.
     * props: icon ("ui/arrow"), iconRotation (degrees), background ("ui/icon_btn_back")
     */
    iconButton: (props) => {
        const button: IconButton = new IconButton();
        if(typeof props.background === "string")button.setBackgroundTexture(findTextureByPath(props.background));
        if(typeof props.icon === "string") {
            button.setIcon({
                ...splitTexturePath(props.icon),
                rotation: readNumber(props.iconRotation, 0) * PI / 180
            });
        }
        return button;
    }
};

const registry: Map<string, UiComponentFactory> = new Map(Object.entries(builtInComponents));

/** Makes a component available to every UI description by its type name. */
export function registerUiComponent(type: string, factory: UiComponentFactory): void {
    registry.set(type, factory);
}

export function getUiComponent(type: string): UiComponentFactory | undefined {
    return registry.get(type);
}

export function getUiComponentTypes(): Array<string> {
    return [...registry.keys()];
}
