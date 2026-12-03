import { describe, expect, it } from "vitest";
import type { UiNodeData } from "../view/ui/layout/uiData";
import { cloneWithNewIds, collectIds, contains, findPlace, insertChild, removeChild, uniqueId } from "./uiDataEdits";

function sampleTree(): { root: UiNodeData, bar: UiNodeData, play: UiNodeData, back: UiNodeData } {
    const play: UiNodeData = { id: "play", type: "button" },
        back: UiNodeData = { id: "back1", type: "iconButton" },
        bar: UiNodeData = { id: "bar", type: "container", children: [play, back] },
        root: UiNodeData = { type: "container", children: [bar] };
    return { root, bar, play, back };
}

describe("findPlace", () => {
    it("finds the parent and index of a nested node", () => {
        const { root, bar, back } = sampleTree();
        expect(findPlace(root, back)).toEqual({ parent: bar, index: 1 });
        expect(findPlace(root, bar)).toEqual({ parent: root, index: 0 });
    });

    it("has no place for the root or a stranger", () => {
        const { root } = sampleTree();
        expect(findPlace(root, root)).toBeNull();
        expect(findPlace(root, { type: "rect" })).toBeNull();
    });
});

describe("contains", () => {
    it("is true for the node itself and its descendants only", () => {
        const { root, bar, play } = sampleTree();
        expect(contains(bar, bar)).toBe(true);
        expect(contains(bar, play)).toBe(true);
        expect(contains(play, bar)).toBe(false);
        expect(contains(root, play)).toBe(true);
    });
});

describe("ids", () => {
    it("collects every id of a tree", () => {
        expect([...collectIds(sampleTree().root)].sort()).toEqual(["back1", "bar", "play"]);
    });

    it("makes a free id from a base, dropping its number", () => {
        const taken: Set<string> = new Set(["button1", "button2", "back1"]);
        expect(uniqueId("button", taken)).toBe("button3");
        expect(uniqueId("back1", taken)).toBe("back2");
        expect(uniqueId("", taken)).toBe("element1");
    });

    it("clones a subtree with ids that don't clash", () => {
        const { root, bar } = sampleTree(),
            taken: Set<string> = collectIds(root),
            copy: UiNodeData = cloneWithNewIds(bar, taken);
        expect(copy).not.toBe(bar);
        expect(copy.id).toBe("bar1");
        expect(copy.children?.map((child) => child.id)).toEqual(["play1", "back2"]);
        expect(bar.children?.[0].id).toBe("play");
        expect(taken.has("play1")).toBe(true);
    });
});

describe("insertChild / removeChild", () => {
    it("inserts at an index, clamped to the list", () => {
        const { bar } = sampleTree(),
            rect: UiNodeData = { type: "rect" };
        insertChild(bar, 1, rect);
        expect(bar.children?.[1]).toBe(rect);
        insertChild(bar, 99, { type: "text" });
        expect(bar.children?.[3].type).toBe("text");
    });

    it("creates the children list when there is none, and drops it when it empties", () => {
        const leaf: UiNodeData = { type: "container" },
            child: UiNodeData = { type: "rect" };
        insertChild(leaf, 0, child);
        expect(leaf.children).toEqual([child]);
        expect(removeChild(leaf, 0)).toBe(child);
        expect("children" in leaf).toBe(false);
    });
});
