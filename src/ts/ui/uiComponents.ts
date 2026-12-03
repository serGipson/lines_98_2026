import { Color, ColorSource, Container, Sprite, Text, Texture } from "pixi.js";
import type { Layout } from "@pixi/layout";
import { LayoutContainer } from "@pixi/layout/components";
import { loader } from "../logic/loader";
import { localization } from "../logic/localization";
import { PI } from "../constants";
import UiContainer from "../view/adaptive/UiContainer";
import UiSprite from "../view/adaptive/UiSprite";
import UiText from "../view/adaptive/UiText";
import { toTextStyleOptions } from "../view/adaptive/textStyle";
import { IconButton } from "../view/ui/buttons/IconButton";
import type { UiNodeData, UiProps } from "./uiData";
import { UiButton } from "./widgets/UiButton";
import { UiRect } from "./widgets/UiRect";

/** Creates the PixiJS object for one element of the UI data. */
export type UiComponentFactory = (props: UiProps) => Container;

/** How the editor shows a prop: a texture path, a text, a number, an angle in degrees, a color or any JSON. */
export type UiPropKind = "texture" | "text" | "number" | "angle" | "color" | "json";

export interface UiPropDefinition {
    name: string;
    kind: UiPropKind;
    /** One line for the editor's tooltip. */
    hint?: string;
}

export interface UiComponent {
    /** Creates the view from its props. */
    create: UiComponentFactory;
    /** Applies changed props to a view that exists (the editor changes props live). */
    update?: (view: Container, props: UiProps) => void;
    /** Props the editor offers to edit. */
    props?: Array<UiPropDefinition>;
    /** What the editor gives a new element of this type, so it shows up with a sensible size. */
    defaults?: Pick<UiNodeData, "layout" | "props">;
}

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
    const { texture, frame } = splitTexturePath(path);
    return loader.findTexture(texture, frame);
}

function splitTexturePath(path: string): { texture: string, frame?: string } {
    const slash: number = path.indexOf("/");
    return slash < 0 ? { texture: path } : { texture: path.slice(0, slash), frame: path.slice(slash + 1) };
}

/** Text of an element: "textKey" is a localization key, "text" is shown as is. */
function readText(props: UiProps): string {
    if(typeof props.textKey === "string" && props.textKey)return localization.get(props.textKey);
    return props.text === undefined ? "" : String(props.text);
}

function readNumber(value: unknown, fallback: number): number {
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function readColor(value: unknown, fallback: number): number {
    try {
        return new Color((value ?? fallback) as ColorSource).toNumber();
    } catch(e) {
        return fallback;
    }
}

const TEXT_PROPS: Array<UiPropDefinition> = [
    { name: "text", kind: "text", hint: "Shown as is" },
    { name: "textKey", kind: "text", hint: "Localization key; wins over text" }
];

function updateText(view: Container, props: UiProps): void {
    const text: UiText = view as UiText;
    if(props.style)text.setStyle(props.style);
    text.setMaxFontSize(readNumber(props.maxFontSize, 64));
    text.setText(readText(props));
}

const LABEL_BASE_STYLE = { fontFamily: "main", fill: 0xffffff, fontSize: 32 };

function updateLabel(view: Container, props: UiProps): void {
    const text: Text = view as Text,
        style: Record<string, unknown> = props.style && typeof props.style === "object" ? props.style as Record<string, unknown> : {};
    // A whole new style, so keys taken out of props.style don't stay.
    text.style = {
        ...LABEL_BASE_STYLE,
        ...toTextStyleOptions(style),
        wordWrap: props.wrap === true,
        align: typeof props.align === "string" ? props.align as "left" | "center" | "right" : "center"
    };
    text.text = readText(props);
    text.layout?.forceUpdate();
}

function updateRect(view: Container, props: UiProps): void {
    (view as UiRect).setStyle({
        color: readColor(props.color, 0x000000),
        alpha: readNumber(props.alpha, 1),
        radius: readNumber(props.radius, 0),
        borderColor: readColor(props.borderColor, 0xffffff),
        borderWidth: readNumber(props.borderWidth, 0)
    });
}

function readTexture(value: unknown): Texture | null {
    return typeof value === "string" && value ? findTextureByPath(value) : null;
}

function updateButton(view: Container, props: UiProps): void {
    const button: UiButton = view as UiButton;
    button.setStyle({
        color: readColor(props.color, 0x2A92E7),
        textColor: readColor(props.textColor, 0xffffff),
        radius: readNumber(props.radius, .3),
        maxFontSize: readNumber(props.maxFontSize, 48)
    });
    button.setBackgroundTexture(readTexture(props.texture));
    button.setIcon(readTexture(props.icon));
    button.setText(readText(props));
}

function updateIconButton(view: Container, props: UiProps): void {
    const button: IconButton = view as IconButton;
    button.setBackgroundTexture(findTextureByPath(
        typeof props.background === "string" && props.background ? props.background : "ui/icon_btn_back"
    ));
    if(typeof props.icon === "string" && props.icon) {
        button.setIcon({
            ...splitTexturePath(props.icon),
            rotation: readNumber(props.iconRotation, 0) * PI / 180
        });
    }
}

const builtInComponents: Record<string, UiComponent> = {
    /** Box that groups and aligns its children. */
    container: {
        create: () => new Container(),
        defaults: { layout: { width: "50%", height: 80, flexDirection: "row", alignItems: "center", gap: 8 } }
    },

    /** Image. Layout scales it into its box; "objectFit": "contain" in the layout keeps proportions. */
    sprite: {
        create: (props) => new Sprite(readTexture(props.texture) ?? Texture.EMPTY),
        update: (view, props) => {
            (view as Sprite).texture = readTexture(props.texture) ?? Texture.EMPTY;
            view.layout?.forceUpdate();
        },
        props: [{ name: "texture", kind: "texture", hint: "\"ui/frame\" (spritesheet/frame) or \"image\"; empty = set by code" }],
        defaults: { props: { texture: "ui/icon_btn_back" }, layout: { width: 64, height: 64, objectFit: "contain" } }
    },

    /**
     * Box that scrolls its children (drag or mouse wheel) when they don't fit.
     * Needs "overflow": "scroll" and a size; "backgroundColor" and "borderRadius" work too.
     */
    scroll: {
        create: () => new LayoutContainer(),
        defaults: { layout: { width: 200, height: 200, overflow: "scroll", flexDirection: "column", gap: 8 } }
    },

    /** Filled (rounded) rectangle; it can hold children, so it also works as a panel. */
    rect: {
        create: (props) => {
            const rect: UiRect = new UiRect();
            updateRect(rect, props);
            return rect;
        },
        update: updateRect,
        props: [
            { name: "color", kind: "color" },
            { name: "alpha", kind: "number", hint: "0 (transparent) .. 1 (solid); children keep theirs" },
            { name: "radius", kind: "number", hint: "Corner radius in px" },
            { name: "borderColor", kind: "color" },
            { name: "borderWidth", kind: "number", hint: "px, drawn inside the box; 0 = none" }
        ],
        defaults: { props: { color: "#ffffff", alpha: .3 }, layout: { width: 80, height: 40 } }
    },

    /** Text that shrinks to fit its box. */
    text: {
        create: (props) => {
            const text: UiText = new UiText();
            updateText(text, props);
            return text;
        },
        update: updateText,
        props: [
            ...TEXT_PROPS,
            { name: "maxFontSize", kind: "number" },
            { name: "style", kind: "json", hint: "Text style, e.g. {\"fill\": \"#ffffff\", \"stroke\": 0, \"strokeThickness\": 4}" }
        ],
        defaults: { props: { text: "Text" }, layout: { width: 120, height: 32 } }
    },

    /**
     * Plain PixiJS text measured by layout: with "wrap" it breaks lines at the box width,
     * and it shrinks when it doesn't fit ("objectFit": "scale-down" is the default).
     * "objectPosition": "center" places it in the middle of its box.
     */
    label: {
        create: (props) => {
            const text: Text = new Text();
            updateLabel(text, props);
            return text;
        },
        update: updateLabel,
        props: [
            ...TEXT_PROPS,
            { name: "style", kind: "json", hint: "Text style, e.g. {\"fontSize\": 40, \"fill\": \"#ffffff\", \"stroke\": 0, \"strokeThickness\": 4}" },
            { name: "wrap", kind: "json", hint: "true: break lines at the box width" },
            { name: "align", kind: "text", hint: "left | center | right (lines of wrapped text)" }
        ],
        defaults: { props: { text: "Label" }, layout: { width: 160, height: 40, objectPosition: "center" } }
    },

    /** Button with a text and/or an icon; fills the box the layout gives it. */
    button: {
        create: (props) => {
            const button: UiButton = new UiButton();
            updateButton(button, props);
            return button;
        },
        update: updateButton,
        props: [
            ...TEXT_PROPS,
            { name: "icon", kind: "texture", hint: "Icon before the text (alone when there is no text)" },
            { name: "color", kind: "color", hint: "Background, default #2A92E7" },
            { name: "textColor", kind: "color", hint: "Default #ffffff" },
            { name: "radius", kind: "number", hint: "Corners: 0 square .. .5 round ends; default .3" },
            { name: "maxFontSize", kind: "number", hint: "Default 48" },
            { name: "texture", kind: "texture", hint: "Stretched background image instead of the drawn one" }
        ],
        defaults: { props: { text: "Play" }, layout: { width: 160, height: 56 } }
    },

    /** Square button with an icon. */
    iconButton: {
        create: (props) => {
            const button: IconButton = new IconButton();
            updateIconButton(button, props);
            return button;
        },
        update: updateIconButton,
        props: [
            { name: "icon", kind: "texture", hint: "\"ui/arrow\"" },
            { name: "iconRotation", kind: "angle", hint: "Degrees" },
            { name: "background", kind: "texture", hint: "Default \"ui/icon_btn_back\"" }
        ],
        defaults: { props: { icon: "ui/close" }, layout: { width: 48, height: 48 } }
    }
};

const registry: Map<string, UiComponent> = new Map(Object.entries(builtInComponents));

/** A factory function is a component that can only be created (no live props, no editor fields). */
export function toUiComponent(component: UiComponent | UiComponentFactory): UiComponent {
    return typeof component === "function" ? { create: component } : component;
}

/** Makes a component available to every UI description by its type name. */
export function registerUiComponent(type: string, component: UiComponent | UiComponentFactory): void {
    registry.set(type, toUiComponent(component));
}

export function getUiComponent(type: string): UiComponent | undefined {
    return registry.get(type);
}

export function getUiComponentTypes(): Array<string> {
    return [...registry.keys()];
}
