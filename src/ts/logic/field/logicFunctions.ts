import { getRndInteger, isBetween } from "../../pureFunctions";
import { Point } from "../../interfaces";
import { BALL_TYPES, EMPTY_CELL } from "./constants";
import { HistoryStep } from "./interfaces";

export function getEmptyMatrix(rows: number, cols: number, emptyValue: number = 0): number[][] {
    return Array.from({ length: rows }, () => Array(cols).fill(emptyValue));
};

export function cloneMatrix(matrix: number[][]): number[][] {
    return matrix.map((row: number[]) => row.slice());
};

export function getRandomBallType(): number {
    return BALL_TYPES[getRndInteger(0, BALL_TYPES.length - 1)];
};

export function findPointsByCondition(matrix: any[][], condition: (cell: any, x: number, y: number) => boolean): Point[] {
    const points: Point[] = [];
    matrix.forEach((row: number[], y: number) => {
        row.forEach((cell: number, x: number) => {
            if(condition(cell, x, y)) {
                points.push({ x, y });
            }
        });
    });
    return points;
};

export function isThereRisenBall(matrix: number[][], point: Point): boolean {
    return isRisenBall(getMatrixValueByPoint(matrix, point));
};

export function isRisenBall(cell: number): boolean {
    return cell > EMPTY_CELL;
};

export function getMatrixValueByPoint(matrix: any[][], point: Point): any {
    if(!doesPointExistInMatrix(matrix, point))return undefined;
    return matrix[point.y][point.x];
};

export function doesPointExistInMatrix(matrix: any[][], point: Point): boolean {
    const row: number = matrix.length,
        col: number = matrix[0].length;
    return isBetween(point.x, 0, col - 1) && isBetween(point.y, 0, row - 1);
};

export function setMatrixValueByPoint(matrix: number[][], point: Point, value: number): boolean {
    try {
        matrix[point.y][point.x] = value;
        return true;
    } catch(e) {
        console.error(e);
        return false;
    }
};

export function isEmptyCell(cell: number): boolean {
    return cell === EMPTY_CELL;
};

export function findEmptyCellsPoints(matrix: number[][]): Array<Point> {
    return findPointsByCondition(matrix, (cell: number) => isEmptyCell(cell));
};

/** Points for the collected lines: one per ball. */
export function scoreForLines(lines: Array<Array<Point>>): number {
    return lines.reduce((sum: number, line: Array<Point>) => sum + line.length, 0);
};

export function historyStepToString(step: HistoryStep): string {
    return JSON.stringify(step);
};

export function historyStepFromString(text: string): HistoryStep {
    const parsed: HistoryStep | number[][] = JSON.parse(text);
    // Older saves kept only the board; no points were counted then.
    if(Array.isArray(parsed))return { matrix: parsed, score: 0 };
    return parsed;
};