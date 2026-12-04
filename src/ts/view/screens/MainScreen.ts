import { Container } from "pixi.js";
import { storage } from "../../logic/storages/storage";
import { PLAYER_AVATAR_STORAGE_KEY } from "../../logic/storages/storageItems";
import { GAME_LAYER, Screen, screens } from "../../ui/screens";
import type { UiComponent, UiComponentFactory } from "../../ui/uiComponents";
import type { UiNodeData } from "../../ui/uiData";
import { UiAvatar } from "../../ui/widgets/UiAvatar";
import { UiButton } from "../../ui/widgets/UiButton";
import { showPlayerAvatar } from "../avatar";
import { AchievementsScreen } from "./AchievementsScreen";
import { ConfirmScreen } from "./ConfirmScreen";
import { GameplayScreen } from "./GameplayScreen";
import { isLeaderboardAvailable, openLeaderboard } from "./LeaderboardScreen";
import { openCurrentPlayer } from "./PlayerScreen";
import { SettingsResult, SettingsScreen } from "./SettingsScreen";
import mainScreenUi from "../layouts/mainScreen.json";

/**
 * The screen the game lives on (see layouts/mainScreen.json): the top bar (settings,
 * leaderboard, achievements, the player's avatar, which opens the player window) and, in the space left under it, the game (GameplayScreen), kept in the middle.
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
        this.initAvatar();
    }

    /** The player's avatar (their choice or platform picture); a tap opens the player window. */
    private initAvatar(): void {
        const avatar: UiAvatar = this.ui.get<UiAvatar>("avatar"),
            avatarBox: Container = this.ui.get<Container>("avatarBox");
        showPlayerAvatar(avatar);
        storage.events.on(PLAYER_AVATAR_STORAGE_KEY, () => showPlayerAvatar(avatar));

        avatarBox.eventMode = "static";
        avatarBox.cursor = "pointer";
        avatarBox.on("pointertap", () => {
            UiButton.onAnyPress?.();
            this.gameplay.pauseWhile(() => openCurrentPlayer());
        });
    }

    protected onOpen(): void {
        const leaderboardButton: UiButton = this.ui.get<UiButton>("leaderboardButton"),
            hasLeaderboard: boolean = isLeaderboardAvailable();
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
