import { Container, Texture } from "pixi.js-legacy";
import { storage } from "../storages/storage";
import UiText from "../../ui/adaptive/UiText";
import { localization } from "../localization";
import { Menu } from "./Menu";
import UiGraphics from "../../ui/adaptive/UiGraphics";
import { stage } from "../stage";
import { animHideAlpha, animHideScale, animShowAlpha, animShowScale } from "../../animation";
import UiSprite, { NONE_FIT_TYPE } from "../../ui/adaptive/UiSprite";
import { topPanel } from "../topPanel";
import UiFloatedText from "../../ui/adaptive/UiFloatedText";
import { PlayButton } from "../../ui/buttons/PlayButton";
import { HEARTS_CURRENCY_TYPE, TypedCurrencyCounter } from "../../ui/TypedCurrencyCounter";
import { SpriteButton } from "../../ui/buttons/SpriteButton";

export const SWITCH_BLIDNESS_SETTINGS_EVENT_NAME: string = "switch_blidness_settings";

export class RestartWindow extends Menu {
    public isWindow: boolean = true;

    private backCover: UiGraphics = new UiGraphics(0x111111, .95);
    private wrap: Container = new Container();
    private animWrap: Container = new Container();
    private back: UiSprite = new UiSprite();

    private callback?: (result: boolean) => void;

    public create(): Promise<any> {
        this.initPanel();
        return super.create();
    }

    private initPanel(): void {
        this.backCover.eventMode = "static";

        this.initBack();
        this.initTitle();
        this.initDescription();
        this.initHeart();
        this.initButtons();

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

        title.setSize(300, 70);
        title.setMaxFontSize(70);
        title.setText(localization.get("are_you_sure").toUpperCase());
        title.setStyle({
            stroke: 0x712323,
            strokeThickness: 4,
            fill: [0xFFFFFF, 0xE04444]
        });
        title.setAnchor(.5);
        title.position.set(0, -260);
        this.wrap.addChild(title);
    }

    private initDescription(): void {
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
        description.position.set(0, 70);
        this.wrap.addChild(description);
    }

    private initHeart(): void {
        const heart: TypedCurrencyCounter = new TypedCurrencyCounter();
        heart.set({
            type: HEARTS_CURRENCY_TYPE,
            count: 1
        });
        heart.setPrefix("-");
        heart.setSize(250);
        heart.position.set(0, -70);
        this.wrap.addChild(heart);
    }

    private initButtons(): void {
        const restartButton: RewardButton = new RewardButton(),
            closeButton: SpriteButton = new SpriteButton(),
            width: number = 420,
            height: number = width * .27,
            y: number = 195;

        restartButton.position.set(0, y);
        restartButton.setSize(width, height);
        restartButton.setCallback(() => {
            this.closeItself();
            this.callCallback(true);
        });

        closeButton.setSprite({
            texture: "ui",
            frame: "close"
        });
        closeButton.setSize(70);
        closeButton.position.set(204, -262);
        closeButton.setCallback(() => {
            this.closeItself();
            this.callCallback(false);
        });

        this.wrap.addChild(restartButton, closeButton);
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

    public active(): void {
        topPanel.switchToMainPanel();
        topPanel.hideExtra();
    }

    public resize(): void {
        this.resizeBackCover();
        this.resizePanel();
    }

    private resizeBackCover(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            top: number = topPanel.getHeight();
        this.backCover?.setSize(fullWidth, fullHeight + top);
        this.backCover?.position.set(0, -top);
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

class RewardButton extends PlayButton {
    constructor() {
        super();
        this.initData();
    }

    private initData(): void {
        this.setIcon({
            texture: "ui",
            frame: "refresh"
        });
        this.setText(localization.get("restart"));
    }
};