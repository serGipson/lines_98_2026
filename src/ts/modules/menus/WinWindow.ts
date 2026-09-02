import adapter from "../../../adapter";
import { animObj, animShowScale, Ease, packAnimToPromise, Tween } from "../../animation";
import { SECOND } from "../../constants";
import UiGraphics from "../../ui/adaptive/UiGraphics";
import UiText from "../../ui/adaptive/UiText";
import { PlayButton } from "../../ui/buttons/PlayButton";
import { X2Button } from "../../ui/buttons/X2Button";
import { PileOfCoins } from "../../ui/PileOfCoins";
import { Ribbon } from "../../ui/Ribbon";
import { ads } from "../ads";
import { coins } from "../coins";
import { COINS_PER_LEVEL } from "../core/constants";
import { flags } from "../flags";
import { leftPanel } from "../leftPanel";
import { loader } from "../loader";
import { localization } from "../localization";
import { mechanics, PIGGY_MECHANIC_KEY } from "../mechanics";
import { PART_TYPE_IMAGE, particles } from "../particles";
import { sound } from "../sound";
import { stage } from "../stage";
import { storage } from "../storages/storage";
import { topPanel } from "../topPanel";
import { Menu } from "./Menu";
import { MAIN_MENU_NAME, menus } from "./menus";
import { PIGGY_CAPACITY_FOR_LEVEL } from "./piggy/PiggyWidow";

export class WinWindow extends Menu {
    public isWindow: boolean = true;

    private back: UiGraphics = new UiGraphics(0, .9);
    private ribbon: Ribbon = new Ribbon();
    private text: UiText = new UiText();
    private coins: PileOfCoins = new PileOfCoins();

    private continueButton: PlayButton = new PlayButton();
    private x2Button: X2Button = new X2Button();

    protected async create(): Promise<any> {
        await loader.loadResourcesPackage("first");
        super.create();

        this.back.eventMode = "dynamic";

        this.initContinueButton();
        this.initX2Button();
        this.initCoins();

        this.text.setAnchor(.5);

        this.addChild(this.back, this.text, this.ribbon, this.coins, this.x2Button, this.continueButton);
        return Promise.resolve();
    }

    public active(): void {
        topPanel.switchToMainPanel();
        topPanel.hideExtra();
    }

    private initContinueButton(): void {
        this.continueButton.setText(localization.get("continue"));
        this.continueButton.setCallback(() => {
            this.continueButton.animHide();
            this.x2Button.animHide();
            this.closeItself();
            
            (flags.getBoolean("ads_after_level") ? ads.showFullscreen() : Promise.resolve())
                .catch(() => {})
                .finally(() => {
                    menus.open(MAIN_MENU_NAME);
                    mechanics.checkAndNotify();
                });
        });
    }

    private initX2Button(): void {
        const coinsCount: number = COINS_PER_LEVEL;

        this.x2Button.setCallback(() => {
            this.x2Button.animHide();

            ads.showReward()
                .then(() => {
                    coins.add(coinsCount);
                    storage.save();

                    this.animX2(coinsCount * 2);
                })
                .catch(() => {
                    
                })
                .finally(() => {
                    this.x2Button.hide();
                    this.resize();
                });
        });
    }

    private animX2(coins: number): void {
        Tween.get(this.coins.scale, animObj)
            .to({x: .8, y: 1.2}, SECOND * .15, Ease.quadOut)
            .call(() => {
                sound.play({
                    key: "bonus",
                    volume: 1
                });

                this.coins.set(coins);

                particles.anim({
                    y: -70,
                    self: this.coins,
                    count: 20,
                    radius: { min: 0, max: 50 },
                    size: 60,
                    type: PART_TYPE_IMAGE,
                    texture: "ui",
                    frame: "coin",
                    time: { min: SECOND, max: SECOND * 2},
                    speed: { min: 200, max: 500},
                    slowdown: 1.5,
                    gravity: 400,
                    alpha: 1,
                    end: {
                        alpha: 1,
                        size: 0
                    }
                });
            })
            .to({x: 1, y: 1}, SECOND * .7, Ease.elasticOut);
    }

    private initCoins(): void {
        this.coins.set(0);
    }

    public resize(): void {
        super.resize();
        this.resizeBack();
        this.resizeRibbon();
        this.resizeText();
        this.resizeCoins();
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

    private resizeText(): void {
        const width: number = this.getWidth() * .8,
            height: number = Math.min(width * .07, this.getHeight() * .1);
        this.text?.setSize(width, height);
        this.text?.position.set(this.getWidth() * .5, this.getHeight() * .2);
    }

    private resizeRibbon(): void {
        this.ribbon?.setSize(this.getWidth() * .8, this.getHeight() * .2);
        this.ribbon?.position.set(this.getWidth() * .5, this.getHeight() * .1);
    }

    public resizeButtons(): void {
        super.resize();

        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            padding: number = stage.getMainPadding(),
            maxWidth: number = fullWidth - padding * 2,
            maxHeight: number = fullHeight - padding,
            buttonSizeRatio: number = 2.7,
            playButtonHeightArea: number = Math.min(maxHeight * .16, maxWidth * .65 / buttonSizeRatio, 200),
            playButtonHeight: number = playButtonHeightArea * .7,
            playButtonWidth: number = playButtonHeight * buttonSizeRatio,
            y0: number = padding * .5,
            xc: number = fullWidth * .5;

        this.continueButton.setSize(playButtonWidth * .9, playButtonHeight);
        this.continueButton.position.set(xc + (this.x2Button.visible ? playButtonWidth * -.535 : 0), y0 + maxHeight - playButtonHeightArea * .47);

        this.x2Button.setSize(playButtonWidth * .9, playButtonHeight);
        this.x2Button.position.set(xc + playButtonWidth * .465, y0 + maxHeight - playButtonHeightArea * .47);
    }

    private resizeCoins(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            height: number = Math.min(fullHeight * .4),
            width: number = fullWidth - stage.getMainPadding() * 2;
        this.coins?.setSize(width, height);
        this.coins?.position.set(fullWidth * .5, fullHeight * .5);
    }

    public open(level: number = 0): Promise<any> {
        super.open();
        this.coins.set(COINS_PER_LEVEL);
        this.text.setText(localization.get("level_$_completed").replace("$", String(level)));
        return this.animShow();
    }

    private canShowX2Button(): boolean {
        return adapter.advertising.isRewardedAvailableNow();
    }

    public async animShow(): Promise<any> {
        this.back.hide();
        this.ribbon.hide();
        this.text.hide();
        this.coins.hide();
        this.continueButton.hide();
        this.x2Button.hide();

        await Promise.all([
            this.animShowBack(),
            this.animShowRibbon()
        ]);

        await this.animShowText();
        await this.animShowCoins();
        if(mechanics.isAvailable(PIGGY_MECHANIC_KEY))await leftPanel.animPutCoins(PIGGY_CAPACITY_FOR_LEVEL);
        
        this.continueButton.animShow();

        if(this.canShowX2Button())this.x2Button.animShow();

        this.resizeButtons();
    }

    public animShowBack(t: number = 500): Promise<any> {
        this.back.show();
        this.back.alpha = 0;
        const anim = Tween.get(this.back, animObj)
            .to({alpha: 1}, t);

        return packAnimToPromise(anim);
    }

    public animShowText(t: number = 500): Promise<any> {
        this.text.show();
        return animShowScale({object: this.text, time: t});
    }

    public animShowRibbon(t: number = 500): Promise<any> {
        this.ribbon.show();
        return animShowScale({object: this.ribbon, time: t});
    }

    public animShowCoins(t: number = 500): Promise<any> {
        this.coins.show();
        return animShowScale({object: this.coins, time: t});
    }

    public close(): Promise<any> {
        return this.animHide()
            .then(() => super.close());
    }

    public animHide(): Promise<any> {
        return Promise.resolve();
    }
};