import { Container, Text } from "pixi.js";
import adapter from "../../../adapter";
import { buildUi, UiTree } from "../../ui/buildUi";
import { screens } from "../../ui/screens";
import { sizeFromLayout } from "../../ui/uiComponents";
import type { UiNodeData } from "../../ui/uiData";
import { UiButton } from "../../ui/widgets/UiButton";
import { wait } from "../../ui/tween";
import { FieldController, GameEnd } from "../../input/field/FieldController";
import { FieldInput } from "../../input/field/FieldInput";
import { loadSavedGame, saveGame } from "../../logic/field/savedGame";
import { getBestScore, ScoreResult, submitBallsPerMove, submitScore } from "../../logic/score";
import { achives } from "../../logic/achives";
import { STRATEGIST_ACHIVE } from "../../logic/achivesList";
import { flags } from "../../logic/flags";
import { ads } from "../../logic/ads";
import { VisualField } from "../field/VisualField";
import { NextBalls } from "../field/NextBalls";
import { ScoreDisplay } from "../field/ScoreDisplay";
import { ConfirmScreen } from "./ConfirmScreen";
import { GameOverScreen } from "./GameOverScreen";
import gameplayScreenUi from "../layouts/gameplayScreen.json";

/**
 * The game itself (see layouts/gameplayScreen.json): the info panel (score and best score, next balls),
 * the field and the actions panel (new game, step back). A part of MainScreen, which places it
 * in its free area; it isn't opened by the screen manager.
 * Plays games one after another: a game, its game over screen, the next game.
 */
export class GameplayScreen {
    private tree: UiTree | null = null;
    private readonly visualField: VisualField = new VisualField();
    private readonly nextBalls: NextBalls = new NextBalls();
    private readonly controller: FieldController = new FieldController({
        view: this.visualField,
        showNextBalls: (types: Array<number>) => this.nextBalls.show(types),
        showScore: (score: number) => this.showScore(score),
        // Achievements of a move are reached at once, not at the end of the game.
        collected: (count: number, afterGrowth: boolean) => {
            if(afterGrowth)achives.reach(STRATEGIST_ACHIVE);
            if(submitBallsPerMove(count))achives.refresh();
        },
        save: saveGame,
        wait
    });
    private scoreDisplay: ScoreDisplay | null = null;
    private running: boolean = false;
    /** What the platform was told last (adapter.gameplayStart / gameplayStop). */
    private gameplay: boolean = false;

    public get ui(): UiTree {
        if(!this.tree)throw new Error("GameplayScreen is used before it was built");
        return this.tree;
    }

    /** Builds the tree once (the renderer must be ready) and returns its root. */
    public build(): Container {
        if(!this.tree) {
            this.tree = buildUi(gameplayScreenUi as UiNodeData, {
                name: "gameplayScreen",
                components: {
                    field: () => sizeFromLayout(this.visualField),
                    nextBalls: () => sizeFromLayout(this.nextBalls)
                }
            });
            this.onCreate();
        }
        return this.tree.root;
    }

    /** Starts playing; the games never end, so nothing waits for it. */
    public start(): void {
        this.playGames();
    }

    /** The screen is gone: the platform is told the player isn't playing. */
    public stop(): void {
        this.setGameplay(false);
    }

    /** Opens a screen over the game; gameplay stops while it is open. */
    public async pauseWhile<Result>(open: () => Promise<Result>): Promise<Result> {
        const wasPlaying: boolean = this.gameplay;
        this.setGameplay(false);
        try {
            return await open();
        } finally {
            // Not when the game ended meanwhile: playGames() starts gameplay with the next game.
            if(wasPlaying && this.controller.isPlaying())this.setGameplay(true);
        }
    }

    /** Drops the game and its save; playGames() starts a new one without the game over screen. */
    public restart(): void {
        this.controller.restart();
    }

    private onCreate(): void {
        const input: FieldInput = new FieldInput(this.visualField.getGridContainer(), this.visualField.getGridSize());
        input.setTapCallback((point) => this.controller.tap(point));
        this.scoreDisplay = new ScoreDisplay(
            this.ui.get<Text>("score"),
            this.ui.get<Text>("bestScore"),
            this.ui.get<Container>("scoreBox")
        );

        this.ui.get<UiButton>("newGameButton").setCallback(() => this.confirmNewGame());
        this.ui.get<UiButton>("backStepButton").setCallback(() => this.controller.backStep());
    }

    private showScore(score: number): void {
        this.scoreDisplay?.show(score);
    }

    private async playGames(): Promise<void> {
        if(this.running)return;
        this.running = true;
        for(;;) {
            this.setGameplay(true);
            // The best of the games before this one: it is saved only when a game ends.
            this.scoreDisplay?.startGame(getBestScore());
            const end: GameEnd = await this.controller.play(loadSavedGame() ?? undefined);
            if(end === "finished") {
                this.setGameplay(false);
                await this.showGameOver(this.controller.getScore());
            }
        }
    }

    /**
     * Tells the platform whether the player is playing; menus, the game over screen
     * and ads are not gameplay. Repeated calls with the same value are ignored.
     */
    private setGameplay(playing: boolean): void {
        if(playing === this.gameplay)return;
        this.gameplay = playing;
        if(playing) {
            adapter.gameplayStart();
        } else {
            adapter.gameplayStop();
        }
    }

    /**
     * The new game button: the game being played ends and counts (game over screen, then
     * the next game), so the player is asked first.
     */
    private async confirmNewGame(): Promise<void> {
        if(!this.controller.isPlaying())return;
        const confirmed: boolean = await this.pauseWhile(() => screens.open(ConfirmScreen, {
            messageKey: "restart_confirm_message",
            confirmKey: "give_up",
            confirmIcon: "ui/close"
        }));
        if(confirmed)this.controller.giveUp();
    }

    private async showGameOver(score: number): Promise<void> {
        const result: ScoreResult = submitScore(score);
        // A new best score may complete achievements: they are announced over the game over screen.
        achives.refresh();
        await screens.open(GameOverScreen, { score, ...result });
        if(flags.getBoolean("ads_after_level"))await ads.showFullscreen().catch(() => {});
    }
}
