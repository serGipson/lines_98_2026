import { addPoints, equalsPoints } from "../../pureFunctions";
import { Point } from "../../interfaces";
import { doesPointExistInMatrix, getMatrixValueByPoint, isRisedBall } from "./logicFunctions";

/** A ball moves one cell right, down, left or up at a time. */
const DIRECTIONS: Point[] = [
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 0, y: -1 },
];

/**
 * The shortest way from `from` to `to` over cells without grown balls (breadth-first search),
 * both ends included; [] when there is none.
 */
export function findPath(matrix: number[][], from: Point, to: Point): Array<Point> {
    // For every cell reached: the cell it was reached from (null for the start).
    const cameFrom: Map<string, Point | null> = new Map([[pointKey(from), null]]),
        queue: Array<Point> = [from];

    for(let index: number = 0; index < queue.length; index++) {
        const point: Point = queue[index];
        if(equalsPoints(point, to))return pathTo(point, cameFrom);

        DIRECTIONS.forEach((direction: Point) => {
            const next: Point = addPoints(point, direction);
            if(cameFrom.has(pointKey(next)) || !canStepOnCell(matrix, next))return;
            cameFrom.set(pointKey(next), point);
            queue.push(next);
        });
    }

    return [];
};

function pathTo(end: Point, cameFrom: Map<string, Point | null>): Array<Point> {
    const path: Array<Point> = [];
    for(let point: Point | null = end; point; point = cameFrom.get(pointKey(point)) ?? null) {
        path.unshift(point);
    }
    return path;
}

function pointKey(point: Point): string {
    return `${point.x},${point.y}`;
}

function canStepOnCell(matrix: number[][], point: Point): boolean {
    return doesPointExistInMatrix(matrix, point) && !isRisedBall(getMatrixValueByPoint(matrix, point));
};
