import { Point } from "../../interfaces";
import { Ball } from "./Ball";
import { Tile } from "./Tile";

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

export interface AnimCollectData {
    ball: Ball;
    wait: number;
    tile: Tile;
};

export interface InfoPanelInitData {
    backStepCallback: () => void;
    cancelCallback: () => void;
};