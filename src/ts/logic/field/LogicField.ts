import { matchDistance, mixArray } from "../../pureFunctions";
import { Point } from "../../interfaces";
import { EMPTY_CELL, FIELD_SIZE, HISTORY_MAX_LENGTH, NEW_BALLS_COUNT } from "./constants";
import { findMatches } from "./findMatches";
import { findPath } from "./findPath";
import { CellBall, Changes, FieldCells, FieldData, HistoryStep, ItemInfo, StepChanges } from "./interfaces";
import { cloneMatrix, historyStepFromString, historyStepToString, findEmptyCellsPoints, findPointsByCondition, getEmptyMatrix, getMatrixValueByPoint, getRandomBallType, isEmptyCell, isRisenBall, isThereRisenBall, scoreForLines, setMatrixValueByPoint } from "./logicFunctions";

export class LogicalField {
    private score: number = 0;
    private matrix: number[][] = [];

    private history: Array<string> = [];

    public load(data: FieldData): void {
        this.score = data.score ?? 0;
        this.matrix = cloneMatrix(data.matrix);
        // Saves of older versions may have no history.
        this.history = data.history?.slice(0) ?? [];
    }

    public gener(): void {
        this.clean();
        this.step();
        this.step();
    }

    public clean(): void {
        this.score = 0;
        this.matrix = getEmptyMatrix(FIELD_SIZE, FIELD_SIZE);
        this.history = [];
    }

    public isThereRisenBall(point: Point): boolean {
        return isThereRisenBall(this.matrix, point);
    }

    public move(from: Point, to: Point): Changes | null {
        const fromBall: number = getMatrixValueByPoint(this.matrix, from);
        if(!isRisenBall(fromBall))return null;

        const path: Array<Point> = findPath(this.matrix, from, to);
        if(path.length === 0)return null;

        this.saveHistory();

        setMatrixValueByPoint(this.matrix, from, EMPTY_CELL);
        const replacedToNear: Point | null = this.moveToNearEmptyCell(to);
        setMatrixValueByPoint(this.matrix, to, fromBall);

        const oldScore: number = this.score;

        const stepChanges: StepChanges = this.step();

        const isToEmpty: boolean = isEmptyCell(getMatrixValueByPoint(this.matrix, to));
        let pushedBack: boolean = false;

        // The moved ball was collected at once: the small ball it pushed aside goes back.
        // Only while it is still small: a ball that has grown since stays where it grew.
        if(isToEmpty && replacedToNear) {
            const replacedToNearValue: number = getMatrixValueByPoint(this.matrix, replacedToNear);
            if(!isEmptyCell(replacedToNearValue) && !isRisenBall(replacedToNearValue)) {
                setMatrixValueByPoint(this.matrix, to, replacedToNearValue);
                setMatrixValueByPoint(this.matrix, replacedToNear, EMPTY_CELL);
                pushedBack = true;
            }
        }

        return {
            ...stepChanges,
            score: this.score - oldScore,
            move: path,
            pushed: replacedToNear && !pushedBack ? [to, replacedToNear] : []
        };
    }

    private moveToNearEmptyCell(from: Point): Point | null {
        const value: number = getMatrixValueByPoint(this.matrix, from);
        if(isEmptyCell(value))return null;

        const emptyCells: Array<Point> = findEmptyCellsPoints(this.matrix),
            distanceSorted: Array<Point> = emptyCells.sort((a: Point, b: Point) => {
                return matchDistance(from, a) - matchDistance(from, b);
            }),
            nearest: Point | undefined = distanceSorted[0];

        if(!nearest)return null;
        setMatrixValueByPoint(this.matrix, from, EMPTY_CELL);
        setMatrixValueByPoint(this.matrix, nearest, value);
        return nearest;
    }

    public getScore(): number {
        return this.score;
    }

    public getMatrix(): number[][] {
        return cloneMatrix(this.matrix);
    }

    /** The board for the view: what lies in every cell. */
    public getCells(): FieldCells {
        return this.matrix.map((row: number[]) => row.map((value: number): CellBall | null => {
            if(isEmptyCell(value))return null;
            return { type: Math.abs(value), risen: isRisenBall(value) };
        }));
    }

    public getHistory(): Array<string> {
        return this.history.slice(0);
    }

    public getData(): FieldData {
        return {
            score: this.getScore(),
            matrix: this.getMatrix(),
            history: this.getHistory()
        };
    }

    public getNextBallsTypes(): Array<number> {
        return this.findSmallBallsPoints()
            .map((point: Point) => Math.abs(getMatrixValueByPoint(this.matrix, point)));
    }

    public isGameOver(): boolean {
        return findPointsByCondition(this.matrix, (ball: number) => !isRisenBall(ball)).length === 0;
    }

    private step(): StepChanges {
        const firstMatches: Array<Array<Point>> = this.match();
        if(firstMatches.length > 0)return {
            rise: [],
            collect: firstMatches,
            born: []
        };

        return {
            rise: this.riseBalls(),
            born: this.addNewBalls(),
            collect: this.match()
        };
    }

    private riseBalls(): Array<ItemInfo> {
        return this.findSmallBallsPoints()
            .map((point: Point) => {
                const type: number = Math.abs(getMatrixValueByPoint(this.matrix, point));
                setMatrixValueByPoint(this.matrix, point, type);
                return { type, point };
            });
    }

    private findSmallBallsPoints(): Array<Point> {
        return findPointsByCondition(this.matrix, (ball: number) => !isEmptyCell(ball) && !isRisenBall(ball));
    }

    private addNewBalls(): Array<ItemInfo> {
        const emptyCells: Array<Point> = mixArray(findEmptyCellsPoints(this.matrix));
        return emptyCells.slice(0, NEW_BALLS_COUNT).map((point: Point) => {
            const type: number = getRandomBallType();
            setMatrixValueByPoint(this.matrix, point, -type);
            return { type, point };
        });
    }

    /** Collects the lines there are and counts their points. */
    private match(): Array<Array<Point>> {
        const matches: Array<Array<Point>> = findMatches(this.matrix);
        matches.flat().forEach((point: Point) => {
            setMatrixValueByPoint(this.matrix, point, EMPTY_CELL);
        });
        this.score += scoreForLines(matches);
        return matches;
    }

    public backStep(): boolean {
        const lastHistory: string | undefined = this.history.pop();
        if(!lastHistory)return false;
        const step: HistoryStep = historyStepFromString(lastHistory);
        this.matrix = step.matrix;
        this.score = step.score;
        return true;
    }

    private saveHistory(): void {
        this.history.push(historyStepToString({ matrix: this.getMatrix(), score: this.score }));
        while(this.history.length > HISTORY_MAX_LENGTH) {
            this.history.shift();
        }
    }
};