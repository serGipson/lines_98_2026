import { animObj, animShowScale, packAnimToPromise, Tween } from "../../animation";
import UiGraphics from "../../ui/adaptive/UiGraphics";
import UiText from "../../ui/adaptive/UiText";
import { BrokenHeart } from "../../ui/BrokenHeart";
import { PlayButton } from "../../ui/buttons/PlayButton";
import { ads } from "../ads";
import { mainField } from "../core/mainField";
import { flags } from "../flags";
import { lifesLogic } from "../lifesLogic";
import { loader } from "../loader";
import { localization } from "../localization";
import { stage } from "../stage";
import { topPanel } from "../topPanel";
import { Menu } from "./Menu";
import { MAIN_MENU_NAME, menus } from "./menus";
import { checkLifes } from "./noLifes";

export class LoseWindow extends Menu {
    public isWindow: boolean = true;

    private back: UiGraphics = new UiGraphics(0, .9);
    private title: UiText = new UiText();

    private heart: BrokenHeart = new BrokenHeart();

    private mainMenuButton: PlayButton = new PlayButton();
    private restartButton: PlayButton = new PlayButton();

    protected async create(): Promise<any> {
        await loader.loadResourcesPackage("first");
        super.create();

        this.back.eventMode = "dynamic";

        this.initMainMenuButton();
        this.initRestartButton();

        this.mainMenuButton.setTexture("ui", "button_blue_shine");

        this.title.setAnchor(.5);
        this.title.setStyle({
            fill: [0xFFC2C4, 0xF05546, 0xF05546],
            stroke: 0x2C2D32,
            strokeThickness: 4
        });

        this.addChild(this.back, this.title, this.heart, this.mainMenuButton, this.restartButton);
        return Promise.resolve();
    }

    private initMainMenuButton(): void {
        this.mainMenuButton.setText(localization.get("main_menu"));
        this.mainMenuButton.setIcon({
            texture: "ui",
            frame: "home_icon"
        });
        this.mainMenuButton.setCallback(() => {
            this.mainMenuButton.animHide();
            this.restartButton.animHide();
            this.closeItself();

            (flags.getBoolean("ads_after_level") ? ads.showFullscreen() : Promise.resolve())
                .catch(() => {})
                .finally(() => {
                    menus.open(MAIN_MENU_NAME);
                });
        });
    }

    private initRestartButton(): void {
        this.restartButton.setText(localization.get("restart"));
        this.restartButton.setIcon({
            texture: "ui",
            frame: "refresh"
        });
        this.restartButton.setCallback(() => {
            checkLifes().then(() => {
                this.closeItself();
                mainField.restart();
            })
            .catch(() => {
                
            });
        });
    }

    public active(): void {
        topPanel.switchToMainPanel();
        topPanel.hideExtra();
    }

    public resize(): void {
        super.resize();
        this.resizeBack();
        this.resizeTitle();
        this.resizeHeart();
        this.resizeButtons();
    }

    private resizeBack(): void {
        if(!this.back)return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            topPanelHeight: number = topPanel.getHeight();
        this.back?.setSize(fullWidth, fullHeight + topPanelHeight);
        this.back?.position.set(0, -topPanelHeight);
    }

    private resizeTitle(): void {
        this.title?.setSize(this.getWidth() * .8, this.getHeight() * .2);
        this.title?.position.set(this.getWidth() * .5, this.getHeight() * .1);
    }

    public resizeButtons(): void {
        super.resize();

        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            padding: number = stage.getMainPadding(),
            maxWidth: number = fullWidth - padding * 2,
            maxHeight: number = fullHeight - padding,
            buttonSizeRatio: number = 3,
            width: number = maxWidth * .49,
            height: number = width / buttonSizeRatio,
            y0: number = padding * .5,
            y: number = y0 + maxHeight - height * .7,
            xc: number = fullWidth * .5,
            dx: number = width * .51;

        this.mainMenuButton.setSize(width, height);
        this.mainMenuButton.position.set(xc + (this.canShowRestartButton() ? -dx : 0), y);

        this.restartButton.setSize(width, height);
        this.restartButton.position.set(xc + dx, y);
    }

    private resizeHeart(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight();
        this.heart?.setSize(Math.min(fullWidth * .7, fullHeight * .5));
        this.heart?.position.set(fullWidth * .5, fullHeight * .5);
    }

    public canShowRestartButton(): boolean {
        return lifesLogic.getLifesCount() > 0;
    }

    public open(): Promise<any> {
        super.open();
        this.title.setText(localization.get("level_$_failed").replace("$", String(mainField.getLevelNumber() + 1)));
        return this.animShow();
    }

    public async animShow(): Promise<any> {
        this.back.hide();
        this.title.hide();
        this.heart.hide();
        this.mainMenuButton.hide();
        this.restartButton.hide();

        await Promise.all([
            this.animShowBack(),
            this.animShowTitle()
        ]);

        await this.animShowHeart();

        this.resizeButtons();
        
        this.mainMenuButton.animShow();
        if(this.canShowRestartButton())this.restartButton.animShow();
    }

    public animShowBack(t: number = 500): Promise<any> {
        this.back.show();
        this.back.alpha = 0;
        const anim = Tween.get(this.back, animObj)
            .to({alpha: 1}, t);

        return packAnimToPromise(anim);
    }

    public animShowTitle(t: number = 500): Promise<any> {
        this.title.show();
        return animShowScale({object: this.title, time: t});
    }

    public animShowHeart(t: number = 500): Promise<any> {
        this.heart.show();
        return animShowScale({object: this.heart, time: t});
    }

    public close(): Promise<any> {
        return this.animHide()
            .then(() => super.close());
    }

    public animHide(): Promise<any> {
        return Promise.resolve();
    }
};