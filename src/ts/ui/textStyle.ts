/**
 * Text styles written in the PixiJS 7 format, turned into PixiJS 8 options
 * (layout "label" styles, particle texts, pixiBuilder configs).
 *
 * The game's styles still use two v7 conventions that PixiJS 8 does not understand:
 * - `stroke` (color) + `strokeThickness` (width) as separate keys; v8 wants `stroke: { color, width }`.
 *   In v7 no thickness meant no stroke, while in v8 a bare stroke color draws a 1px stroke.
 * - `fill: [color, color, ...]` for a vertical gradient; v8 needs a FillGradient.
 */

import { Color, FillGradient, TextStyleOptions } from "pixi.js";

/** A style object in the v7 format (any other keys are passed to PixiJS as they are). */
export type LegacyTextStyle = Record<string, any>;

/**
 * v7 `fill` → v8 fill. An array of colors becomes a vertical gradient with the stops v7 used
 * when none were given: color i at i / (n + 1), plus the first color at 0 and the last at 1.
 * (v7 restarted the gradient on every line of multi-line text; here it spans the whole text.)
 */
export function toFill(fill: any): any {
    if(!Array.isArray(fill))return fill;
    if(fill.length === 0)return 0xffffff;
    if(fill.length === 1)return fill[0];

    const gradient: FillGradient = new FillGradient({
            start: { x: 0, y: 0 },
            end: { x: 0, y: 1 },
            textureSpace: "local"
        }),
        colors: number[] = fill.map((color: any) => Color.shared.setValue(color).toNumber()),
        n: number = colors.length;

    gradient.addColorStop(0, colors[0]);
    colors.forEach((color: number, i: number) => gradient.addColorStop((i + 1) / (n + 1), color));
    gradient.addColorStop(1, colors[n - 1]);
    return gradient;
}

/** Converts a complete v7-format style (e.g. for a Text constructor) to PixiJS 8 options. */
export function toTextStyleOptions(style: LegacyTextStyle): TextStyleOptions {
    const { stroke, strokeThickness, fill, ...rest } = style,
        options: any = { ...rest };
    if(fill !== undefined)options.fill = toFill(fill);
    if(strokeThickness)options.stroke = { color: stroke ?? 0x000000, width: strokeThickness };
    return options;
}
