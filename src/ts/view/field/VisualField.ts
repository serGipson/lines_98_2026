import { Container } from "pixi.js";
import { Point } from "../../interfaces";
import { Tile } from "./Tile";
import { Ball, ballPool } from "./Ball";
import { fieldSounds } from "./fieldSounds";
import { FIELD_SIZE } from "../../logic/field/constants";
import { TILE_SIZE } from "./constants";
import { CellBall, Changes, FieldCells, ItemInfo } from "../../logic/field/interfaces";
import { AnimCollectData } from "./interfaces";
import { animMoveItemByTilesPoints, sideByPoints, tilePointToPosition } from "./visualFunctions";
import { matchDistance } from "../../pureFunctions";
import { easeOutQuad, tween } from "../../ui/tween";
import { SECOND } from "../../constants";
import type { FieldView } from "../../input/field/FieldController";
import type { GridSize } from "../../input/field/FieldInput";

/**
 * The grid of tiles and the balls on it, scaled to fit the box it is given (resizeTo).
 * It only draws what FieldController tells it to (FieldView).
 */
export class VisualField extends Container implements FieldView {
    private tiles: Tile[][] = [];

    private wrap: Container = new Container();
    private tilesContainer: Container = new Container();
    private ballsContainer: Container = new Container();

    /** The tile of the selected ball. */
    private highlightedTile: Tile | null = null;
    /** Balls taken off their tiles by a collected line, until their animation ends. */
    private collectingBalls: Set<Ball> = new Set();
    /** Grows with every redraw: the animations of a move drawn before it stop. */
    private boardNumber: number = 0;

    constructor() {
        super();
        this.wrap.addChild(this.tilesContainer, this.ballsContainer);
        this.addChild(this.wrap);
        this.generTiles();
    }

    /** Size of the grid in cells, in the coordinates of getGridContainer(). */
    public getGridSize(): GridSize {
        return {
            rows: this.tiles.length,
            cols: this.tiles[0].length,
            cellSize: TILE_SIZE,
        };
    }

    /**
     * Container the tiles are laid out in: local (0, 0) is the top-left corner of the grid,
     * a cell is TILE_SIZE wide. Used by the input layer to map pointer positions to cells.
     */
    public getGridContainer(): Container {
        return this.tilesContainer;
    }

    public redraw(cells: FieldCells): void {
        this.boardNumber++;
        this.removeAllBalls();
        this.tiles.flat().forEach((tile: Tile) => tile.stopFlash());
        this.forEachCell(cells, (cell: CellBall | null, point: Point) => {
            if(!cell)return;
            const ball: Ball = this.createBall(point, cell.type);
            if(cell.risen)ball.rise();
        });
    }

    public async change(changes: Changes, cells: FieldCells): Promise<void> {
        const boardNumber: number = this.boardNumber,
            isCurrent = (): boolean => boardNumber === this.boardNumber;

        const { movedBall, pushedBall } = this.moveBall(changes.move, changes.pushed),
            bornBalls: Ball[] = this.bornBalls(changes.born),
            risenBalls: Ball[] = this.riseBalls(changes.rise),
            collectedLines: AnimCollectData[][] = this.collectLines(changes.collect);

        this.addMissingBalls(cells);

        if(movedBall)await this.animMoveBall(movedBall, changes.move);
        // A step back or a new game drew another board meanwhile: these balls may be on it now.
        if(!isCurrent())return;
        await Promise.all([
            pushedBall ? this.animPushBall(pushedBall, changes.pushed) : null,
            this.animBornBalls(bornBalls),
            this.animRiseBalls(risenBalls)
        ]);
        if(!isCurrent())return;
        await this.animCollectLines(collectedLines);
    }

    /**
     * Balls the move gave no animation, e.g. the small ball pushed aside and put back
     * when the moved ball was collected at once: they appear where the logic has them.
     */
    private addMissingBalls(cells: FieldCells): void {
        this.forEachCell(cells, (cell: CellBall | null, point: Point) => {
            const tile: Tile | null = this.getTileByPoint(point);
            if(!cell || !tile || tile.getBall())return;
            const ball: Ball = this.createBall(point, cell.type);
            if(cell.risen)ball.rise();
        });
    }

    /**
     * Puts the moved ball on its target tile, and the small ball it pushes aside on its new tile
     * (it may be the tile the moved ball left). Both stay drawn where they were until animated.
     */
    private moveBall(move: Array<Point>, pushed: Array<Point>): { movedBall: Ball | null, pushedBall: Ball | null } {
        const fromTile: Tile | null = this.getTileByPoint(move[0]),
            toTile: Tile | null = this.getTileByPoint(move[move.length - 1]),
            ball: Ball | null = fromTile?.getBall() ?? null;
        if(!fromTile || !toTile || !ball)return { movedBall: null, pushedBall: null };

        fromTile.removeBall();
        const pushedBall: Ball | null = this.pushBall(pushed);
        // A small ball still here was put back where it was: it is drawn anew (addMissingBalls).
        this.removeBallFromTile(toTile);
        toTile.setBall(ball);
        ball.change();
        return { movedBall: ball, pushedBall };
    }

    private pushBall(pushed: Array<Point>): Ball | null {
        if(pushed.length < 2)return null;
        const fromTile: Tile | null = this.getTileByPoint(pushed[0]),
            toTile: Tile | null = this.getTileByPoint(pushed[pushed.length - 1]),
            ball: Ball | null = fromTile?.getBall() ?? null;
        if(!fromTile || !toTile || !ball)return null;
        fromTile.removeBall();
        this.removeBallFromTile(toTile);
        toTile.setBall(ball);
        return ball;
    }

    /** The pushed ball slides to its new cell when the moved ball has arrived. */
    private animPushBall(ball: Ball, pushed: Array<Point>): Promise<boolean> {
        const target: Point = tilePointToPosition(pushed[pushed.length - 1]);
        return tween(ball.position, target, { duration: SECOND * .2, ease: easeOutQuad });
    }

    private animMoveBall(ball: Ball, move: Array<Point>): Promise<void> {
        fieldSounds.move();
        return animMoveItemByTilesPoints(ball, move);
    }

    private collectLines(collect: Array<Array<Point>>): AnimCollectData[][] {
        return collect.map((line: Array<Point>) => {
            return this.collectBalls(line);
        });
    }

    private collectBalls(line: Array<Point>): AnimCollectData[] {
        // The wave starts at the ball changed last (the moved one).
        const centerPoint: Point = [...line].sort((a: Point, b: Point) => {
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
            this.collectingBalls.add(ball);
            return {
                ball,
                wait,
                tile
            };
        }).filter((ball: AnimCollectData | null) => ball !== null);
    }

    private animCollectLines(lines: AnimCollectData[][]): Promise<any> {
        if(lines.length > 0)fieldSounds.line();
        return Promise.all(lines.map((line: AnimCollectData[]) => {
            return this.animCollectBalls(line);
        }));
    }

    private animCollectBalls(balls: AnimCollectData[]): Promise<any> {
        return Promise.all(balls.map(({ ball, wait, tile }: AnimCollectData) => {
            tile.animFlash(wait * .5);
            return ball.animCollect(wait)
                .then(() => {
                    // A redraw may have put the ball back already (and given it out again).
                    if(this.collectingBalls.delete(ball))this.putBallInStorage(ball);
                });
        }));
    }

    private riseBalls(rise: Array<ItemInfo>): Ball[] {
        return rise.map((item: ItemInfo) => {
            const tile: Tile | null = this.getTileByPoint(item.point);
            if(!tile)return null;
            const ball: Ball = tile.getBall() || this.createBall(item.point, item.type);
            ball.rise(false);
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
            return this.createBall(item.point, item.type);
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
    }

    private createTile(): Tile {
        const tile: Tile = new Tile();
        this.tilesContainer.addChild(tile);
        return tile;
    }

    public clearHighlight(): void {
        this.highlightedTile?.setHighlighted(false);
        this.highlightedTile = null;
    }

    public highlight(point: Point): void {
        this.clearHighlight();
        this.highlightedTile = this.getTileByPoint(point);
        this.highlightedTile?.setHighlighted(true);
    }

    public animSelect(point: Point): void {
        fieldSounds.select();
        this.getTileByPoint(point)?.getBall()?.animSqueeze();
    }

    public animWrongMove(from: Point, to: Point): void {
        fieldSounds.wrong();
        this.getTileByPoint(from)?.getBall()?.animWrong(sideByPoints(from, to));
    }

    private getTileByPoint(point: Point): Tile | null {
        return this.tiles[point.y]?.[point.x] ?? null;
    }

    private forEachCell(cells: FieldCells, callback: (cell: CellBall | null, point: Point) => void): void {
        cells.forEach((row: Array<CellBall | null>, y: number) => {
            row.forEach((cell: CellBall | null, x: number) => callback(cell, { x, y }));
        });
    }

    /** A small ball of this type on the tile of the point. */
    private createBall(point: Point, type: number): Ball {
        const ball: Ball = ballPool.get(),
            position: Point = tilePointToPosition(point);
        this.getTileByPoint(point)?.setBall(ball);
        ball.position.set(position.x, position.y);
        ball.setType(type);
        this.ballsContainer.addChild(ball);
        return ball;
    }

    /** Puts every ball back in the pool, those still being collected included. */
    private removeAllBalls(): void {
        this.tiles.flat().forEach((tile: Tile) => {
            this.removeBallFromTile(tile);
        });
        this.collectingBalls.forEach((ball: Ball) => this.putBallInStorage(ball));
        this.collectingBalls.clear();
    }

    private removeBallFromTile(tile: Tile): void {
        const ball: Ball | null = tile.getBall();
        if(!ball)return;
        tile.removeBall();
        this.putBallInStorage(ball);
    }

    private putBallInStorage(ball: Ball): void {
        ballPool.put(ball);
    }

    /** Scales the grid to fit the box and centers it there. */
    public resizeTo(boxWidth: number, boxHeight: number): void {
        const { rows, cols, cellSize }: GridSize = this.getGridSize(),
            gridWidth: number = cols * cellSize,
            gridHeight: number = rows * cellSize,
            scale: number = Math.min(boxWidth / gridWidth, boxHeight / gridHeight);

        this.wrap.scale.set(scale);
        this.wrap.position.set((boxWidth - gridWidth * scale) * .5, (boxHeight - gridHeight * scale) * .5);
    }
};
