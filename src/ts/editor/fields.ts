/**
 * Inputs of the inspector. Each commits a value when it is final: Enter, leaving the field,
 * choosing an option, or a step with the arrow keys. An empty field means "not set".
 */

import { createElement, createOption } from "./editorHost";

const NUMBER_WITH_UNIT: RegExp = /^(-?\d*\.?\d+)(%?)$/;

/** Text of a field -> layout value: "" unsets, "80" is a number, "15%" / "auto" stay strings. */
export function parseLayoutValue(text: string): unknown {
    const value: string = text.trim();
    if(!value)return undefined;
    if(/^-?\d*\.?\d+$/.test(value))return Number(value);
    if(value === "true")return true;
    if(value === "false")return false;
    return value;
}

export function formatValue(value: unknown): string {
    if(value === undefined)return "";
    return typeof value === "string" ? value : JSON.stringify(value);
}

export interface TextFieldOptions {
    value: unknown;
    placeholder?: string;
    hint?: string;
    /** Text -> value; throw to refuse it (the message is shown). */
    parse?: (text: string) => unknown;
    /** Arrow keys step numbers (keeping a % sign). */
    stepper?: boolean;
    onCommit: (value: unknown) => void;
}

export function createTextField(options: TextFieldOptions): HTMLInputElement {
    const input: HTMLInputElement = createElement("input"),
        parse = options.parse ?? parseLayoutValue;
    let committed: string = formatValue(options.value);

    input.type = "text";
    input.className = "ui-editor-input";
    input.value = committed;
    input.placeholder = options.placeholder ?? "";
    input.spellcheck = false;
    setHint(input, options.hint);

    const commit = (): void => {
        if(input.value === committed)return;
        try {
            const value: unknown = parse(input.value);
            options.onCommit(value);
            committed = input.value;
            setInvalid(input, null);
        } catch(error) {
            setInvalid(input, (error as Error).message);
        }
    };

    input.addEventListener("change", commit);
    input.addEventListener("keydown", (event: KeyboardEvent) => {
        if(event.key === "Enter") {
            commit();
            input.select();
        } else if(event.key === "Escape") {
            input.value = committed;
            setInvalid(input, null);
            input.blur();
        } else if(options.stepper && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
            const stepped: string | null = stepNumber(input.value || input.placeholder, event);
            if(stepped === null)return;
            event.preventDefault();
            input.value = stepped;
            commit();
        }
    });

    return input;
}

/** "15%" + ArrowUp -> "16%"; Shift steps by 10, Alt by 0.1. */
function stepNumber(text: string, event: KeyboardEvent): string | null {
    const match: RegExpMatchArray | null = text.trim().match(NUMBER_WITH_UNIT);
    if(!match && text.trim())return null;
    const number: number = match ? Number(match[1]) : 0,
        unit: string = match ? match[2] : "",
        step: number = (event.shiftKey ? 10 : event.altKey ? .1 : 1) * (event.key === "ArrowUp" ? 1 : -1),
        result: number = Math.round((number + step) * 1000) / 1000;
    return `${result}${unit}`;
}

export interface SelectFieldOptions {
    value: unknown;
    choices: ReadonlyArray<string>;
    hint?: string;
    /** What "not set" means here, e.g. the base element's value; shown in the first option. */
    placeholder?: string;
    onCommit: (value: string | undefined) => void;
}

/** A list of keywords; the first option "—" means not set. */
export function createSelectField(options: SelectFieldOptions): HTMLSelectElement {
    const select: HTMLSelectElement = createElement("select"),
        current: string = formatValue(options.value);

    select.className = "ui-editor-input";
    setHint(select, options.hint);
    select.add(createOption(options.placeholder ? `— ${options.placeholder}` : "—", ""));
    options.choices.forEach((choice) => select.add(createOption(choice, choice)));
    // A value from the file that the list doesn't know stays visible.
    if(current && !options.choices.includes(current))select.add(createOption(current, current));
    select.value = current;

    select.addEventListener("change", () => options.onCommit(select.value || undefined));
    return select;
}

export interface ColorFieldOptions {
    value: unknown;
    /** Shown while the field is empty, e.g. the base element's color. */
    placeholder?: string;
    onCommit: (value: string | undefined) => void;
}

/** A swatch with the system color picker and the text of the color. */
export function createColorField(options: ColorFieldOptions): HTMLElement {
    const wrap: HTMLDivElement = createElement("div"),
        swatch: HTMLInputElement = createElement("input");

    const text: HTMLInputElement = createTextField({
        value: options.value,
        placeholder: options.placeholder ?? "#000000",
        parse: (value: string) => value.trim() || undefined,
        onCommit: (value) => {
            if(typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value))swatch.value = value;
            options.onCommit(value as string | undefined);
        }
    });

    wrap.className = "ui-editor-color";
    swatch.type = "color";
    const shown: unknown = options.value ?? options.placeholder;
    swatch.value = typeof shown === "string" && /^#[0-9a-f]{6}$/i.test(shown) ? shown : "#000000";
    swatch.addEventListener("input", () => {
        text.value = swatch.value;
        text.dispatchEvent(new Event("change"));
    });

    wrap.append(swatch, text);
    return wrap;
}

export interface JsonFieldOptions {
    value: unknown;
    hint?: string;
    /** Shown while the field is empty, e.g. the base element's value. */
    placeholder?: string;
    onCommit: (value: unknown) => void;
}

/** Any JSON value, e.g. a text style. Committed when the field is left and the JSON is valid. */
export function createJsonField(options: JsonFieldOptions): HTMLTextAreaElement {
    const area: HTMLTextAreaElement = createElement("textarea");
    let committed: string = options.value === undefined ? "" : JSON.stringify(options.value, null, 2);

    area.className = "ui-editor-input ui-editor-json";
    area.value = committed;
    area.placeholder = options.placeholder ?? "";
    area.rows = Math.min(8, Math.max(2, (committed || area.placeholder).split("\n").length));
    area.spellcheck = false;
    setHint(area, options.hint);

    area.addEventListener("change", () => {
        if(area.value === committed)return;
        try {
            const value: unknown = area.value.trim() ? JSON.parse(area.value) : undefined;
            options.onCommit(value);
            committed = area.value;
            setInvalid(area, null);
        } catch(error) {
            setInvalid(area, (error as Error).message);
        }
    });
    return area;
}

function setHint(element: HTMLElement, hint: string | undefined): void {
    element.dataset.hint = hint ?? "";
    element.title = hint ?? "";
}

/** Marks a refused value; the tooltip shows why (and the hint again once it is fixed). */
function setInvalid(element: HTMLElement, message: string | null): void {
    element.classList.toggle("is-invalid", message !== null);
    element.title = message ?? element.dataset.hint ?? "";
}
