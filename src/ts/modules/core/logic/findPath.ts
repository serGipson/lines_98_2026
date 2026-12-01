import { addPoints, equalsPoints, multiplePoints } from "../../../pureFunctions";
import { Point } from "../../../interfaces";
import { HORIZONTAL_DIRECTION, VERTICAL_DIRECTION } from "./constants";
import { doesPointExistInMatrix, equalsMatrix, getMatrixValueByPoint, isRisedBall } from "./logicFunctions";

const ANTI_VECTOR: Point = { x: -1, y: -1 };

const DIRECTIONS: Point[] = [
    HORIZONTAL_DIRECTION,
    VERTICAL_DIRECTION,
    multiplePoints(HORIZONTAL_DIRECTION, ANTI_VECTOR),
    multiplePoints(VERTICAL_DIRECTION, ANTI_VECTOR),
];

export interface PathCache {
    matrix: number[][],
    from: Point,
    to: Point,
    path: Array<Point>
};

const pathCache: PathCache[] = [];

export function cleanPathCache(): void {
    pathCache.length = 0;
};

export function getFromPathCache(matrix: number[][], from: Point, to: Point): Array<Point> | null {
    return pathCache.find((path: PathCache) => equalsPoints(path.from, from) && equalsPoints(path.to, to) && equalsMatrix(path.matrix, matrix))?.path || null;
};

export function findPath(matrix: number[][], from: Point, to: Point): Array<Point> {
    const cached: Array<Point> | null = getFromPathCache(matrix, from, to);
    if(cached)return cached;

    let pool: Point[][] = [ [ from ] ];

    while(pool.length > 0) {
        const nextPool: Point[][] = [];

        const result: Point[] | undefined = pool.find((path: Point[]) => {
            const lastPoint: Point = path[path.length - 1];
            if(equalsPoints(lastPoint, to))return path;

            DIRECTIONS.forEach((direction: Point) => {
                const nextPoint: Point = addPoints(lastPoint, direction);

                if(!canStepOnCell(matrix, nextPoint))return;

                const cache: Point[] = [...pool, ...nextPool].flat();
                if(cache.some((p: Point) => equalsPoints(p, nextPoint)))return;

                nextPool.push([...path, nextPoint]);
            });
        });

        if(result)return result;

        pool = nextPool;
    }

    return [];
};

function canStepOnCell(matrix: number[][], point: Point): boolean {
    return doesPointExistInMatrix(matrix, point) && !isRisedBall(getMatrixValueByPoint(matrix, point));
};