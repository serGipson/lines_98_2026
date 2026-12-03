/** Longest object or array written on one line, e.g. { "icon": "ui/plus", "iconRotation": 45 }. */
const INLINE_MAX_LENGTH: number = 100;
const INDENT: string = "    ";

/**
 * JSON text of a UI description the way people write it by hand: four spaces,
 * short flat objects on one line. Saving from the editor then keeps git diffs small.
 */
export function formatLayoutJson(value: unknown): string {
    return format(value, 0) + "\n";
}

function format(value: unknown, depth: number): string {
    if(Array.isArray(value)) {
        if(!value.length)return "[]";
        const inline: string | null = formatInline(value);
        if(inline !== null)return inline;
        const items: Array<string> = value.map((item) => INDENT.repeat(depth + 1) + format(item, depth + 1));
        return `[\n${items.join(",\n")}\n${INDENT.repeat(depth)}]`;
    }

    if(isObject(value)) {
        const entries: Array<[string, unknown]> = Object.entries(value).filter(([, item]) => item !== undefined);
        if(!entries.length)return "{}";
        const inline: string | null = formatInline(value);
        if(inline !== null)return inline;
        const items: Array<string> = entries.map(([key, item]) =>
            `${INDENT.repeat(depth + 1)}${JSON.stringify(key)}: ${format(item, depth + 1)}`
        );
        return `{\n${items.join(",\n")}\n${INDENT.repeat(depth)}}`;
    }

    return JSON.stringify(value) ?? "null";
}

/** One line when every value is plain (no objects or arrays inside) and it is short enough. */
function formatInline(value: Array<unknown> | Record<string, unknown>): string | null {
    const items: Array<unknown> = Array.isArray(value) ? value : Object.values(value);
    if(items.some((item) => Array.isArray(item) || isObject(item)))return null;

    const text: string = Array.isArray(value)
        ? `[${value.map((item) => JSON.stringify(item)).join(", ")}]`
        : `{ ${Object.entries(value)
            .filter(([, item]) => item !== undefined)
            .map(([key, item]) => `${JSON.stringify(key)}: ${JSON.stringify(item)}`)
            .join(", ")} }`;
    return text.length <= INLINE_MAX_LENGTH ? text : null;
}

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
