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
import { StepsCounter } from "../stepsCounter";
import { PlayButton } from "../../ui/buttons/PlayButton";
import { TextButton } from "../../ui/buttons/TextButton";
import { COINS_CURRENCY_TYPE, HEARTS_CURRENCY_TYPE, TypedCurrencyCounter } from "../../ui/TypedCurrencyCounter";
import { EXTRA_MOVES_BY_COINS, EXTRA_MOVES_BY_REWARD, EXTRA_MOVES_COINS_PRICE } from "../core/constants";
import { Button } from "../../ui/buttons/Button";
import { ads } from "../ads";
import { coins } from "../coins";
import adapter from "../../../adapter";

export const SWITCH_BLIDNESS_SETTINGS_EVENT_NAME: string = "switch_blidness_settings";

export class ContinueOfferWindow extends Menu {
    public isWindow: boolean = false;

    private backCover: UiGraphics = new UiGraphics(0x111111, .95);
    private wrap: Container = new Container();
    private animWrap: Container = new Container();
    private back: UiSprite = new UiSprite();

    private firstContainer: Container = new Container();
    private secondContainer: Container = new Container();

    private showedLastChance: boolean = false;

    private rewardButton: RewardButton | null = null;
    private buyButton: BuyButton | null = null;

    private callback?: (extraMoves: number) => void;

    public create(): Promise<any> {
        this.initPanel();
        return super.create();
    }

    private initPanel(): void {
        this.backCover.eventMode = "static";

        this.initBack();
        this.initTitle();
        this.initDescription();
        this.initStepsCounter();
        this.initHeart();
        this.initButtons();

        this.wrap.addChild(this.firstContainer, this.secondContainer);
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
        const title: UiText = new UiText(),
            secondTitle: UiText = new UiText();

        title.setSize(420, 70);
        secondTitle.setSize(420, 70);

        title.setMaxFontSize(70);
        secondTitle.setMaxFontSize(70);

        title.setText(localization.get("out_of_moves").toUpperCase());
        secondTitle.setText(localization.get("are_you_sure").toUpperCase());

        title.setStyle({
            stroke: 0x712323,
            strokeThickness: 4,
            fill: [0xFFFFFF, 0xE04444]
        });
        secondTitle.setStyle({
            stroke: 0x712323,
            strokeThickness: 4,
            fill: [0xFFFFFF, 0xE04444]
        });

        title.setAnchor(.5);
        secondTitle.setAnchor(.5);

        title.position.set(0, -260);
        secondTitle.position.set(0, -260);

        this.firstContainer.addChild(title);
        this.secondContainer.addChild(secondTitle);
    }

    private initDescription(): void {
        const description: UiFloatedText = new UiFloatedText(),
            secondDescription: UiFloatedText = new UiFloatedText();
        description.setSize(420, 100);
        secondDescription.setSize(420, 100);

        description.setText(localization.get("add_extra_moves").toUpperCase());
        secondDescription.setText(localization.get("you_will_lose_1_life").toUpperCase());

        description.setStyle({
            stroke: 0,
            strokeThickness: 4,
            align: "center",
            fontSize: 18
        });
        secondDescription.setStyle({
            stroke: 0,
            strokeThickness: 4,
            align: "center",
            fontSize: 18
        });

        description.setAnchor(.5, 0);
        secondDescription.setAnchor(.5, 0);

        description.position.set(0, -200);
        secondDescription.position.set(0, 70);

        this.firstContainer.addChild(description);
        this.secondContainer.addChild(secondDescription);
    }

    private initStepsCounter(): void {
        const stepsCounter: StepsCounter = new StepsCounter(),
            R: number = 200;
        stepsCounter.setSize(R);
        this.firstContainer.addChild(stepsCounter);
        stepsCounter.position.set(R * -.5, -105);
        stepsCounter.set(0);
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
        this.secondContainer.addChild(heart);
    }

    private initButtons(): void {
        const rewardButton: RewardButton = new RewardButton(),
            buyButton: BuyButton = new BuyButton(),
            failButton: FailButton = new FailButton(),
            width: number = 250,
            height: number = width * .27,
            y: number = 170,
            y1: number = y + height + 15,
            dx: number = width * .5;

        rewardButton.position.set(-dx, y);
        rewardButton.setSize(width, height);
        rewardButton.setCallback(() => {
            ads.showReward()
                .then(() => {
                    this.closeItself();
                    this.callCallback(EXTRA_MOVES_BY_REWARD);
                })
                .catch(() => {
                    this.closeItself();
                    this.callCallback(0);
                });
        });

        buyButton.position.set(dx, y);
        buyButton.setSize(width, height);
        buyButton.setCallback(() => {
            if(!coins.has(EXTRA_MOVES_COINS_PRICE))return;

            coins.subtract(EXTRA_MOVES_COINS_PRICE);
            storage.save();

            this.closeItself();
            this.callCallback(EXTRA_MOVES_BY_COINS);
        });

        failButton.setSize(width * .7, height * .5);
        failButton.position.set(0, y1);
        failButton.setCallback(this.failButtonCallback.bind(this));

        this.wrap.addChild(rewardButton, buyButton, failButton);

        this.rewardButton = rewardButton;
        this.buyButton = buyButton;
    }

    private updateButtons(): void {
        if(!this.rewardButton || !this.buyButton)return;
        const dx: number = 125;
        this.rewardButton.visible = adapter.advertising.isRewardedAvailableNow();
        this.buyButton.position.x = this.rewardButton.visible ? dx : 0;
    }

    private failButtonCallback(): void {
        if(this.showedLastChance) {
            this.closeItself();
            this.callCallback();
            return;
        }
        this.showLastChance();
    }

    private showLastChance(): void {
        this.showedLastChance = true;
        this.firstContainer.visible = false;
        this.secondContainer.visible = true;
    }

    private showFirstContainer(): void {
        this.showedLastChance = false;
        this.firstContainer.visible = true;
        this.secondContainer.visible = false;
    }

    private callCallback(extraMoves: number = 0): void {
        const callback: ((extraMoves: number) => void) | undefined = this.callback;
        if(!callback)return;
        this.callback = undefined;
        callback(extraMoves);
    }

    public open(callback?: (extraMoves: number) => void): Promise<any> {
        if(callback)this.callback = callback;
        this.showFirstContainer();
        this.updateButtons();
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

class RewardButton extends Button {
    constructor() {
        super();
        this.initData();
    }

    private initData(): void {
        this.setIcon({
            texture: "ui",
            frame: "rewarded"
        });
        this.back.setAnchor(.5, .455);
        this.setText("+" + EXTRA_MOVES_BY_REWARD + " " + localization.get("moves"));
        this.setTexture("ui", "button_special");
    }
};

class BuyButton extends PlayButton {
    private price: TypedCurrencyCounter = new TypedCurrencyCounter();

    constructor() {
        super();
        this.initData();
    }

    private initData(): void {
        this.setText("+" + EXTRA_MOVES_BY_COINS + " " + localization.get("moves"));
        this.price.set({
            type: COINS_CURRENCY_TYPE,
            count: EXTRA_MOVES_COINS_PRICE
        });

        this.price.left();

        this.wrap.addChild(this.price);
        this.resizeContext();
    }

    protected resizeContext(): void {
        if(!this.price)return;
        
        const contextWidth: number = this.back.width * this.maxContextSizeFactor.w,
            contextHeight: number = this.back.height * this.maxContextSizeFactor.h;

        this.text.setSize(contextWidth, contextHeight * .4);
        this.text.position.set(0, -.3 * contextHeight);

        this.price.setSize(contextWidth, contextHeight * .55);
        this.price.position.set(0, .2 * contextHeight);
    }
};

class FailButton extends TextButton {
    constructor() {
        super();
        this.setText(localization.get("let_it_go"));
        this.text.setStyle({
            fill: 0x1B6F7D
        });
    }
};