import { Point } from "../../interfaces";

export const FIELD_SIZE: number = 9;

export const EMPTY_CELL: number = 0;

export const RED_ITEM: number = 1;
export const BLUE_ITEM: number = 2;
export const GREEN_ITEM: number = 3;
export const YELLOW_ITEM: number = 4;
export const PURPLE_ITEM: number = 5;
export const ORANGE_ITEM: number = 6;
export const PINK_ITEM: number = 7;
export const BROWN_ITEM: number = 8;
export const GRAY_ITEM: number = 9;

export const BALL_TYPES: number[] = [
    RED_ITEM,
    BLUE_ITEM,
    GREEN_ITEM,
    YELLOW_ITEM,
    PURPLE_ITEM,
    ORANGE_ITEM,
    PINK_ITEM,
    BROWN_ITEM,
    GRAY_ITEM
];

export const NEW_BALLS_COUNT: number = 3;

export const COUNT_FOR_MATCH: number = 5;

export const TILE_SIZE: number = 100;
export const BALL_SIZE: number = TILE_SIZE * .7;

export const HORIZONTAL_DIRECTION: Point = { x: 1, y: 0 };
export const VERTICAL_DIRECTION: Point = { x: 0, y: 1 };
export const DIAGONAL_DIRECTION: Point = { x: 1, y: 1 };

export const BALL_RISED_SCALE: number = 1;
export const BALL_UNRISED_SCALE: number = .35;

export const HISTORY_MAX_LENGTH: number = 100;