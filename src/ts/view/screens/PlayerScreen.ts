import { Container, Sprite, Text } from "pixi.js";
import adapter from "../../../adapter";
import { localization } from "../../logic/localization";
import { AvatarName, chooseAvatar, getChosenAvatar, PLAYER_AVATARS } from "../../logic/playerAvatar";
import { getBestScore } from "../../logic/score";
import { storage } from "../../logic/storages/storage";
import { TOTAL_SCORE_STORAGE_KEY } from "../../logic/storages/storageItems";
import { buildUi, UiTree } from "../../ui/buildUi";
import { screens, Screen, WINDOWS_LAYER } from "../../ui/screens";
import { findTextureByPath } from "../../ui/uiComponents";
import type { UiNodeData } from "../../ui/uiData";
import { tween, tweens } from "../../ui/tween";
import { UiButton } from "../../ui/widgets/UiButton";
import { loadAvatar, showPlayerAvatar } from "../avatar";
import avatarOptionUi from "../layouts/avatarOption.json";
import playerScreenUi from "../layouts/playerScreen.json";

/** What the window shows about a player. */
export interface PlayerInfo {
    /** Empty: the default player name. */
    name: string;
    /** Picture url from the platform; empty: the default avatar. */
    avatar: string;
    bestScore: number;
    totalScore: number;
    /** The player of this game: their own avatar choice is shown, and they can change it. */
    isCurrent: boolean;
}

/** The avatar option the player has now; the others keep the look of layouts/avatarOption.json. */
const SELECTED_OPTION_COLOR: number = 0x3de58b;

interface AvatarOption {
    name: AvatarName;
    button: UiButton;
    color: number;
}

/**
 * A player's avatar, name, best score and total score (see layouts/playerScreen.json).
 * The current player has a button by the avatar that shows the avatars they can choose from.
 */
export class PlayerScreen extends Screen<PlayerInfo> {
    public static readonly layer: string = WINDOWS_LAYER;
    protected readonly name: string = "playerScreen";
    protected readonly data: UiNodeData = playerScreenUi as UiNodeData;

    private options: Array<AvatarOption> = [];
    private isCurrent: boolean = false;

    protected onCreate(): void {
        this.ui.get<UiButton>("closeButton").setCallback(() => this.close());
        this.ui.get<UiButton>("editAvatarButton").setCallback(() => this.showPicker(!this.isPickerShown()));
        const row: Container = this.ui.get<Container>("avatarOptions");
        this.options = PLAYER_AVATARS.map((name: AvatarName) => {
            const button: UiButton = buildUi(avatarOptionUi as UiNodeData, { name: "avatarOption" }).root as UiButton;
            button.setIcon(findTextureByPath(`avatars/${name}`));
            button.setCallback(() => this.choose(name));
            row.addChild(button);
            return { name, button, color: button.getStyle().color };
        });
    }

    protected onOpen(player: PlayerInfo): void {
        this.isCurrent = player.isCurrent;
        this.ui.get<Text>("name").text = player.name || localization.get("def_player_name");
        this.ui.get<Text>("bestScore").text = String(player.bestScore);
        this.ui.get<Text>("totalScore").text = String(player.totalScore);

        setShown(this.ui.get<Container>("editAvatarButton"), player.isCurrent);
        this.showPicker(false);

        const avatar: Sprite = this.ui.get<Sprite>("avatar");
        if(player.isCurrent) {
            showPlayerAvatar(avatar);
            this.showChosenOption();
        } else {
            avatar.texture = findTextureByPath("avatars/avatar_def");
            loadAvatar(avatar, player.avatar);
        }
    }

    private choose(name: AvatarName): void {
        if(!this.isCurrent)return;
        chooseAvatar(name);
        showPlayerAvatar(this.ui.get<Sprite>("avatar"));
        this.showChosenOption();
        this.showPicker(false);
    }

    private isPickerShown(): boolean {
        return this.ui.get<Container>("avatarPicker").visible;
    }

    /** The avatars to choose from appear under the scores (fading in) or go away. */
    private showPicker(shown: boolean): void {
        const picker: Container = this.ui.get<Container>("avatarPicker");
        tweens.stop(picker);
        setShown(picker, shown && this.isCurrent);
        if(!picker.visible)return;
        picker.alpha = 0;
        tween(picker, { alpha: 1 }, { duration: 200 });
    }

    private showChosenOption(): void {
        const chosen: AvatarName | null = getChosenAvatar();
        this.options.forEach((option: AvatarOption) => option.button.setStyle({
            color: option.name === chosen ? SELECTED_OPTION_COLOR : option.color
        }));
    }
}

function setShown(view: Container, shown: boolean): void {
    view.visible = shown;
    view.layout = { display: shown ? "flex" : "none" };
}

/** What the window shows about the player of this game. */
export function getCurrentPlayerInfo(): PlayerInfo {
    return {
        name: adapter.player.getName(),
        avatar: adapter.player.getAvatar(),
        bestScore: getBestScore(),
        totalScore: Number(storage.get(TOTAL_SCORE_STORAGE_KEY)) || 0,
        isCurrent: true
    };
}

/** Opens the window about the player of this game. */
export function openCurrentPlayer(): Promise<void> {
    return screens.open(PlayerScreen, getCurrentPlayerInfo());
}
