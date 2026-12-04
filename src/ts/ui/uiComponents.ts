import { Color, ColorSource, Container, Sprite, Text, Texture } from "pixi.js";
import type { Layout } from "@pixi/layout";
import { LayoutContainer } from "@pixi/layout/components";
import { PI } from "../constants";
import { toTextStyleOptions } from "./textStyle";
import type { UiNodeData, UiProps } from "./uiData";
import { UiButton } from "./widgets/UiButton";
import { UiAvatar } from "./widgets/UiAvatar";
import { UiRect } from "./widgets/UiRect";
import { getUiResources } from "./uiResources";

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

/** A view that lays out its own content in the box it is given (the field, the next balls). */
export interface ResizableView extends Container {
    resizeTo(width: number, height: number): void;
}

const sizedViews: WeakSet<Container> = new WeakSet();

/**
 * Gives the view the size of the box layout computes for it, every time it changes.
 * Layout places a plain container by its top-left corner and never scales it,
 * so the view draws its content from (0, 0) to (width, height).
 */
export function sizeFromLayout<T extends ResizableView>(view: T): T {
    if(sizedViews.has(view))return view;
    sizedViews.add(view);
    view.on("layout", (layout: Layout) => {
        view.resizeTo(layout.computedLayout.width, layout.computedLayout.height);
    });
    return view;
}

/**
 * The scroll offset of a "scroll" element. @pixi/layout keeps it in the container's trackpad,
 * which it doesn't expose; its x / y setters stop any running fling too.
 */
function getScrollTrackpad(view: Container): { x: number, y: number } | null {
    if(!(view instanceof LayoutContainer))return null;
    return (view as unknown as { _trackpad?: { x: number, y: number } })._trackpad ?? null;
}

/** Scrolls a "scroll" element back to its start. */
export function scrollToStart(view: Container): void {
    const trackpad = getScrollTrackpad(view);
    if(!trackpad)return;
    trackpad.x = 0;
    trackpad.y = 0;
}

/**
 * Scrolls a vertical "scroll" element so its item stands in the middle, as far as the content
 * allows (the first items stay at the top, the last ones at the bottom).
 * Call it once the whole list has its layout (after the layout pass that placed the item).
 */
export function scrollToItem(view: Container, item: Container): void {
    const trackpad = getScrollTrackpad(view),
        box = view.layout?.computedLayout,
        itemBox = item.layout?.computedLayout;
    if(!trackpad || !box || !itemBox)return;
    const contentHeight: number = contentParentOf(view).children.reduce((bottom: number, child: Container) => {
            const childBox = child.layout?.computedLayout;
            return childBox ? Math.max(bottom, childBox.top + childBox.height) : bottom;
        }, 0),
        lowest: number = Math.min(0, box.height - contentHeight),
        centered: number = box.height * .5 - (itemBox.top + itemBox.height * .5);
    trackpad.y = Math.min(0, Math.max(lowest, centered));
}

/** Where the children of a view live: a LayoutContainer (scroll) keeps them in its overflowContainer. */
export function contentParentOf(view: Container): Container {
    return view instanceof LayoutContainer ? view.overflowContainer : view;
}

/** Texture by its path in the UI data, from what the game gave configureUi(). */
export function findTextureByPath(path: string): Texture {
    return getUiResources().findTexture(path);
}

/** Text of an element: "textKey" is a key the game translates (configureUi), "text" is shown as is. */
function readText(props: UiProps): string {
    if(typeof props.textKey === "string" && props.textKey)return getUiResources().getText(props.textKey);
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
    button.setIconRotation(readNumber(props.iconRotation, 0) * PI / 180);
    button.setIconRound(props.iconRound === true);
    button.setText(readText(props));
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

    /** Picture cut to a circle in the middle of its box, covering it (avatars). */
    avatar: {
        create: (props) => {
            const avatar: UiAvatar = new UiAvatar();
            avatar.setTexture(readTexture(props.texture));
            return avatar;
        },
        update: (view, props) => (view as UiAvatar).setTexture(readTexture(props.texture)),
        props: [{ name: "texture", kind: "texture", hint: "\"avatars/avatar_def\"; empty = set by code" }],
        defaults: { props: { texture: "avatars/avatar_def" }, layout: { width: 64, height: 64 } }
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
            { name: "iconRotation", kind: "angle", hint: "Turn of the icon in degrees" },
            { name: "iconRound", kind: "json", hint: "true: the icon is cut to a circle (avatars)" },
            { name: "color", kind: "color", hint: "Background, default #2A92E7" },
            { name: "textColor", kind: "color", hint: "Default #ffffff" },
            { name: "radius", kind: "number", hint: "Corners: 0 square .. .5 round ends; default .3" },
            { name: "maxFontSize", kind: "number", hint: "Default 48" },
            { name: "texture", kind: "texture", hint: "Stretched background image instead of the drawn one" }
        ],
        defaults: { props: { text: "Play" }, layout: { width: 160, height: 56 } }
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
