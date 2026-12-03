import type { Container } from "pixi.js";
import { stage } from "../view/stage";
import { getBuiltUiTrees } from "../view/ui/layout/buildUi";
import { isBoundToLayout } from "../view/ui/layout/uiComponents";
import type { EditorElement } from "./EditorState";

/** Rectangle in stage coordinates: the logical pixels of the canvas, before any CSS zoom. */
export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** The box layout computed for an element (not the bounds of what it draws). */
export function getLayoutBox(view: Container): Box | null {
    const layout = view.layout,
        parent: Container | null = view.parent;
    if(!layout || !parent)return null;

    const { left, top, width, height } = layout.computedLayout,
        // Inside a layout, position is an offset from the computed place; for views bound
        // to the layout it is only their anchor point inside the box.
        offsetX: number = isBoundToLayout(view) ? 0 : view.position.x,
        offsetY: number = isBoundToLayout(view) ? 0 : view.position.y,
        start = parent.toGlobal({ x: left + offsetX, y: top + offsetY }),
        end = parent.toGlobal({ x: left + offsetX + width, y: top + offsetY + height });

    return {
        x: Math.min(start.x, end.x),
        y: Math.min(start.y, end.y),
        width: Math.abs(end.x - start.x),
        height: Math.abs(end.y - start.y)
    };
}

/** True when the element and all its parents are visible and it is on the stage. */
export function isShown(view: Container): boolean {
    const stageRoot: Container = stage.getStage();
    let current: Container | null = view;
    while(current) {
        if(!current.visible || current.destroyed)return false;
        if(current === stageRoot)return true;
        current = current.parent;
    }
    return false;
}

function contains(box: Box, x: number, y: number): boolean {
    return x >= box.x && y >= box.y && x <= box.x + box.width && y <= box.y + box.height;
}

/**
 * The element under a point of the stage. When boxes overlap the smallest one wins,
 * so a button is picked rather than the panel background behind it.
 */
export function pickElement(x: number, y: number): EditorElement | null {
    let best: EditorElement | null = null,
        bestArea: number = Infinity;

    getBuiltUiTrees().forEach((tree) => {
        tree.views.forEach((view) => {
            if(!isShown(view))return;
            const box: Box | null = getLayoutBox(view);
            if(!box || !contains(box, x, y))return;
            const area: number = box.width * box.height;
            if(area <= bestArea) {
                best = { tree, view };
                bestArea = area;
            }
        });
    });

    return best;
}
