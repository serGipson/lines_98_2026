import adapter from "../../../adapter";
import { GAME_LAYER, Screen, screens } from "../../ui/screens";
import { sizeFromLayout, UiComponent, UiComponentFactory } from "../../ui/uiComponents";
import type { UiNodeData } from "../../ui/uiData";
import { UiButton } from "../../ui/widgets/UiButton";
import { wait } from "../../ui/tween";
import { FieldController, GameEnd } from "../../input/field/FieldController";
import { FieldInput } from "../../input/field/FieldInput";
import { loadSavedGame, saveGame } from "../../logic/field/savedGame";
import { ScoreResult, submitScore } from "../../logic/score";
import { flags } from "../../logic/flags";
import { ads } from "../../logic/ads";
import { VisualField } from "../field/VisualField";
import { NextBalls } from "../field/NextBalls";
import { ConfirmScreen } from "./ConfirmScreen";
import { SettingsResult, SettingsScreen } from "./SettingsScreen";
import { GameOverScreen } from "./GameOverScreen";
import gameScreenUi from "../layouts/gameScreen.json";

/**
 * The playing field with the panel above it (see layouts/gameScreen.json). Never closes.
 * Plays games one after another: a game, its game over screen, the next game.
 */
export class GameScreen extends Screen {
    public static readonly layer: string = GAME_LAYER;
    protected readonly name: string = "gameScreen";
    protected readonly data: UiNodeData = gameScreenUi as UiNodeData;

    private readonly visualField: VisualField = new VisualField();
    private readonly nextBalls: NextBalls = new NextBalls();
    private readonly controller: FieldController = new FieldController({
        view: this.visualField,
        showNextBalls: (types: Array<number>) => this.nextBalls.show(types),
        save: saveGame,
        wait
    });
    private running: boolean = false;

    protected components(): Record<string, UiComponent | UiComponentFactory> {
        return {
            field: () => sizeFromLayout(this.visualField),
            nextBalls: () => sizeFromLayout(this.nextBalls)
        };
    }

    protected onCreate(): void {
        const input: FieldInput = new FieldInput(this.visualField.getGridContainer(), this.visualField.getGridSize());
        input.setTapCallback((point) => this.controller.tap(point));

        this.ui.get<UiButton>("backStepButton").setCallback(() => this.controller.backStep());
        this.ui.get<UiButton>("cancelButton").setCallback(() => this.controller.giveUp());
        this.ui.get<UiButton>("settingsButton").setCallback(() => this.openSettings());
    }

    protected onOpen(): void {
        adapter.gameplayStart();
        // playGames() never ends, so nothing waits for it.
        this.playGames();
    }

    protected onClosed(): void {
        adapter.gameplayStop();
    }

    /** The field is there at once, under the loading screen. */
    protected async animateIn(): Promise<void> {
    }

    private async playGames(): Promise<void> {
        if(this.running)return;
        this.running = true;
        for(;;) {
            const end: GameEnd = await this.controller.play(loadSavedGame() ?? undefined);
            if(end === "finished")await this.showGameOver(this.controller.getScore());
        }
    }

    private async showGameOver(score: number): Promise<void> {
        const result: ScoreResult = submitScore(score);
        await screens.open(GameOverScreen, { score, ...result });
        if(flags.getBoolean("ads_after_level"))await ads.showFullscreen().catch(() => {});
    }

    private async openSettings(): Promise<void> {
        const result: SettingsResult = await screens.open(SettingsScreen);
        if(result !== "restart")return;
        const confirmed: boolean = await screens.open(ConfirmScreen, {
            messageKey: "restart_confirm_message",
            confirmKey: "restart",
            confirmIcon: "ui/refresh"
        });
        // Drops the game and its save; playGames() starts a new one without the game over screen.
        if(confirmed)this.controller.restart();
    }
}
