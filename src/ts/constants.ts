// Made at build time from package.json "name" and the platform (see createGameCode in vite.config.ts).
export const GAME_CODE: string = process.env.GAME_CODE;

export const MIN_FPS: number = 30;
export const MAX_FPS: number = 60;

export const SECOND: number = 1000;
export const MINUTE: number = SECOND * 60;
export const HOUR: number = MINUTE * 60;
export const DAY: number = HOUR * 24;

export const PI: number = Math.PI;

export const LEFT: string = "left";
export const RIGHT: string = "right";
export const TOP: string = "top";
export const BOTTOM: string = "bottom";

export const BEST_SCORE_LEADERBOARD_ID: string = "main";