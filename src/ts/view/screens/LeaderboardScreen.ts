import { Container, Sprite, Text } from "pixi.js";
import adapter from "../../../adapter";
import { Entry } from "../../../adapterInterfaces";
import { SECOND } from "../../constants";
import { analytics } from "../../logic/analytics";
import { leaderboardRequests } from "../../logic/leaderboardRequests";
import { LeaderboardDefinition, LEADERBOARDS } from "../../logic/leaderboards";
import { localization } from "../../logic/localization";
import { storage } from "../../logic/storages/storage";
import { getTestLeaderboardEntries, getTestPlayerId } from "../../logic/testLeaderboardEntries";
import { buildUi, UiTree } from "../../ui/buildUi";
import { screens, Screen, WINDOWS_LAYER } from "../../ui/screens";
import { findTextureByPath, scrollToItem, scrollToStart } from "../../ui/uiComponents";
import type { UiNodeData } from "../../ui/uiData";
import { UiButton } from "../../ui/widgets/UiButton";
import { sound } from "../audio/sound";
import { loadAvatar, showPlayerAvatar } from "../avatar";
import leaderboardItemUi from "../layouts/leaderboardItem.json";
import leaderboardScreenUi from "../layouts/leaderboardScreen.json";
import leaderboardTabUi from "../layouts/leaderboardTab.json";
import { loader } from "../../logic/loader";
import { loaderOverlay } from "../overlays/LoaderOverlay";
import { notifications } from "../notifications";
import { ConfirmScreen } from "./ConfirmScreen";

/** Places that get a medal (leaderboard/medal_<place>) instead of their number. */
const MEDAL_PLACES: number = 3;
/** The tab of the leaderboard shown; the others keep the look of layouts/leaderboardTab.json. */
const SELECTED_TAB_STYLE = { color: 0x23a86a, textColor: 0xffffff };

interface LeaderboardTab {
    leaderboard: LeaderboardDefinition;
    button: UiButton;
    /** The button's own look from its layout, to go back to. */
    style: { color: number, textColor: number };
}

/**
 * The leaderboards: a tab for each (LEADERBOARDS, the first one opens by default), top players
 * and the ones around the player (see layouts/leaderboardScreen.json).
 */
export class LeaderboardScreen extends Screen {
    public static readonly layer: string = WINDOWS_LAYER;
    protected readonly name: string = "leaderboardScreen";
    protected readonly data: UiNodeData = leaderboardScreenUi as UiNodeData;

    private rows: Array<UiTree> = [];
    /** The player's row among them, if the entries have it. */
    private playerRow: UiTree | null = null;
    private tabs: Array<LeaderboardTab> = [];
    private selected: LeaderboardDefinition = LEADERBOARDS[0];
    /** The player's id in the entries shown: their row is highlighted. */
    private playerId: string = "";
    /** Entries of an older request (another tab, or the screen closed meanwhile) are dropped. */
    private request: number = 0;

    protected onCreate(): void {
        this.ui.get<UiButton>("closeButton").setCallback(() => this.close());
        const tabsRow: Container = this.ui.get<Container>("tabs");
        this.tabs = LEADERBOARDS.map((leaderboard: LeaderboardDefinition) => {
            const tree: UiTree = buildUi(leaderboardTabUi as UiNodeData, { name: "leaderboardTab" }),
                button: UiButton = tree.root as UiButton;
            button.setText(localization.get(leaderboard.titleKey));
            button.setCallback(() => this.select(leaderboard));
            tabsRow.addChild(button);
            const { color, textColor } = button.getStyle();
            return { leaderboard, button, style: { color, textColor } };
        });
    }

    protected onOpen(): void {
        analytics.openLeaderboard();
        this.select(LEADERBOARDS[0], true);
    }

    /** Shows a leaderboard; `force` loads it again when it is the one shown. */
    private select(leaderboard: LeaderboardDefinition, force: boolean = false): void {
        if(leaderboard === this.selected && !force)return;
        this.selected = leaderboard;
        this.tabs.forEach((tab: LeaderboardTab) => tab.button.setStyle(
            tab.leaderboard === leaderboard ? SELECTED_TAB_STYLE : tab.style));
        this.clearRows();
        scrollToStart(this.ui.get<Container>("list"));
        this.setStatus("...");
        this.load();
    }

    protected onClosed(): void {
        this.request++;
        this.clearRows();
    }

    private async load(): Promise<void> {
        const request: number = ++this.request;
        try {
            const entries: Array<Entry> = await this.getEntries(this.selected);
            if(request !== this.request)return;
            this.setStatus(entries.length ? "" : "—");
            entries.forEach((entry: Entry) => this.addRow(entry));
            this.scrollToPlayer(request);
        } catch(error) {
            if(request !== this.request)return;
            this.setStatus(localization.get("error"));
        }
    }

    /** The list shows the player's row (in the middle) as soon as the rows have their places. */
    private scrollToPlayer(request: number): void {
        const playerRow: UiTree | null = this.playerRow;
        if(!playerRow)return;
        // The row's layout event comes in the middle of the layout pass, before the rows under it
        // have their places; the list's height is known once the pass is over.
        playerRow.root.once("layout", () => queueMicrotask(() => {
            if(request !== this.request)return;
            scrollToItem(this.ui.get<Container>("list"), playerRow.root);
        }));
    }

    /** Where the platform has no leaderboards, dev builds show made-up entries. */
    private getEntries(leaderboard: LeaderboardDefinition): Promise<Array<Entry>> {
        if(import.meta.env.DEV && !isLeaderboardAvailable()) {
            this.playerId = getTestPlayerId();
            return Promise.resolve(getTestLeaderboardEntries(leaderboard));
        }
        this.playerId = adapter.player.getId();
        return leaderboardRequests.getEntries(leaderboard.id);
    }

    private setStatus(text: string): void {
        const status: Text = this.ui.get<Text>("status");
        status.text = text;
        status.visible = text.length > 0;
        status.layout = { display: status.visible ? "flex" : "none" };
    }

    private addRow(entry: Entry): void {
        const row: UiTree = buildUi(leaderboardItemUi as UiNodeData, { name: "leaderboardItem" }),
            rank: Text = row.get<Text>("rank");

        const hasMedal: boolean = entry.rank >= 1 && entry.rank <= MEDAL_PLACES,
            medal: Sprite = row.get<Sprite>("medal");
        rank.text = String(entry.rank);
        rank.visible = !hasMedal;
        medal.visible = hasMedal;
        if(hasMedal)medal.texture = findTextureByPath(`leaderboard/medal_${entry.rank}`);
        row.get<Text>("name").text = entry.title || localization.get("def_player_name");
        row.get<Text>("score").text = String(entry.score);
        const avatar: Sprite = row.get<Sprite>("avatar");
        if(this.playerId && entry.id === this.playerId) {
            row.get<Sprite>("plate").texture = findTextureByPath("leaderboard/plate_active");
            this.playerRow = row;
            // The player sees the avatar they chose, as in the top bar.
            showPlayerAvatar(avatar);
        } else {
            loadAvatar(avatar, entry.avatar);
        }

        this.ui.get<Container>("list").addChild(row.root);
        this.rows.push(row);
    }

    private clearRows(): void {
        this.playerRow = null;
        this.rows.splice(0).forEach((row: UiTree) => row.destroy());
    }
}

/**
 * Opens the leaderboard; where the platform has sign-in and the player isn't signed in,
 * offers it first (the leaderboard needs it).
 */
export async function openLeaderboard(): Promise<void> {
    if(adapter.player.isAuthAvailable() && !adapter.player.isAuth()) {
        const signIn: boolean = await screens.open(ConfirmScreen, {
            titleKey: "auth_title",
            messageKey: "auth_text",
            confirmKey: "auth_btn"
        });
        if(!signIn)return;
        if(!await signInPlayer()) {
            sound.play({ key: "wrong", volume: .5 });
            notifications.add({ title: localization.get("auth_error"), duration: SECOND });
            return;
        }
    }
    await loadLeaderboardArt();
    await screens.open(LeaderboardScreen);
}

/** The window's art (origins/images/leaderboard) loads when it is first opened, not at the start. */
async function loadLeaderboardArt(): Promise<void> {
    loaderOverlay.show();
    try {
        await loader.loadResources(["leaderboard"]);
    } catch(error) {
        // The window still opens, only without its pictures.
    } finally {
        loaderOverlay.hide();
    }
}

/** True when the player signed in; their saved progress is loaded then. */
async function signInPlayer(): Promise<boolean> {
    loaderOverlay.show();
    try {
        await adapter.player.auth();
        await storage.load();
        return adapter.player.isAuth();
    } catch(error) {
        return false;
    } finally {
        loaderOverlay.hide();
    }
}

export function isLeaderboardAvailable(): boolean {
    return adapter.leaderboards.isAvailable();
}

/**
 * Whether buttons that open the leaderboard are shown: where the platform has one, and always
 * in dev builds, so they can be seen and edited (the screen then shows its error status).
 */
export function isLeaderboardButtonShown(): boolean {
    return import.meta.env.DEV || isLeaderboardAvailable();
}
