import { Container } from "pixi.js";
import { storage } from "../../logic/storages/storage";
import { localization } from "../../logic/localization";
import { Menu } from "./Menu";
import UiGraphics from "../ui/adaptive/UiGraphics";
import { stage } from "../stage";
import { animHideAlpha, animHideScale, animShowAlpha, animShowScale } from "../../animation";
import UiFloatedText from "../ui/adaptive/UiFloatedText";
import { PlayButton } from "../ui/buttons/PlayButton";
import { SETTINGS_PANEL_SKIN, WindowPanel } from "../ui/WindowPanel";

export const SWITCH_BLIDNESS_SETTINGS_EVENT_NAME: string = "switch_blidness_settings";

/** "Are you sure?" confirmation before restarting the level. */
export class RestartWindow extends Menu {
    public isWindow: boolean = true;

    private backCover: UiGraphics = new UiGraphics(0x111111, .95);
    private animWrap: Container = new Container();
    private panel: WindowPanel | null = null;

    private callback?: (result: boolean) => void;

    public create(): Promise<any> {
        this.backCover.eventMode = "static";
        this.panel = this.createPanel();
        this.animWrap.addChild(this.panel);
        this.addChild(this.backCover, this.animWrap);
        return super.create();
    }

    private createPanel(): WindowPanel {
        const panel: WindowPanel = new WindowPanel({
            skin: SETTINGS_PANEL_SKIN,
            title: localization.get("are_you_sure").toUpperCase(),
            titleMaxFontSize: 70,
            titleStyle: {
                stroke: 0x712323,
                strokeThickness: 4,
                fill: [0xFFFFFF, 0xE04444]
            },
            onClose: () => this.answer(false),
            contentAlign: "bottom",
            contentPadding: 48,
            contentGap: 15
        });

        panel.addContent(this.createDescription(), this.createRestartButton());
        return panel;
    }

    private createDescription(): UiFloatedText {
        const description: UiFloatedText = new UiFloatedText();
        description.setSize(420, 100);
        description.setText(localization.get("you_will_lose_1_life").toUpperCase());
        description.setStyle({
            stroke: 0,
            strokeThickness: 4,
            align: "center",
            fontSize: 18
        });
        description.setAnchor(.5, 0);
        return description;
    }

    private createRestartButton(): RewardButton {
        const button: RewardButton = new RewardButton();
        button.setSize(420, 420 * .27);
        button.setCallback(() => this.answer(true));
        return button;
    }

    private answer(result: boolean): void {
        this.closeItself();
        this.callCallback(result);
    }

    private callCallback(result: boolean): void {
        const callback: ((result: boolean) => void) | undefined = this.callback;
        if(!callback)return;
        this.callback = undefined;
        callback(result);
    }

    public open(callback?: (result: boolean) => void): Promise<any> {
        if(callback)this.callback = callback;
        return Promise.all([
            animShowScale({object: this.animWrap}),
            animShowAlpha({object: this.backCover})
        ]);
    }

    public close(): Promise<any> {
        storage.save();
        return Promise.all([
                animHideScale({object: this.animWrap}),
                animHideAlpha({object: this.backCover})
            ])
            .then(() => super.close());
    }

    public resize(): void {
        this.backCover?.setSize(this.getWidth(), this.getHeight());
        this.resizePanel();
    }

    private resizePanel(): void {
        if(!this.panel)return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            padding: number = stage.getMainPadding();

        // Content sizes may have changed (e.g. the button texture arrived), so lay it out again.
        this.panel.arrange();
        this.animWrap.position.set(fullWidth * .5, fullHeight * .5);
        this.panel.scale.set(Math.min(
            (fullWidth - padding * 2) / this.panel.getPanelWidth(),
            (fullHeight - padding * 2) / this.panel.getPanelHeight()
        ));
    }
};

class RewardButton extends PlayButton {
    constructor() {
        super();
        this.setIcon({
            texture: "ui",
            frame: "refresh"
        });
        this.setText(localization.get("restart"));
    }
};
