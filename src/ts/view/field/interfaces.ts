import { Ball } from "./Ball";
import { Tile } from "./Tile";

export interface AnimCollectData {
    ball: Ball;
    wait: number;
    tile: Tile;
};
