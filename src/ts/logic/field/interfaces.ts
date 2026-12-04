import { Point } from "../../interfaces";

/** A step of the history: the board and the score before a move. */
export interface HistoryStep {
    matrix: number[][];
    score: number;
};

export interface FieldData {
    score: number;
    matrix: number[][];
    history: Array<string>;
};

export interface ItemInfo {
    /** Ball type, always positive (see BALL_TYPES). */
    type: number;
    point: Point;
};

/** A ball as the view needs it: its type and whether it has grown. */
export interface CellBall {
    type: number;
    risen: boolean;
};

/** The board for the view: rows of cells, null for an empty cell. */
export type FieldCells = Array<Array<CellBall | null>>;

export interface StepChanges {
    collect: Array<Array<Point>>;
    rise: Array<ItemInfo>;
    born: Array<ItemInfo>;
};

export interface Changes extends StepChanges {
    move: Array<Point>;
    /** The small ball the moved one pushed aside: [where it was, where it went], or [] when none was. */
    pushed: Array<Point>;
    score: number;
};