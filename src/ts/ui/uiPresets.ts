import type { LayoutStyles } from "@pixi/layout";
import type { UiNodeData, UiProps } from "./uiData";

/**
 * A component (preset): an element with props, layout and children that many elements share,
 * like a component in Figma. An element with "preset": "closeButton" is built from it and keeps
 * only what it changes on top (layout and props of its root); the children always come from
 * the component. Editing the component changes every element made from it.
 * Kept in src/ts/view/layouts/presets/<name>.json, one component per file.
 */
export interface UiPresetData {
    type: string;
    layout?: LayoutStyles;
    props?: UiProps;
    children?: Array<UiNodeData>;
}

/** What an element is built with: its component's values, then its own on top, key by key. */
export interface ResolvedUiNode {
    layout: LayoutStyles;
    props: UiProps;
}

const presets: Map<string, UiPresetData> = new Map();

/** Makes components available by name; the game registers the files in view/setupUi.ts. */
export function registerUiPresets(record: Record<string, UiPresetData>): void {
    Object.entries(record).forEach(([name, data]) => registerUiPreset(name, data));
}

export function registerUiPreset(name: string, data: UiPresetData): void {
    presets.set(name, data);
}

/** Forgets a component (the editor undoing one it has made). */
export function unregisterUiPreset(name: string): void {
    presets.delete(name);
}

export function getUiPreset(name: string): UiPresetData | undefined {
    return presets.get(name);
}

/** Every component name, sorted. */
export function getUiPresetNames(): Array<string> {
    return [...presets.keys()].sort((first, second) => first.localeCompare(second));
}

/** The component of an element; throws when it names one that doesn't exist or is of another type. */
export function getPresetOf(data: UiNodeData): UiPresetData | undefined {
    if(data.preset === undefined)return undefined;
    const preset: UiPresetData | undefined = presets.get(data.preset);
    if(!preset)throw new Error(`UI: unknown preset "${data.preset}"`);
    if(preset.type !== data.type) {
        throw new Error(`UI: element "${data.id ?? data.type}" is a "${data.type}", its preset "${data.preset}" is a "${preset.type}"`);
    }
    return preset;
}

/** Layout and props an element is built with. */
export function resolveUiNode(data: UiNodeData): ResolvedUiNode {
    const preset: UiPresetData | undefined = getPresetOf(data);
    return {
        layout: { ...(preset?.layout ?? {}), ...(data.layout ?? {}) },
        props: { ...(preset?.props ?? {}), ...(data.props ?? {}) }
    };
}

/** The components used inside a piece of UI data, at any depth (through other components too). */
export function collectUsedPresets(data: UiNodeData | UiPresetData, found: Set<string> = new Set()): Set<string> {
    const node: UiNodeData = data as UiNodeData;
    if(node.preset !== undefined && !found.has(node.preset)) {
        found.add(node.preset);
        const preset: UiPresetData | undefined = presets.get(node.preset);
        if(preset)collectUsedPresets(preset, found);
    }
    node.children?.forEach((child) => collectUsedPresets(child, found));
    return found;
}
