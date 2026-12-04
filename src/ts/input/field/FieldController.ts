/**
 * One game on the field (interaction layer): connects the rules (LogicalField),
 * the selection rules (FieldSelection) and the view, which it only knows through FieldView.
 * Has no PixiJS or DOM dependencies, so it can be unit-tested in plain Node.
 *
 *     const controller = new FieldController({ view, showNextBalls, showScore, collected, save, wait });
 *     input.setTapCallback((point) => controller.tap(point));
 *     const end = await controller.play(savedGame);
 */

import { SECOND } from "../../constants";
import { Point } from "../../interfaces";
import { LogicalField } from "../../logic/field/LogicField";
import { Changes, FieldCells, FieldData } from "../../logic/field/interfaces";
import { FieldSelection } from "./FieldSelection";

/**
 * How a game ended: "finished" (the board is full, or the player gave up),
 * "dropped" (restarted: it doesn't count, no game over screen).
 */
export type GameEnd = "finished" | "dropped";

/** Pause between the move that fills the board and the end of the game, so the player sees it. */
export const GAME_OVER_DELAY: number = SECOND;

/** What the controller needs from the picture of the field. */
export interface FieldView {
    /** Shows the board as it is, without animation. */
    redraw(cells: FieldCells): void;
    /** Plays a move; when it is over the view shows `cells`. */
    change(changes: Changes, cells: FieldCells): void;
    /** Removes the selection highlight from every cell. */
    clearHighlight(): void;
    /** Highlights the cell of the selected ball. */
    highlight(point: Point): void;
    /** Feedback that the ball in this cell was picked. */
    animSelect(point: Point): void;
    /** Feedback that the ball at `from` cannot be moved to `to`. */
    animWrongMove(from: Point, to: Point): void;
}

export interface FieldControllerHandlers {
    view: FieldView;
    /** Shows the balls that grow on the next move. */
    showNextBalls(types: Array<number>): void;
    /** Shows the score of the game being played. */
    showScore(score: number): void;
    /**
     * A move collected this many balls (only moves that collected some).
     * `afterGrowth`: the line was made by the balls that grew after the move, not by the moved ball.
     */
    collected(count: number, afterGrowth: boolean): void;
    /** Keeps the game after every change; null when it ended and there is nothing to continue. */
    save(data: FieldData | null): void;
    /** Resolves after this many milliseconds of game time (it stops while the game is paused). */
    wait(milliseconds: number): Promise<void>;
}

export class FieldController {
    private readonly logic: LogicalField = new LogicalField();
    private readonly selection: FieldSelection;
    /** Ends the game being played; null when there is none. */
    private endGame: ((end: GameEnd) => void) | null = null;
    /** The board is full: the game ends after GAME_OVER_DELAY and takes no moves meanwhile. */
    private ending: boolean = false;
    /** Counts the games, so the delayed end of a game never ends the next one. */
    private gameNumber: number = 0;

    constructor(private readonly handlers: FieldControllerHandlers) {
        const view: FieldView = handlers.view;
        this.selection = new FieldSelection({
            hasRisenBall: (point: Point) => this.logic.isThereRisenBall(point),
            tryMove: (from: Point, to: Point) => this.move(from, to),
            clearHighlight: () => view.clearHighlight(),
            highlight: (point: Point) => view.highlight(point),
            animSelect: (point: Point) => view.animSelect(point),
            animWrongMove: (from: Point, to: Point) => view.animWrongMove(from, to),
        });
    }

    /**
     * Plays a game: the saved one, or a new one without it. Resolves when the game ends.
     * A game that is still being played is dropped.
     */
    public play(saveData?: FieldData): Promise<GameEnd> {
        this.finish("dropped");
        this.gameNumber++;

        if(saveData) {
            this.logic.load(saveData);
        } else {
            this.logic.gener();
        }

        const ended: Promise<GameEnd> = new Promise((resolve) => this.endGame = resolve);
        this.showBoard();
        this.checkGameOver();
        return ended;
    }

    /** A game is being played and takes moves. */
    public isPlaying(): boolean {
        return !!this.endGame && !this.ending;
    }

    /** The player tapped a cell. */
    public tap(point: Point): void {
        if(!this.isPlaying())return;
        this.selection.tap(point);
    }

    /** Takes the last move back. */
    public backStep(): void {
        if(!this.isPlaying() || !this.logic.backStep())return;
        this.save();
        this.showBoard();
        this.checkGameOver();
    }

    /** Ends the game now; it counts as finished. */
    public giveUp(): void {
        this.finish("finished");
    }

    /** Drops the game and its save; play() resolves with "dropped". */
    public restart(): void {
        this.finish("dropped");
    }

    /** Score of the game being played, or of the one that just ended. */
    public getScore(): number {
        return this.logic.getScore();
    }

    /** Applies a move to the logic and plays it on the view; false if the move is impossible. */
    private move(from: Point, to: Point): boolean {
        const changes: Changes | null = this.logic.move(from, to);
        if(!changes)return false;
        this.save();
        this.handlers.showNextBalls(this.logic.getNextBallsTypes());
        this.handlers.showScore(this.logic.getScore());
        this.handlers.view.change(changes, this.logic.getCells());
        // The collected lines share no balls (findMatches joins crossing ones).
        const collected: number = changes.collect.flat().length;
        // Balls grow only when the moved ball made no line, so a line collected then was made by them.
        if(collected > 0)this.handlers.collected(collected, changes.rise.length > 0);
        this.checkGameOver();
        return true;
    }

    /** A new board (new game, step back): no selection, everything drawn as it is. */
    private showBoard(): void {
        this.selection.reset();
        this.handlers.view.redraw(this.logic.getCells());
        this.handlers.showNextBalls(this.logic.getNextBallsTypes());
        this.handlers.showScore(this.logic.getScore());
    }

    private save(): void {
        this.handlers.save(this.logic.getData());
    }

    private async checkGameOver(): Promise<void> {
        if(!this.logic.isGameOver())return;
        this.ending = true;
        this.selection.reset();
        const gameNumber: number = this.gameNumber;
        await this.handlers.wait(GAME_OVER_DELAY);
        if(gameNumber !== this.gameNumber)return;
        this.finish("finished");
    }

    private finish(end: GameEnd): void {
        const endGame: ((end: GameEnd) => void) | null = this.endGame;
        if(!endGame)return;
        this.endGame = null;
        this.ending = false;
        this.selection.reset();
        this.handlers.save(null);
        endGame(end);
    }
}
