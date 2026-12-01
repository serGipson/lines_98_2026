/**
 * Pointer input for the field grid (interaction layer).
 * One listener on the grid container replaces a listener per tile: the pointer position
 * is converted to cell coordinates and reported through the tap callback.
 *
 * Only PixiJS types are imported, so this module also loads in plain Node (unit tests).
 */

import type { Container, FederatedPointerEvent } from "pixi.js-legacy";
import { Point } from "../../../interfaces";

export interface GridSize {
    rows: number;
    cols: number;
    /** Cell size in the grid container's local coordinates. */
    cellSize: number;
}

/** Cell under a position in grid-local coordinates, or null outside the grid. */
export function positionToCell(position: Point, grid: GridSize): Point | null {
    const x: number = Math.floor(position.x / grid.cellSize),
        y: number = Math.floor(position.y / grid.cellSize);
    if(x < 0 || y < 0 || x >= grid.cols || y >= grid.rows)return null;
    return { x, y };
}

export class FieldInput {
    private tapCallback: ((point: Point) => void) | null = null;

    /**
     * @param target container whose local (0, 0) is the top-left corner of the grid
     *               (the tiles are laid out at `x * cellSize`, `y * cellSize` inside it)
     */
    constructor(private target: Container, private grid: GridSize) {
        this.init();
    }

    /** Called with the cell coordinates when the grid is tapped. */
    public setTapCallback(callback: (point: Point) => void): void {
        this.tapCallback = callback;
    }

    private init(): void {
        this.target.eventMode = "static";
        this.target.cursor = "pointer";
        // Any object with contains() works as a hit area; the grid rectangle is all that is needed.
        this.target.hitArea = {
            contains: (x: number, y: number): boolean => positionToCell({ x, y }, this.grid) !== null,
        };
        this.target.on("pointerdown", (event: FederatedPointerEvent) => this.onPointerDown(event));
    }

    private onPointerDown(event: FederatedPointerEvent): void {
        const local: Point = event.getLocalPosition(this.target),
            cell: Point | null = positionToCell(local, this.grid);
        if(!cell)return;
        this.tapCallback?.(cell);
    }
}
