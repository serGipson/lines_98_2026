import { Ball } from "./Ball";
import { Tile } from "./Tile";

export interface AnimCollectData {
    ball: Ball;
    wait: number;
    tile: Tile;
};

export interface InfoPanelInitData {
    backStepCallback: () => void;
    cancelCallback: () => void;
    settingsCallback: () => void;
};
