/**
 * Text styles written in the PixiJS 7 format, applied to PixiJS 8 Text.
 *
 * The game's styles still use two v7 conventions that PixiJS 8 does not understand:
 * - `stroke` (color) + `strokeThickness` (width) as separate keys; v8 wants `stroke: { color, width }`.
 *   In v7 no thickness meant no stroke, while in v8 a bare stroke color draws a 1px stroke.
 * - `fill: [color, color, ...]` for a vertical gradient; v8 needs a FillGradient.
 */

import { Color, FillGradient, Text, TextStyleOptions } from "pixi.js";

/** A style object in the v7 format (any other keys are passed to PixiJS as they are). */
export type LegacyTextStyle = Record<string, any>;

/** Stroke as v7 kept it: color and thickness set independently. v7 defaults: black, 0 (no stroke). */
export interface LegacyStroke {
    color: any;
    width: number;
}

export function createLegacyStroke(): LegacyStroke {
    return { color: 0x000000, width: 0 };
}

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

/** Applies a (partial) v7-format style to a Text, key by key, as the game's setStyle() always did. */
export function applyTextStyle(text: Text, style: LegacyTextStyle, stroke: LegacyStroke): void {
    let strokeChanged: boolean = false;

    Object.keys(style).forEach((key: string) => {
        const value: any = style[key];
        if(key === "stroke") {
            stroke.color = value;
            strokeChanged = true;
        } else if(key === "strokeThickness") {
            stroke.width = Number(value) || 0;
            strokeChanged = true;
        } else {
            (text.style as any)[key] = key === "fill" ? toFill(value) : value;
        }
    });

    if(strokeChanged) {
        text.style.stroke = { color: stroke.color, width: stroke.width };
    }
}

/** Converts a complete v7-format style (e.g. for a Text constructor) to PixiJS 8 options. */
export function toTextStyleOptions(style: LegacyTextStyle): TextStyleOptions {
    const { stroke, strokeThickness, fill, ...rest } = style,
        options: any = { ...rest };
    if(fill !== undefined)options.fill = toFill(fill);
    if(strokeThickness)options.stroke = { color: stroke ?? 0x000000, width: strokeThickness };
    return options;
}
