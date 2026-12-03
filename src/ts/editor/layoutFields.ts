/** Layout styles the inspector shows, grouped the way they are thought about. */

export interface LayoutFieldDefinition {
    key: string;
    /** Keywords for a list; without them it is a text field (px number, "15%", "auto"). */
    choices?: ReadonlyArray<string>;
    hint: string;
}

export interface LayoutGroupDefinition {
    title: string;
    fields: ReadonlyArray<LayoutFieldDefinition>;
}

const SIZE_HINT: string = "px (80) or % of the parent (15%)";
const ALIGN: ReadonlyArray<string> = ["flex-start", "center", "flex-end", "stretch", "baseline"];
const JUSTIFY: ReadonlyArray<string> = ["flex-start", "center", "flex-end", "space-between", "space-around", "space-evenly"];

export const LAYOUT_GROUPS: ReadonlyArray<LayoutGroupDefinition> = [
    {
        title: "Size",
        fields: [
            { key: "width", hint: `Width: ${SIZE_HINT}, or auto` },
            { key: "height", hint: `Height: ${SIZE_HINT}, or auto` },
            { key: "minWidth", hint: `Never narrower: ${SIZE_HINT}` },
            { key: "maxWidth", hint: `Never wider: ${SIZE_HINT}` },
            { key: "minHeight", hint: `Never lower: ${SIZE_HINT}` },
            { key: "maxHeight", hint: `Never higher: ${SIZE_HINT}` },
            { key: "aspectRatio", hint: "width / height, e.g. 1 for a square" }
        ]
    },
    {
        title: "Children",
        fields: [
            { key: "flexDirection", choices: ["row", "column", "row-reverse", "column-reverse"], hint: "Children go in a row or in a column" },
            { key: "justifyContent", choices: JUSTIFY, hint: "Where children go along the direction, and the free space between them" },
            { key: "alignItems", choices: ALIGN, hint: "Where children go across the direction" },
            { key: "gap", hint: "Space between children: px or %" },
            { key: "flexWrap", choices: ["nowrap", "wrap", "wrap-reverse"], hint: "Start a new line when children don't fit" }
        ]
    },
    {
        title: "In the parent",
        fields: [
            { key: "alignSelf", choices: ["auto", ...ALIGN], hint: "Overrides the parent's alignItems for this element" },
            { key: "flexGrow", hint: "Share of the free space it takes (0: none, 1: all / equal share)" },
            { key: "flexShrink", hint: "How much it gives up when there isn't enough space (default 1)" },
            { key: "flexBasis", hint: "Starting size along the direction before growing or shrinking" }
        ]
    },
    {
        title: "Padding",
        fields: [
            { key: "padding", hint: "Space inside, on every side: px or % of the width" },
            { key: "paddingLeft", hint: "Space inside, left" },
            { key: "paddingRight", hint: "Space inside, right" },
            { key: "paddingTop", hint: "Space inside, top" },
            { key: "paddingBottom", hint: "Space inside, bottom" }
        ]
    },
    {
        title: "Margin",
        fields: [
            { key: "margin", hint: "Space outside, on every side" },
            { key: "marginLeft", hint: "Space outside, left" },
            { key: "marginRight", hint: "Space outside, right" },
            { key: "marginTop", hint: "Space outside, top" },
            { key: "marginBottom", hint: "Space outside, bottom" }
        ]
    },
    {
        title: "Position",
        fields: [
            { key: "position", choices: ["relative", "absolute"], hint: "absolute: out of the flow, placed by left / top / right / bottom" },
            { key: "left", hint: "Offset from the parent's left edge" },
            { key: "top", hint: "Offset from the parent's top edge" },
            { key: "right", hint: "Offset from the parent's right edge" },
            { key: "bottom", hint: "Offset from the parent's bottom edge" }
        ]
    },
    {
        title: "Content",
        fields: [
            { key: "objectFit", choices: ["fill", "contain", "cover", "none", "scale-down"], hint: "How an image fits its box (sprites)" },
            { key: "objectPosition", hint: "Where an image sits in its box: center, top left, 50% 100%..." }
        ]
    }
];

export const KNOWN_LAYOUT_KEYS: ReadonlySet<string> = new Set(
    LAYOUT_GROUPS.flatMap((group) => group.fields.map((field) => field.key))
);
