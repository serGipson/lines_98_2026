import { Container, Sprite } from "pixi.js";
import adapter from "../../../adapter";
import { GAME_LAYER, Screen, screens } from "../../ui/screens";
import type { UiComponent, UiComponentFactory } from "../../ui/uiComponents";
import type { UiNodeData } from "../../ui/uiData";
import { UiButton } from "../../ui/widgets/UiButton";
import { loadAvatar } from "../avatar";
import { AchievementsScreen } from "./AchievementsScreen";
import { ConfirmScreen } from "./ConfirmScreen";
import { GameplayScreen } from "./GameplayScreen";
import { isLeaderboardButtonShown, openLeaderboard } from "./LeaderboardScreen";
import { SettingsResult, SettingsScreen } from "./SettingsScreen";
import mainScreenUi from "../layouts/mainScreen.json";

/**
 * The screen the game lives on (see layouts/mainScreen.json): the top bar (settings,
 * leaderboard, achievements, the player's avatar) and, in the space left under it, the game (GameplayScreen), kept in the middle.
 * Never closes.
 */
export class MainScreen extends Screen {
    public static readonly layer: string = GAME_LAYER;
    protected readonly name: string = "mainScreen";
    protected readonly data: UiNodeData = mainScreenUi as UiNodeData;

    private readonly gameplay: GameplayScreen = new GameplayScreen();

    protected components(): Record<string, UiComponent | UiComponentFactory> {
        return {
            gameplayScreen: (): Container => this.gameplay.build()
        };
    }

    protected onCreate(): void {
        this.ui.get<UiButton>("settingsButton").setCallback(() => this.openSettings());
        this.ui.get<UiButton>("leaderboardButton").setCallback(() => this.gameplay.pauseWhile(() => openLeaderboard()));
        this.ui.get<UiButton>("achievementsButton").setCallback(() => this.gameplay.pauseWhile(() => screens.open(AchievementsScreen)));
        loadAvatar(this.ui.get<Sprite>("avatar"), adapter.player.getAvatar());
    }

    protected onOpen(): void {
        const leaderboardButton: UiButton = this.ui.get<UiButton>("leaderboardButton"),
            hasLeaderboard: boolean = isLeaderboardButtonShown();
        leaderboardButton.visible = hasLeaderboard;
        leaderboardButton.layout = { display: hasLeaderboard ? "flex" : "none" };
        this.gameplay.start();
    }

    protected onClosed(): void {
        this.gameplay.stop();
    }

    /** Everything is there at once, under the loading screen. */
    protected async animateIn(): Promise<void> {
    }

    private async openSettings(): Promise<void> {
        const confirmed: boolean = await this.gameplay.pauseWhile(async () => {
            const result: SettingsResult = await screens.open(SettingsScreen);
            if(result !== "restart")return false;
            return screens.open(ConfirmScreen, {
                messageKey: "restart_confirm_message",
                confirmKey: "restart",
                confirmIcon: "ui/refresh"
            });
        });
        if(confirmed)this.gameplay.restart();
    }
}
