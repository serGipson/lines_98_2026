/**
 * Turns on @pixi/layout (flexbox for PixiJS, powered by Yoga) for every renderer.
 * Import it before the Application is initialized: the renderer loads Yoga during its init.
 */
import { LayoutSystem } from "@pixi/layout";
import { ExtensionType, extensions } from "pixi.js";

// @pixi/layout registers its system for WebGL and WebGPU only,
// but the game also runs on the Canvas 2D fallback (?renderer=canvas).
extensions.add({ type: ExtensionType.CanvasSystem, name: "layout", ref: LayoutSystem });
