import { Point } from "../../../interfaces";

export interface FieldData {
    score: number;
    matrix: number[][];
    history: Array<string>;
};

export interface ItemInfo {
    type: number;
    point: Point;
    isRised: boolean;
};

export interface StepChanges {
    collect: Array<Array<Point>>;
    rise: Array<ItemInfo>;
    born: Array<ItemInfo>;
};

export interface Changes extends StepChanges {
    move: Array<Point>;
    score: number;
};