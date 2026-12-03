import { achives } from "../../logic/achives";
import { storage } from "../../logic/storages/storage";
import { MUSIC_VOLUME_STORAGE_KEY, SOUND_VOLUME_STORAGE_KEY } from "../../logic/storages/storageItems";
import { screens, Screen, WINDOWS_LAYER } from "../../ui/screens";
import { findTextureByPath } from "../../ui/uiComponents";
import type { UiNodeData } from "../../ui/uiData";
import { UiButton } from "../../ui/widgets/UiButton";
import { music } from "../audio/music";
import { sound } from "../audio/sound";
import settingsScreenUi from "../layouts/settingsScreen.json";
import { AchievementsScreen } from "./AchievementsScreen";
import { isLeaderboardAvailable, openLeaderboard } from "./LeaderboardScreen";

/** What the player chose besides closing: the caller acts on it. */
export type SettingsResult = "restart" | null;

const ON_COLOR: number = 0x2A92E7;
const OFF_COLOR: number = 0x7F8C8D;

interface Toggle {
    id: string;
    storageKey: string;
    iconOn: string;
    iconOff: string;
    onChange: (on: boolean) => void;
}

const TOGGLES: Array<Toggle> = [
    {
        id: "soundButton",
        storageKey: SOUND_VOLUME_STORAGE_KEY,
        iconOn: "ui/sound_on",
        iconOff: "ui/sound_off",
        onChange: () => sound.updateVolume()
    },
    {
        id: "musicButton",
        storageKey: MUSIC_VOLUME_STORAGE_KEY,
        iconOn: "ui/music_on",
        iconOff: "ui/music_off",
        onChange: (on: boolean) => {
            music.updateVolume();
            if(!on)achives.reach("music_off");
        }
    }
];

/** Sound, music, leaderboard, achievements and restart (see layouts/settingsScreen.json). */
export class SettingsScreen extends Screen<void, SettingsResult> {
    public static readonly layer: string = WINDOWS_LAYER;
    protected readonly name: string = "settingsScreen";
    protected readonly data: UiNodeData = settingsScreenUi as UiNodeData;

    protected onCreate(): void {
        this.ui.get<UiButton>("closeButton").setCallback(() => this.close(null));
        this.ui.get<UiButton>("restartButton").setCallback(() => this.close("restart"));
        // They open over the settings; closing them comes back here.
        this.ui.get<UiButton>("leaderboardButton").setCallback(() => openLeaderboard());
        this.ui.get<UiButton>("achievementsButton").setCallback(() => screens.open(AchievementsScreen));
        TOGGLES.forEach((toggle: Toggle) => {
            this.ui.get<UiButton>(toggle.id).setCallback(() => {
                const on: boolean = !this.isOn(toggle);
                storage.set(toggle.storageKey, on ? 1 : 0);
                toggle.onChange(on);
                this.showToggle(toggle);
            });
        });
    }

    protected onOpen(): void {
        TOGGLES.forEach((toggle: Toggle) => this.showToggle(toggle));
        const leaderboardButton: UiButton = this.ui.get<UiButton>("leaderboardButton"),
            hasLeaderboard: boolean = isLeaderboardAvailable();
        leaderboardButton.visible = hasLeaderboard;
        leaderboardButton.layout = { display: hasLeaderboard ? "flex" : "none" };
    }

    protected onClosed(): void {
        storage.save();
    }

    private isOn(toggle: Toggle): boolean {
        return Number(storage.get(toggle.storageKey)) > 0;
    }

    private showToggle(toggle: Toggle): void {
        const on: boolean = this.isOn(toggle),
            button: UiButton = this.ui.get<UiButton>(toggle.id);
        button.setIcon(findTextureByPath(on ? toggle.iconOn : toggle.iconOff));
        button.setStyle({ color: on ? ON_COLOR : OFF_COLOR });
    }
}
