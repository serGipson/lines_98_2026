import { addPoints, cloneObject, equalsPoints, multiplePoints } from "../../../pureFunctions";
import { Point } from "../../../interfaces";
import { COUNT_FOR_MATCH, DIAGONAL_DIRECTION, EMPTY_CELL, HORIZONTAL_DIRECTION, VERTICAL_DIRECTION } from "./constants";
import { getMatrixValueByPoint, isRisedBall } from "./logicFunctions";

export function findMatches(matrix: number[][]): Array<Array<Point>> {
    const matches: Array<Array<Point>> = [];

    matrix.forEach((row: number[], y: number) => {
        row.forEach((cell: number, x: number) => {
            const point: Point = { x, y };
            if(!isRisedBall(cell))return;
            const pointMatches: Array<Point> = findMatchesForPoint(matrix, point);
            if(pointMatches.length > 0)matches.push(pointMatches);
        });
    });

    return joinArraysWithSamePoint(matches);
};

function findMatchesForPoint(matrix: number[][], point: Point): Array<Point> {
    if(getMatrixValueByPoint(matrix, point) <= EMPTY_CELL)return [];

    return [HORIZONTAL_DIRECTION, DIAGONAL_DIRECTION, VERTICAL_DIRECTION, multiplePoints(DIAGONAL_DIRECTION, {x: -1, y: 1})]
        .map((direction: Point) => {
            const linePoints: Array<Point> = matchLineWithSameValue(matrix, point, direction);
            if(linePoints.length < COUNT_FOR_MATCH)return [];
            return linePoints;
        }).flat().reduce((arr: Point[], point: Point) => {
            if(!isPointInArray(arr, point))arr.push(point);
            return arr;
        }, []);
};

function matchLineWithSameValue(matrix: number[][], startPoint: Point, direction: Point): Array<Point> {
    let currentPoint: Point = cloneObject(startPoint);
    const startValue: number = getMatrixValueByPoint(matrix, startPoint),
        line: Array<Point> = [];

    do {
        line.push(currentPoint);
        currentPoint = addPoints(currentPoint, direction);
    } while(getMatrixValueByPoint(matrix, currentPoint) === startValue);

    return line;
};

function isPointInArray(points: Array<Point>, point: Point): boolean {
    return points.some((p: Point) => equalsPoints(p, point));
};

function isArraysHaveSamePoint(a: Array<Point>, b: Array<Point>): boolean {
    return a.some((p: Point) => b.some((p2: Point) => equalsPoints(p, p2)));
};

function joinArraysWithSamePoint(origin: Point[][]): Point[][] {
    let rest: Point[][] = cloneObject(origin),
        result: Point[][] = [];

    while(rest.length > 0) {
        const current: Point[] = rest.shift() || [];

        rest = rest.filter((other: Point[]) => {
            if(!isArraysHaveSamePoint(current, other))return true;
            other.forEach((p: Point) => {
                if(!isPointInArray(current, p))current.push(p);
            });
            return false;
        });

        result.push(current);
    }

    return result;
};