import { getRndInteger, isBetween } from "../../../pureFunctions";
import { Point } from "../../../interfaces";
import { BALL_TYPES, EMPTY_CELL } from "./constants";

export function getEmptyMatrix(rows: number, cols: number, emptyValue: number = 0): number[][] {
    return Array.from({ length: rows }, () => Array(cols).fill(emptyValue));
};

export function equalsMatrix(matrix1: number[][], matrix2: number[][]): boolean {
    return matrix1.every((row: number[], y: number) => row.every((cell: number, x: number) => cell === matrix2[y][x]));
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

export function isThereRaisedBall(matrix: number[][], point: Point): boolean {
    return isRisedBall(getMatrixValueByPoint(matrix, point));
};

export function isRisedBall(cell: number): boolean {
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

export function fieldCacheToFieldMatrix(history: string): number[][] {
    return JSON.parse(history);
};

export function fieldMatrixToFieldCache(fieldMatrix: number[][]): string {
    return JSON.stringify(fieldMatrix);
};