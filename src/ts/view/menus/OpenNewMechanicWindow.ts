import { Container } from "pixi.js";
import { animHideAlpha, animHideScale, animObj, animShowAlpha, animShowScale, Ease, Tween } from "../../animation";
import UiContainer from "../ui/adaptive/UiContainer";
import UiGraphics from "../ui/adaptive/UiGraphics";
import UiText from "../ui/adaptive/UiText";
import { loader } from "../../logic/loader";
import { localization } from "../../logic/localization";
import { sound } from "../audio/sound";
import { Menu } from "./Menu";
import UiSprite from "../ui/adaptive/UiSprite";
import UiFloatedText from "../ui/adaptive/UiFloatedText";
import Light from "../ui/Light";
import { ImageData, Size } from "../../interfaces";
import { colors, TEXT_COLOR } from "../colors";
import { SECOND } from "../../constants";
import { coinsPanel } from "../coinsPanel";
import { ACHIVES_MECHANIC_KEY, AUTO_COLLECT_MECHANIC_KEY, EXTRA_BUBBLES_MECHANIC_KEY, LEADERBOARD_MECHANIC_KEY, PIGGY_MECHANIC_KEY, SHOP_MECHANIC_KEY, TIPS_MECHANIC_KEY } from "../../logic/mechanics";
import { PlayButton } from "../ui/buttons/PlayButton";

export interface BonusData {
    image: ImageData;
};

export class OpenNewMechanicWindow extends Menu {
    public isWindow: boolean = true;
    private back: UiGraphics = new UiGraphics(0x111111, .95);
    private btn: PlayButton = new PlayButton();

    private title: UiText = new UiText();
    private bonus: Bonus = new Bonus();
    private callback: any = null;

    public create(): Promise<any> {
        return loader.loadResources(["lights", "ui"])
            .then(() => {
                this.back.eventMode = "dynamic";
                this.bonus = new Bonus();
                this.initTitle();
                this.addChild(this.back, this.bonus, this.title, this.btn);
                this.btn.setText(localization.get("receive"));
                this.btn.setCallback(() => {
                    this.closeItself();
                });
                return super.create();
            });
    }

    private initTitle(): void {
        this.title.setAnchor(.5);
        this.title.setStyle({fill: 0xffffff});
        this.title.setText(localization.get("you_opened_new_bonus"));
    }

    public open(bonus: string = EXTRA_BUBBLES_MECHANIC_KEY, callback?: any): Promise<any> {
        this.callback = callback;
        this.bonus.setBonus(bonus);
        super.open();
        return this.animOpen();
    }

    private animOpen(): Promise<any> {
        this.btn.scale.set(0);
        this.title.alpha = 1;
        this.title.visible = true;
        this.bonus.imidiateHide();
        return Promise.all([
                animShowScale({object: this.title, time: 500}),
                animShowAlpha({object: this.back, time: 500})
            ])
            .then(() => {
                sound.play({
                    key: "progress"
                });
                return this.bonus.show();
            })
            .then(() => animShowScale({object: this.btn, time: 500}));
    }

    public close(): Promise<any> {
        coinsPanel.update();
        return this.animClose()
            .then(() => {
                if(this.callback)this.callback();
                this.callback = null;
                super.close();
            });
    }

    private animClose(): Promise<any> {
        return Promise.all([
            animHideAlpha({object: this.title, time: 300}),
            animHideAlpha({object: this.back, time: 300}),
            animHideScale({object: this.btn, time: 300}),
            this.bonus.hide()
        ]);
    }

    public resize(): void {
        super.resize();

        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            btnWidth: number = Math.min(250, fullWidth * .5, fullHeight * .5);
        this.btn.setSize(btnWidth, btnWidth * .3);
        this.btn.position.set(fullWidth * .5, fullHeight - btnWidth * .5);

        this.back.setSize(fullWidth, fullHeight);

        this.resizeTitle();
        this.resizeBonus();
    }

    private resizeTitle(): void {
        if(!this.title)return;
        this.title.setSize(this.getWidth() * .8, this.getHeight() * .2);
        this.title.position.set(this.getWidth() * .5, this.getHeight() * .1);
    }

    private resizeBonus(): void {
        if(!this.bonus)return;
        this.bonus.setSize(this.getWidth() * .8, this.getHeight() * .5);
        this.bonus.position.set(this.getWidth() * .5, this.getHeight() * .5);
    }
};

const MACHANIS_IMAGES: Record<string, ImageData> = {
    [EXTRA_BUBBLES_MECHANIC_KEY]: {
        texture: "ui",
        frame: "plus_booster"
    },
    [TIPS_MECHANIC_KEY]: {
        texture: "ui",
        frame: "telescope_booster"
    },
    [AUTO_COLLECT_MECHANIC_KEY]: {
        texture: "ui",
        frame: "magnet_booster"
    },
    [ACHIVES_MECHANIC_KEY]: {
        texture: "ui",
        frame: "star"
    },
    [LEADERBOARD_MECHANIC_KEY]: {
        texture: "ui",
        frame: "goblet"
    },
    [SHOP_MECHANIC_KEY]: {
        texture: "ui",
        frame: "shop_icon"
    },
    [PIGGY_MECHANIC_KEY]: {
        texture: "ui",
        frame: "pig"
    }
};

class Bonus extends UiContainer {
    private wrap: Container = new Container();
    private image: UiSprite = new UiSprite();
    private title: UiText = new UiText();
    private description: UiFloatedText = new UiFloatedText();
    private light: Light = new Light();

    private realSize: Size = {
        width: 500,
        height: 600
    };

    constructor() {
        super();
        this.init();
    }

    public setBonus(bonus: string): void {
        const bonusData = MACHANIS_IMAGES[bonus];
        this.image.setTexture(bonusData?.texture, bonusData?.frame);
        this.title.setText(localization.get(`mechanic_${bonus}_name`).toUpperCase());
        this.description.setText(localization.get(`mechanic_${bonus}_description`));
    }

    private init(): void {
        this.initLight();
        this.initImage();
        this.initTitle();
        this.initDescription();
        this.wrap.addChild(this.light, this.image, this.title, this.description);
        this.addChild(this.wrap);
    }

    private initLight(): void {
        this.light.setAnchor(.5);
        this.light.setTexture("lights", "m");
        this.light.setSize(300);
    }

    private initImage(): void {
        this.image.setAnchor(.5);
        this.image.setSize(150);
    }

    private initTitle(): void {
        this.title.setAnchor(.5, 1);
        this.title.setSize(450, 60);
        this.title.position.set(0, -120);
        this.title.setStyle({
            fill: 0xffffff,
            stroke: colors.get(TEXT_COLOR),
            strokeThickness: 8
        });
    }

    private initDescription(): void {
        this.description.setAnchor(.5, 0);
        this.description.setSize(450, 150);
        this.description.position.set(0, 150);
        this.description.setStyle({
            fill: 0xcccccc,
            align: "center",
            fontSize: 30
        });
    }

    public show(): Promise<any> {
        this.visible = true;
        this.title.alpha = 0;
        this.description.alpha = 0;
        this.light.show();
        return this.scaleAnim({ start: 0, end: 1 })
            .then(() => {
                animShowAlpha({object: this.title, time: 500});
                animShowAlpha({object: this.description, time: 500, wait: 250});
            });
    }

    public hide(): Promise<any> {
        this.light.hide();
        return this.scaleAnim({ start: 1, end: 0, func: Ease.backIn, time: SECOND * .3 })
            .then(() => {
                this.visible = false;
            });
    }

    public imidiateHide(): void {
        this.visible = false;
    }

    private scaleAnim({ start, end = 1, time = SECOND * .7, func = Ease.backOut }): Promise<any> {
        return new Promise((resolve: any) => {
            if(start !== undefined)this.scale.set(start);

            Tween.get(this.scale, animObj)
                .to({ x: end, y: end }, time, func)
                .call(resolve);
        });
    }

    public resize(): void {
        if(!this.wrap)return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight();
        this.wrap.scale.set(Math.min(fullWidth / this.realSize.width, fullHeight / this.realSize.height));
    }
};