import { Assets, Container, Sprite, Text, Texture } from "pixi.js";
import adapter from "../../../adapter";
import { Entry } from "../../../adapterInterfaces";
import { MAIN_LEADERBOARD_ID, SECOND } from "../../constants";
import { analytics } from "../../logic/analytics";
import { localization } from "../../logic/localization";
import { storage } from "../../logic/storages/storage";
import { buildUi, UiTree } from "../../ui/buildUi";
import { screens, Screen, WINDOWS_LAYER } from "../../ui/screens";
import type { UiNodeData } from "../../ui/uiData";
import { UiButton } from "../../ui/widgets/UiButton";
import { UiRect } from "../../ui/widgets/UiRect";
import { sound } from "../audio/sound";
import leaderboardItemUi from "../layouts/leaderboardItem.json";
import leaderboardScreenUi from "../layouts/leaderboardScreen.json";
import { loaderOverlay } from "../overlays/LoaderOverlay";
import { notifications } from "../notifications";
import { ConfirmScreen } from "./ConfirmScreen";

/** Rank colors of the first three places. */
const MEDAL_COLORS: Record<number, number> = { 1: 0xFFD700, 2: 0xD7DCE0, 3: 0xE0975B };
const PLAYER_ROW_COLOR: number = 0x3DE58B;

/** The main leaderboard: top players and the ones around the player (see layouts/leaderboardScreen.json). */
export class LeaderboardScreen extends Screen {
    public static readonly layer: string = WINDOWS_LAYER;
    protected readonly name: string = "leaderboardScreen";
    protected readonly data: UiNodeData = leaderboardScreenUi as UiNodeData;

    private rows: Array<UiTree> = [];
    /** Entries that arrive after the screen was closed and opened again are dropped. */
    private request: number = 0;

    protected onCreate(): void {
        this.ui.get<UiButton>("closeButton").setCallback(() => this.close());
    }

    protected onOpen(): void {
        analytics.openLeaderboard();
        this.clearRows();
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
            const entries: Array<Entry> = await adapter.leaderboards.getEntries(MAIN_LEADERBOARD_ID);
            if(request !== this.request)return;
            this.setStatus(entries.length ? "" : "—");
            entries.forEach((entry: Entry) => this.addRow(entry));
        } catch(error) {
            if(request !== this.request)return;
            this.setStatus(localization.get("error"));
        }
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

        rank.text = String(entry.rank);
        const medal: number | undefined = MEDAL_COLORS[entry.rank];
        if(medal !== undefined)rank.style.fill = medal;
        row.get<Text>("name").text = entry.title || localization.get("def_player_name");
        row.get<Text>("score").text = String(entry.score);
        if(entry.id && entry.id === adapter.player.getId()) {
            (row.root as UiRect).setStyle({ color: PLAYER_ROW_COLOR, alpha: .35 });
        }
        this.loadAvatar(row.get<Sprite>("avatar"), entry.avatar);

        this.ui.get<Container>("list").addChild(row.root);
        this.rows.push(row);
    }

    private loadAvatar(sprite: Sprite, url: string): void {
        if(!url)return;
        Assets.load<Texture>({ alias: url, src: url, loadParser: "loadTextures" })
            .then((texture: Texture) => {
                if(sprite.destroyed)return;
                sprite.texture = texture;
                sprite.layout?.forceUpdate();
            })
            .catch(() => {});
    }

    private clearRows(): void {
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
    await screens.open(LeaderboardScreen);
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
