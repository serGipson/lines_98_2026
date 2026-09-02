import { Point } from "../../interfaces";

export interface LevelData {
    [result: string]: Array<string>;
};

export interface ChangeField {
    isStep: boolean;
    isSuccess: boolean;
};

export interface CollectData {
    center: Point;
    words: Array<string>;
    combinationResult: string;
};

export interface FieldCallbacks {
    change: (change: ChangeField) => void;
    collect: (collectData: CollectData) => void;
};