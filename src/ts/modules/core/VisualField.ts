import { Container } from "pixi.js-legacy";
import { Point } from "../../interfaces";
import UiContainer from "../../ui/adaptive/UiContainer";
import { Tile } from "./Tile";
import { Ball } from "./Ball";
import { pixiBuilder } from "../../modules/pixiBuilder";
import { EMPTY_CELL, FIELD_SIZE, TILE_SIZE } from "./constants";
import { findPointsByCondition } from "./logicFunctions";
import { AnimCollectData, Changes, ItemInfo } from "./interfaces";
import { animMoveItemByTilesPoints, sideByPoints, tilePointToPosition } from "./visualFunctions";
import { matchDistance } from "../../helpingFunctiouns";

export const TILE_BUILDER_KEY = "tile";
export const BALL_BUILDER_KEY = "ball";

pixiBuilder.initClass(TILE_BUILDER_KEY, {
    cl: Tile,
    generator: () => {
        return new Tile();
    }
});

pixiBuilder.initClass(BALL_BUILDER_KEY, {
    cl: Ball,
    generator: () => {
        return new Ball();
    }
});

export class VisualField extends UiContainer {
    private tiles: Tile[][] = [];

    private wrap: Container = new Container();
    private tilesContainer: Container = new Container();
    private ballsContainer: Container = new Container();

    private moveCallback: ((from: Point, to: Point) => void) | null = null;
    private haveRaisedBallCallback: ((point: Point) => boolean) | null = null;

    constructor() {
        super();
        this.wrap.addChild(this.tilesContainer, this.ballsContainer);
        this.addChild(this.wrap);
        this.generTiles();
    }

    public getRowCount(): number {
        return this.tiles.length;
    }

    public getColumnCount(): number {
        return this.tiles[0].length;
    }

    public setMoveCallback(callback: (from: Point, to: Point) => void): void {
        this.moveCallback = callback;
    }

    public setHaveRaisedBallCallback(callback: (point: Point) => boolean): void {
        this.haveRaisedBallCallback = callback;
    }

    public redraw(matrix: number[][]): void {
        this.generBalls(matrix);
    }

    public async change(changes: Changes, matrix: number[][]): Promise<void> {
        console.log("change", changes);

        const movedBall: Ball | null = this.moveBall(changes.move),
            bornedBalls: Ball[] = this.bornBalls(changes.born),
            risenBalls: Ball[] = this.riseBalls(changes.rise),
            collectedLines: AnimCollectData[][] = this.collectLines(changes.collect);

        this.checkUnrisedBalls(matrix);

        if(movedBall) await this.animMoveBall(movedBall, changes.move);
        await Promise.all([
            this.animBornBalls(bornedBalls),
            this.animRiseBalls(risenBalls)
        ]);
        await this.animCollectLines(collectedLines);
    }

    private checkUnrisedBalls(matrix: number[][]): void {
        matrix.forEach((row: number[], i: number) => {
            row.forEach((value: number, j: number) => {
                if(value >= EMPTY_CELL)return;
                const type: number = Math.abs(value),
                    tile: Tile | null = this.getTileByPoint({ x: j, y: i });
                if(!tile)return;
                const ball: Ball | null = tile.getBall();
                if(ball)return;
                this.createBall(tile, type);
            });
        });
    }

    private moveBall(move: Array<Point>): Ball | null {
        const fromTile: Tile | null = this.getTileByPoint(move[0]),
            toTile: Tile | null = this.getTileByPoint(move[move.length - 1]);
        if(!fromTile || !toTile)return null;
        const ball: Ball | null = fromTile.getBall();
        if(!ball)return null;
        this.removeBallFromTile(toTile);
        fromTile.removeBall();
        toTile.setBall(ball);
        ball.change();
        return ball;
    }

    private animMoveBall(ball: Ball, move: Array<Point>): Promise<void> {
        return animMoveItemByTilesPoints(ball, move);
    }

    private collectLines(collect: Array<Array<Point>>): AnimCollectData[][] {
        return collect.map((line: Array<Point>) => {
            return this.collectBalls(line);
        });
    }

    private collectBalls(line: Array<Point>): AnimCollectData[] {
        const centerPoint: Point = line.sort((a: Point, b: Point) => {
            const ballA: Ball | null = this.getTileByPoint(a)?.getBall() || null;
            const ballB: Ball | null = this.getTileByPoint(b)?.getBall() || null;
            if(!ballA || !ballB)return 0;
            return ballB.getChangeId() - ballA.getChangeId();
        })[0];

        return line.map((point: Point) => {
            const tile: Tile | null = this.getTileByPoint(point);
            if(!tile)return null;
            const ball: Ball | null = tile.getBall();
            if(!ball)return null;
            const wait: number = Math.pow(matchDistance(centerPoint, point), .75) * 120;
            tile.removeBall();
            return {
                ball,
                wait,
                tile
            };
        }).filter((ball: AnimCollectData | null) => ball !== null);
    }

    private animCollectLines(lines: AnimCollectData[][]): Promise<any> {
        return Promise.all(lines.map((line: AnimCollectData[]) => {
            return this.animCollectBalls(line);
        }));
    }

    private animCollectBalls(balls: AnimCollectData[]): Promise<any> {
        return Promise.all(balls.map(({ ball, wait, tile }: AnimCollectData) => {
            tile.animFlash(wait * .5);
            return ball.animCollect(wait)
                .then(() => {
                    this.putBallInStorage(ball);
                });
        }));
    }

    private riseBalls(rise: Array<ItemInfo>): Ball[] {
        return rise.map((item: ItemInfo) => {
            const tile: Tile | null = this.getTileByPoint(item.point);
            if(!tile)return null;
            const ball: Ball | null = tile.getBall() || this.createBall(tile, item.type);
            ball?.rise(false);
            return ball;
        }).filter((ball: Ball | null) => ball !== null);
    }

    private animRiseBalls(balls: Ball[]): Promise<any> {
        return Promise.all(balls.map((ball: Ball) => {
            return ball.animRise();
        }));
    }

    private bornBalls(born: Array<ItemInfo>): Ball[] {
        return born.map((item: ItemInfo) => {
            const tile: Tile | null = this.getTileByPoint(item.point);
            if(!tile)return null;
            this.removeBallFromTile(tile);
            const ball: Ball = this.createBall(tile, item.type);
            return ball;
        }).filter((ball: Ball | null) => ball !== null);
    }

    private animBornBalls(balls: Ball[]): Promise<any> {
        return Promise.all(balls.map((ball: Ball) => {
            return ball.animBorn();
        }));
    }

    private generTiles(): void {
        for(let i = 0; i < FIELD_SIZE; i++) {
            const row: Tile[] = [];
            for(let j = 0; j < FIELD_SIZE; j++) {
                const tile: Tile = this.createTile();
                tile.position.set(j * TILE_SIZE, i * TILE_SIZE);
                row.push(tile);
            }
            this.tiles.push(row);
        }
        this.resize();
    }

    private createTile(): Tile {
        const tile: Tile = pixiBuilder.get(TILE_BUILDER_KEY);
        tile.setCallback(this.selectTile.bind(this));
        tile.setInteractive(true);
        this.tilesContainer.addChild(tile);
        return tile;
    }

    public select(point: Point): void {
        const tile: Tile | null = this.getTileByPoint(point);
        if(!tile)return;
        this.selectTile(tile);
    }

    private selectTile(tile: Tile): void {
        if(!tile)return;

        const haveRaisedBall: boolean = this.haveRaisedBall(tile),
            selectedTile: Tile | null = this.findSelectedTile();

        this.unselectAllTiles();

        if(haveRaisedBall) {
            tile.getBall()?.animSqueeze();
            tile.select();
        } else if(selectedTile) {
            if(!this.tryMove(selectedTile, tile)) {
                selectedTile.getBall()?.animWrong(sideByPoints(this.getPointByTile(selectedTile), this.getPointByTile(tile)));
                selectedTile.select();
            }
        }
    }

    private haveRaisedBall(tile: Tile): boolean {
        return this.haveRaisedBallCallback?.(this.getPointByTile(tile)) || false;
    }

    private tryMove(from: Tile, to: Tile): boolean {
        return this.moveCallback?.(this.getPointByTile(from), this.getPointByTile(to)) || false;
    }

    private findSelectedTile(): Tile | null {
        return this.tiles.flat().find((tile: Tile) => tile.isSelected() && tile.getBall()?.isRised()) || null;
    }

    private unselectAllTiles(): void {
        this.tiles.forEach((row: Tile[]) => {
            row.forEach((tile: Tile) => {
                tile.unselect();
            });
        });
    }

    private getPointByTile(tile: Tile): Point {
        return findPointsByCondition(this.tiles, (t: Tile) => t === tile)[0];
    }

    private getTileByPoint(point: Point): Tile | null {
        return this.tiles[point.y][point.x] || null;
    }

    private generBalls(matrix: number[][]): void {
        this.removeAllBalls();

        matrix.forEach((row: number[], i: number) => {
            row.forEach((value: number, j: number) => {
                if(value === EMPTY_CELL)return;
                const type: number = Math.abs(value);
                const tile: Tile | null = this.getTileByPoint({ x: j, y: i });
                if(!tile)return;
                const ball: Ball = this.createBall(tile, type);
                if(value > EMPTY_CELL)ball.rise();
            });
        });
    }

    private createBall(tile: Tile, type: number): Ball {
        const ball: Ball = pixiBuilder.get(BALL_BUILDER_KEY),
            position: Point = tilePointToPosition(this.getPointByTile(tile));
        tile.setBall(ball);
        ball.position.set(position.x, position.y);
        ball.setType(Math.abs(type));
        this.ballsContainer.addChild(ball);
        return ball;
    }

    private removeAllBalls(): void {
        this.tiles.flat().forEach((tile: Tile) => {
            this.removeBallFromTile(tile);
        });
    }

    private removeBallFromTile(tile: Tile): void {
        const ball: Ball | null = tile.getBall();
        if(!ball)return;
        tile.removeBall();
        this.putBallInStorage(ball);
    }

    private putBallInStorage(ball: Ball): void {
        ball.parent?.removeChild(ball);
        pixiBuilder.put(ball);
    }

    public resize(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            row: number = this.getRowCount(),
            col: number = this.getColumnCount(),
            width: number = row * TILE_SIZE,
            height: number = col * TILE_SIZE,
            scale: number = Math.min(fullWidth / width, fullHeight / height),
            x0: number = fullWidth * .5,
            y0: number = fullHeight * .5,
            dx: number = -(width * .5) * scale,
            dy: number = -(height * .5) * scale,
            x: number = x0 + dx,
            y: number = y0 + dy;

        this.wrap.scale.set(scale);
        this.wrap.position.set(x, y);
    }
};