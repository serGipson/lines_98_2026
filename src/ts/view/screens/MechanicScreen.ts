import { Container, Sprite, Text, Texture } from "pixi.js";
import { localization } from "../../logic/localization";
import {
    ACHIVES_MECHANIC_KEY,
    AUTO_COLLECT_MECHANIC_KEY,
    EXTRA_BUBBLES_MECHANIC_KEY,
    LEADERBOARD_MECHANIC_KEY,
    PIGGY_MECHANIC_KEY,
    SHOP_MECHANIC_KEY,
    TIPS_MECHANIC_KEY
} from "../../logic/mechanics";
import { BACKDROP_ID, PANEL_ID, Screen, WINDOWS_LAYER } from "../../ui/screens";
import { easeBackIn, easeBackOut, tween } from "../../ui/tween";
import { findTextureByPath } from "../../ui/uiComponents";
import type { UiNodeData } from "../../ui/uiData";
import { UiButton } from "../../ui/widgets/UiButton";
import { sound } from "../audio/sound";
import mechanicScreenUi from "../layouts/mechanicScreen.json";

export interface MechanicScreenProps {
    mechanic: string;
}

/** Image of each mechanic; a mechanic without one (or with a frame missing from the atlas) shows no icon. */
const MECHANIC_ICONS: Record<string, string> = {
    [EXTRA_BUBBLES_MECHANIC_KEY]: "ui/plus_booster",
    [TIPS_MECHANIC_KEY]: "ui/telescope_booster",
    [AUTO_COLLECT_MECHANIC_KEY]: "ui/magnet_booster",
    [ACHIVES_MECHANIC_KEY]: "ui/star",
    [LEADERBOARD_MECHANIC_KEY]: "ui/goblet",
    [SHOP_MECHANIC_KEY]: "ui/shop_icon",
    [PIGGY_MECHANIC_KEY]: "ui/pig"
};

/** "You opened a new bonus!": the mechanic's icon, name and description (see layouts/mechanicScreen.json). */
export class MechanicScreen extends Screen<MechanicScreenProps> {
    public static readonly layer: string = WINDOWS_LAYER;
    protected readonly name: string = "mechanicScreen";
    protected readonly data: UiNodeData = mechanicScreenUi as UiNodeData;

    protected onCreate(): void {
        this.ui.get<UiButton>("receiveButton").setCallback(() => this.close());
    }

    protected onOpen(props: MechanicScreenProps): void {
        const icon: Sprite = this.ui.get<Sprite>("icon"),
            iconPath: string | undefined = MECHANIC_ICONS[props.mechanic],
            texture: Texture = iconPath ? findTextureByPath(iconPath) : Texture.EMPTY,
            hasIcon: boolean = texture !== Texture.EMPTY;
        icon.texture = texture;
        icon.visible = hasIcon;
        icon.layout = { display: hasIcon ? "flex" : "none" };

        this.ui.get<Text>("name").text = localization.get(`mechanic_${props.mechanic}_name`).toUpperCase();
        this.ui.get<Text>("description").text = localization.get(`mechanic_${props.mechanic}_description`);
    }

    protected async animateIn(): Promise<void> {
        const backdrop: Container = this.ui.get(BACKDROP_ID),
            title: Container = this.ui.get("title"),
            panel: Container = this.ui.get(PANEL_ID),
            texts: Array<Container> = [this.ui.get("name"), this.ui.get("description")],
            button: Container = this.ui.get("receiveButton");

        backdrop.alpha = 0;
        title.alpha = 1;
        title.scale.set(0);
        panel.scale.set(0);
        panel.alpha = 1;
        texts.forEach((text) => text.alpha = 0);
        button.scale.set(0);

        await Promise.all([
            tween(backdrop, { alpha: 1 }, { duration: 500 }),
            tween(title.scale, { x: 1, y: 1 }, { duration: 500, ease: easeBackOut })
        ]);
        sound.play({ key: "progress" });
        await tween(panel.scale, { x: 1, y: 1 }, { duration: 700, ease: easeBackOut });
        texts.forEach((text, index) => tween(text, { alpha: 1 }, { duration: 500, delay: index * 250 }));
        await tween(button.scale, { x: 1, y: 1 }, { duration: 500, ease: easeBackOut });
    }

    protected async animateOut(): Promise<void> {
        await Promise.all([
            tween(this.ui.get(BACKDROP_ID), { alpha: 0 }, { duration: 300 }),
            tween(this.ui.get("title"), { alpha: 0 }, { duration: 300 }),
            tween(this.ui.get(PANEL_ID).scale, { x: 0, y: 0 }, { duration: 300, ease: easeBackIn }),
            tween(this.ui.get("receiveButton").scale, { x: 0, y: 0 }, { duration: 300, ease: easeBackIn })
        ]);
    }
}
