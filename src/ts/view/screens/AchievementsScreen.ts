import { Container, Sprite, Text, Texture } from "pixi.js";
import { AchiveInfo, CountedType } from "../../interfaces";
import { ACHIVE_STATUS_CLAIMED, ACHIVE_STATUS_COMPLETED, achives } from "../../logic/achives";
import { COINS_CURRENCY_TYPE } from "../../logic/currencies";
import { buildUi, UiTree } from "../../ui/buildUi";
import { Screen, WINDOWS_LAYER } from "../../ui/screens";
import { findTextureByPath } from "../../ui/uiComponents";
import type { UiNodeData } from "../../ui/uiData";
import { UiButton } from "../../ui/widgets/UiButton";
import { UiRect } from "../../ui/widgets/UiRect";
import achievementItemUi from "../layouts/achievementItem.json";
import achievementsScreenUi from "../layouts/achievementsScreen.json";

/** Row background by status: not reached, reached (the prize waits), prize taken. */
const STATUS_COLORS: Record<string, number> = {
    [ACHIVE_STATUS_COMPLETED]: 0x52A349,
    [ACHIVE_STATUS_CLAIMED]: 0x3BA9C1
};
const NOT_COMPLETED_COLOR: number = 0x666666;

/** Every achievement with its progress and prize; reached ones have "Get" (see layouts/achievementsScreen.json). */
export class AchievementsScreen extends Screen {
    public static readonly layer: string = WINDOWS_LAYER;
    protected readonly name: string = "achievementsScreen";
    protected readonly data: UiNodeData = achievementsScreenUi as UiNodeData;

    private rows: Array<UiTree> = [];

    protected onCreate(): void {
        this.ui.get<UiButton>("closeButton").setCallback(() => this.close());
    }

    protected onOpen(): void {
        this.showRows();
    }

    protected onClosed(): void {
        this.clearRows();
    }

    private showRows(): void {
        this.clearRows();
        achives.sortAchives();
        const list: Container = this.ui.get<Container>("list");
        achives.getSortedAchivesKeys().forEach((key: string) => {
            const row: UiTree = buildUi(achievementItemUi as UiNodeData, { name: "achievementItem" });
            this.fillRow(row, achives.getAchiveInfo(key));
            list.addChild(row.root);
            this.rows.push(row);
        });
    }

    private fillRow(row: UiTree, info: AchiveInfo): void {
        (row.root as UiRect).setStyle({ color: STATUS_COLORS[info.status] ?? NOT_COMPLETED_COLOR });

        const icon: Sprite = row.get<Sprite>("icon"),
            texture: Texture = findTextureByPath(`ui/${info.icon}`);
        icon.texture = texture;
        icon.visible = texture !== Texture.EMPTY;

        row.get<Text>("title").text = info.title;
        row.get<Text>("description").text = info.description;
        row.get<Text>("progress").text = `${Math.min(info.progress, info.target)} / ${info.target}`;

        const coins: CountedType | undefined = info.prize.find((good) => good.type === COINS_CURRENCY_TYPE),
            prize: Container = row.get<Container>("prize");
        prize.visible = !!coins && info.status !== ACHIVE_STATUS_CLAIMED;
        row.get<Text>("prizeCount").text = String(coins?.count ?? 0);

        const button: UiButton = row.get<UiButton>("getButton"),
            canGet: boolean = info.status === ACHIVE_STATUS_COMPLETED;
        button.visible = canGet;
        button.setCallback(canGet ? () => this.receive(info.key, button) : null);
    }

    private async receive(key: string, button: UiButton): Promise<void> {
        button.setEnabled(false);
        await achives.receive(key);
        if(this.isOpen())this.showRows();
    }

    private clearRows(): void {
        this.rows.splice(0).forEach((row: UiTree) => row.destroy());
    }
}
