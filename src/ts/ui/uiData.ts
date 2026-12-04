import type { LayoutStyles } from "@pixi/layout";

/** Settings of a component itself: texture, icon, text, color... (see uiComponents.ts). */
export type UiProps = Record<string, unknown>;

/**
 * One element of a UI description. A screen or a panel is a tree of these,
 * usually kept in a .json file and turned into PixiJS objects by buildUi().
 */
export interface UiNodeData {
    /** Name the code finds the element by: tree.get("settingsButton"). */
    id?: string;
    /** Registered component type: "container", "sprite", "avatar", "rect", "label", "button", "scroll", or a custom one. */
    type: string;
    /**
     * Name of a component (src/ts/view/layouts/presets/<name>.json, see uiPresets.ts):
     * its layout and props apply first, this element's own go on top, key by key.
     */
    preset?: string;
    /** Flexbox styles of @pixi/layout: sizes in px or %, min/max, gap, padding, alignment... */
    layout?: LayoutStyles;
    /** Settings passed to the component's factory. */
    props?: UiProps;
    children?: Array<UiNodeData>;
}
