import { Container, Texture } from "pixi.js-legacy";
import { MUSIC_VOLUME_STORAGE_KEY, SOUND_VOLUME_STORAGE_KEY, storage } from "../storages/storage";
import UiText from "../../ui/adaptive/UiText";
import { localization } from "../localization";
import { Menu } from "./Menu";
import UiGraphics from "../../ui/adaptive/UiGraphics";
import { CloseMenuButton } from "../../ui/buttons/CloseMenuButton";
import { stage } from "../stage";
import { animHideAlpha, animHideScale, animShowAlpha, animShowScale } from "../../animation";
import UiSprite, { NONE_FIT_TYPE } from "../../ui/adaptive/UiSprite";
import { StatusButton } from "../../ui/buttons/StatusButton";
import { Button } from "../../ui/buttons/Button";
import { LEVEL_MENU_NAME, MAIN_MENU_NAME, menus, RESTART_WINDOW_NAME } from "./menus";
import { mainField } from "../core/mainField";
import { achives } from "../achives";
import { sound } from "../sound";
import { music } from "../music";
import { checkLifes } from "./noLifes";

export const SWITCH_BLIDNESS_SETTINGS_EVENT_NAME: string = "switch_blidness_settings";

export class SettingsWindow extends Menu {
    public isWindow: boolean = true;

    private backCover: UiGraphics = new UiGraphics(0x111111, .95);
    private wrap: Container = new Container();
    private animWrap: Container = new Container();
    private back: UiSprite = new UiSprite();

    private homeButton: Button = new Button();
    private restartButton: Button = new Button();
    private creditsButton: Button = new Button();

    private statusButtons: Container = new Container();

    public create(): Promise<any> {
        this.initPanel();
        return super.create();
    }

    private initPanel(): void {
        this.backCover.eventMode = "static";

        this.initBack();
        this.initTitle();
        this.initStatusButtons();
        this.initSign();
        this.initCloseButton();
        this.initButtons();

        this.wrap.addChild(this.statusButtons);
        this.animWrap.addChild(this.wrap);
        this.addChild(this.backCover, this.animWrap);
    }

    private initBack(): void {
        this.back.setTexture("ui", "settings_back");
        this.back.setFitType(NONE_FIT_TYPE);
        this.back.setAnchor(.5);
        this.back.position.set(0, 0);
        this.wrap.addChild(this.back);
    }

    private initTitle(): void {
        const title: UiText = new UiText();
        title.setSize(280, 50);
        title.setText(localization.get("settings").toUpperCase());
        title.setStyle({
            stroke: 0x000000,
            strokeThickness: 4
        });
        title.setAnchor(.5);
        title.position.set(0, -260);
        this.wrap.addChild(title);
    }

    private initSign(): void {
        const sign: UiText = new UiText();
        sign.setSize(280, 32);
        sign.setAnchor(.5);
        sign.position.set(0, 265);
        sign.setStyle({fill: 0xffffff, stroke: 0x000000, strokeThickness: 3});
        sign.setText("(C) DRAGAMES, 2026");
        this.wrap.addChild(sign);
    }

    private initStatusButtons(): void {
        const soundButton: StatusButton = new StatusButton({
                imageOn: { texture: "ui", frame: "sound_on" },
                imageOff: { texture: "ui", frame: "sound_off" },
                callback: (v: boolean) => {
                    storage.set(SOUND_VOLUME_STORAGE_KEY, v ? 1 : 0);
                    sound.updateVolume();
                },
                status: storage.get(SOUND_VOLUME_STORAGE_KEY)
            }),
            musicButton: StatusButton = new StatusButton({
                imageOn: { texture: "ui", frame: "music_on" },
                imageOff: { texture: "ui", frame: "music_off" },
                callback: (v: boolean) => {
                    storage.set(MUSIC_VOLUME_STORAGE_KEY, v ? 1 : 0);
                    music.updateVolume();
                    
                    if(!v && achives.reach("music_off")) {
                        storage.save();
                    }
                },
                status: storage.get(MUSIC_VOLUME_STORAGE_KEY)
            }),
            size: number = 150,
            dx: number = 110;

        soundButton.setSize(size);
        soundButton.position.set(-dx, 0);
        musicButton.setSize(size);
        musicButton.position.set(dx, 0);

        this.statusButtons.addChild(soundButton, musicButton);
    }

    private initCloseButton(): void {
        const closeButton: CloseMenuButton = new CloseMenuButton(this);
        closeButton.position.set(200, -263);
        closeButton.setSize(70);
        this.wrap.addChild(closeButton);
    }

    private initButtons(): void {
        const homeButton: Button = this.homeButton,
            restartButton: Button = this.restartButton,
            width: number = 370,
            height: number = 60;

        homeButton.setTexture("ui", "button_green");
        homeButton.setText(localization.get("main_menu").toUpperCase());
        homeButton.setIcon({ texture: "ui", frame: "home_icon" });
        homeButton.position.set(0, 180);
        homeButton.setSize(width, height);

        homeButton.setCallback(() => {
            this.closeItself();
            menus.open(MAIN_MENU_NAME);
        });

        restartButton.setTexture("ui", "button_blue");
        restartButton.setText(localization.get("restart").toUpperCase());
        restartButton.setIcon({ texture: "ui", frame: "refresh" });
        restartButton.position.set(0, 50);
        restartButton.setSize(width, height);

        restartButton.setCallback(() => {
            checkLifes().then(() => {
                this.closeItself();
                menus.open(RESTART_WINDOW_NAME, (result: boolean) => {
                    if(result) {
                        mainField.restart();
                    }
                });
            })
            .catch(() => {
            });
        });

        this.wrap.addChild(restartButton, homeButton);
    }

    private checkButtons(): void {
        this.homeButton.visible = !menus.isOpen(MAIN_MENU_NAME);
        this.restartButton.visible = menus.isOpen(LEVEL_MENU_NAME);

        if(this.restartButton.visible) {
            this.statusButtons.position.set(0, -110);
        } else if(this.homeButton.visible) {
            this.statusButtons.position.set(0, -55);
        } else {
            this.statusButtons.position.set(0, 0);
        }
    }

    public open(): Promise<any> {
        this.checkButtons();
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

    public active(): void {
        //
    }

    public resize(): void {
        this.backCover?.setSize(this.getWidth(), this.getHeight());
        this.resizePanel();
    }

    private resizePanel(): void {
        if(!this.back || !this.back.texture)return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            padding: number = stage.getMainPadding(),
            maxWidth: number = (fullWidth - padding * 2),
            maxHeight: number = (fullHeight - padding * 2),
            texture: Texture = this.back.texture,
            panelWidth: number = texture.width,
            panelHeight: number = texture.height;

        this.animWrap.position.set(fullWidth * .5, fullHeight * .5);
        this.wrap.scale.set(Math.min(maxWidth / panelWidth, maxHeight / panelHeight));
    }
};