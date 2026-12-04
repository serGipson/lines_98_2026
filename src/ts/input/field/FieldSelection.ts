/**
 * Ball selection rules for the field (interaction layer).
 * Has no PixiJS or DOM dependencies: it only decides what should happen on a tap
 * and reports it through the handlers, so it can be unit-tested in plain Node.
 */

import { Point } from "../../interfaces";

export interface FieldSelectionHandlers {
    /** Logic: is there a grown ball in this cell? */
    hasRisenBall(point: Point): boolean;
    /** Controller: try to move the ball; returns true if the move happened. */
    tryMove(from: Point, to: Point): boolean;

    /** Visual: remove the selection highlight from every cell. */
    clearHighlight(): void;
    /** Visual: highlight the cell of the selected ball. */
    highlight(point: Point): void;
    /** Visual: feedback that a ball was picked. */
    animSelect(point: Point): void;
    /** Visual: feedback that the ball at `from` cannot reach `to`. */
    animWrongMove(from: Point, to: Point): void;
}

export class FieldSelection {
    private selected: Point | null = null;

    constructor(private handlers: FieldSelectionHandlers) {}

    /** The selected ball, if it is still there. */
    public getSelected(): Point | null {
        if(!this.selected || !this.handlers.hasRisenBall(this.selected))return null;
        return this.selected;
    }

    /**
     * Handles a tap on a cell:
     * - a grown ball becomes the selected one;
     * - otherwise, with a ball selected, it tries to move it there;
     *   if the move is impossible, the selection stays and "wrong move" feedback is shown;
     * - otherwise nothing happens.
     */
    public tap(point: Point): void {
        const tappedRisenBall: boolean = this.handlers.hasRisenBall(point),
            selected: Point | null = this.getSelected();

        this.clear();

        if(tappedRisenBall) {
            this.handlers.animSelect(point);
            this.select(point);
        } else if(selected) {
            if(!this.handlers.tryMove(selected, point)) {
                this.handlers.animWrongMove(selected, point);
                this.select(selected);
            }
        }
    }

    /** Forgets the selected ball and removes its highlight (a new board: new game, step back). */
    public reset(): void {
        this.clear();
    }

    private select(point: Point): void {
        this.selected = { x: point.x, y: point.y };
        this.handlers.highlight(point);
    }

    private clear(): void {
        this.selected = null;
        this.handlers.clearHighlight();
    }
}
