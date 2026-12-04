import { afterEach, describe, expect, it } from "vitest";
import { collectUsedPresets, getPresetOf, getUiPresetNames, registerUiPreset, resolveUiNode, unregisterUiPreset } from "./uiPresets";

describe("uiPresets", () => {
    afterEach(() => {
        getUiPresetNames().forEach(unregisterUiPreset);
    });

    it("builds an element from its base, with its own values on top", () => {
        registerUiPreset("closeButton", {
            type: "button",
            layout: { width: 56, height: 56, position: "absolute" },
            props: { icon: "ui/close", color: "#c0392b" }
        });
        const resolved = resolveUiNode({
            type: "button",
            preset: "closeButton",
            layout: { width: 64 },
            props: { color: "#2a92e7" }
        });
        expect(resolved.layout).toEqual({ width: 64, height: 56, position: "absolute" });
        expect(resolved.props).toEqual({ icon: "ui/close", color: "#2a92e7" });
    });

    it("sees changes of the base (the same object, edited in place)", () => {
        const preset = { type: "rect", props: { color: "#000000" } };
        registerUiPreset("panel", preset);
        preset.props = { color: "#ffffff" };
        expect(resolveUiNode({ type: "rect", preset: "panel" }).props).toEqual({ color: "#ffffff" });
    });

    it("leaves elements without a base as they are", () => {
        expect(resolveUiNode({ type: "label", props: { text: "A" } })).toEqual({ layout: {}, props: { text: "A" } });
        expect(getPresetOf({ type: "label" })).toBeUndefined();
    });

    it("refuses an unknown base and a base of another type", () => {
        registerUiPreset("closeButton", { type: "button" });
        expect(() => resolveUiNode({ type: "button", preset: "missing" })).toThrow(/unknown preset "missing"/);
        expect(() => resolveUiNode({ id: "box", type: "rect", preset: "closeButton" })).toThrow(/"rect".*"button"/);
    });

    it("lists the names sorted", () => {
        registerUiPreset("panel", { type: "rect" });
        registerUiPreset("closeButton", { type: "button" });
        expect(getUiPresetNames()).toEqual(["closeButton", "panel"]);
    });

    it("finds the components used inside data, through other components too", () => {
        registerUiPreset("closeButton", { type: "button" });
        registerUiPreset("windowPanel", {
            type: "rect",
            children: [{ id: "title", type: "label" }, { id: "close", type: "button", preset: "closeButton" }]
        });
        const screen = {
            type: "container",
            children: [{ id: "panel", type: "rect", preset: "windowPanel" }, { type: "label" }]
        };
        expect([...collectUsedPresets(screen)].sort()).toEqual(["closeButton", "windowPanel"]);
        expect([...collectUsedPresets({ type: "label" })]).toEqual([]);
    });

    it("stops at a component that contains itself", () => {
        registerUiPreset("loop", { type: "container", children: [{ type: "container", preset: "loop" }] });
        expect([...collectUsedPresets({ type: "container", preset: "loop" })]).toEqual(["loop"]);
    });
});
