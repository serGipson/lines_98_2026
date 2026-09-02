import { Container, Texture } from "pixi.js-legacy";
import { DID_USE_FREE_LIFES_STORAGE_KEY, storage } from "../storages/storage";
import UiText from "../../ui/adaptive/UiText";
import { localization } from "../localization";
import { Menu } from "./Menu";
import UiGraphics from "../../ui/adaptive/UiGraphics";
import { stage } from "../stage";
import { animHideAlpha, animHideScale, animShowAlpha, animShowScale, Tween } from "../../animation";
import UiSprite, { NONE_FIT_TYPE } from "../../ui/adaptive/UiSprite";
import { topPanel } from "../topPanel";
import { PlayButton } from "../../ui/buttons/PlayButton";
import { COINS_CURRENCY_TYPE, HEARTS_CURRENCY_TYPE, TypedCurrencyCounter } from "../../ui/TypedCurrencyCounter";
import { FIRST_FREE_LIFES_COUNT, LIFES_COUNT_FOR_COINS, LIFES_COUNT_FOR_REWARD, LIFES_FOR_COINS_PRICE } from "../core/constants";
import { Button } from "../../ui/buttons/Button";
import { ads } from "../ads";
import { coins } from "../coins";
import { SpriteButton } from "../../ui/buttons/SpriteButton";
import UiContainer from "../../ui/adaptive/UiContainer";
import { lifesLogic, MAX_LIFES_COUNT } from "../lifesLogic";
import { loader } from "../loader";
import { PI, SECOND } from "../../constants";
import { Timer } from "../Timer";
import { UiTimer } from "../../ui/UiTimer";
import UiFloatedText from "../../ui/adaptive/UiFloatedText";
import { coverContainer } from "../coverContainer";
import { setPromisesTimer } from "../../helpingFunctiouns";
import { animShakeBubble } from "../core/VisualBubble";
import { PART_TYPE_IMAGE, particles } from "../particles";
import { Ripple, RIPPLE_BUILDER_CLASS_NAME } from "../../ui/Ripple";
import { pixiBuilder } from "../pixiBuilder";
import { playPopSound } from "../popSound";
import { heartsPanel } from "../heartsPanel";
import adapter from "../../../adapter";

export const SWITCH_BLIDNESS_SETTINGS_EVENT_NAME: string = "switch_blidness_settings";

export class BuyLifesOfferWindow extends Menu {
    public isWindow: boolean = false;

    private backCover: UiGraphics = new UiGraphics(0x111111, .95);
    private wrap: Container = new Container();
    private animWrap: Container = new Container();
    private back: UiSprite = new UiSprite();

    private freeContainer: Container = new Container();
    private buyContainer: Container = new Container();

    private rewardButton: RewardButton | null = null;
    private buyButton: BuyButton | null = null;

    private lifes: Lifes = new Lifes();

    private callback?: (result: boolean) => void;

    public create(): Promise<any> {
        this.initPanel();
        return super.create();
    }

    private initPanel(): void {
        this.backCover.eventMode = "static";

        this.initBack();
        this.initTitle();
        this.initLifes();
        this.initButtons();

        this.wrap.addChild(this.freeContainer, this.buyContainer);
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

        title.setText(localization.get("lifes").toUpperCase());

        title.setStyle({
            stroke: 0x712323,
            strokeThickness: 4,
            fill: [0xFFFFFF, 0xE04444]
        });

        title.setAnchor(.5);

        title.position.set(0, -260);

        this.wrap.addChild(title);
    }

    private initLifes(): void {
        this.lifes.position.set(0);
        this.lifes.setSize(400);
        this.wrap.addChild(this.lifes);
    }

    private initButtons(): void {
        const rewardButton: RewardButton = new RewardButton(),
            buyButton: BuyButton = new BuyButton(),
            freeButton: FreeButton = new FreeButton(),
            closeButton: SpriteButton = new SpriteButton(),
            width: number = 250,
            height: number = width * .27,
            y: number = 232,
            dx: number = width * .5;

        freeButton.position.set(0, y);
        freeButton.setSize(width, height);
        freeButton.setCallback(() => {
            storage.set(DID_USE_FREE_LIFES_STORAGE_KEY, true);
            lifesLogic.addLifes(FIRST_FREE_LIFES_COUNT);
            this.callCallback(FIRST_FREE_LIFES_COUNT);
        });

        rewardButton.position.set(-dx, y);
        rewardButton.setSize(width * .93, height);
        rewardButton.setCallback(() => {
            ads.showReward()
                .then(() => {
                    lifesLogic.addLifes(LIFES_COUNT_FOR_REWARD);
                    this.callCallback(LIFES_COUNT_FOR_REWARD);
                })
                .catch(() => {
                    
                });
        });

        buyButton.position.set(dx, y);
        buyButton.setSize(width, height);
        buyButton.setCallback(() => {
            if(!coins.has(LIFES_FOR_COINS_PRICE))return;
            coins.subtract(LIFES_FOR_COINS_PRICE);
            lifesLogic.addLifes(LIFES_COUNT_FOR_COINS);
            this.callCallback(LIFES_COUNT_FOR_COINS);
        });

        closeButton.setSize(65);
        closeButton.position.set(205, -262);
        closeButton.setSprite({
            texture: "ui",
            frame: "close"
        });
        closeButton.setCallback(() => {
            this.callCallback(0);
        });

        this.freeContainer.addChild(freeButton);
        this.buyContainer.addChild(buyButton, rewardButton);
        this.wrap.addChild(closeButton);

        this.rewardButton = rewardButton;
        this.buyButton = buyButton;
    }

    private updateButtons(): void {
        if(!this.rewardButton || !this.buyButton)return;
        const dx: number = 125;
        this.rewardButton.visible = adapter.advertising.isRewardedAvailableNow();
        this.buyButton.position.x = this.rewardButton.visible ? dx : 0;
    }

    private showBuyContainer(): void {
        this.freeContainer.visible = false;
        this.buyContainer.visible = true;
    }

    private showFreeContainer(): void {
        this.freeContainer.visible = true;
        this.buyContainer.visible = false;
    }

    private async callCallback(heartsCount: number = 0): Promise<void> {
        const callback: ((result: boolean) => void) | undefined = this.callback;
        this.callback = undefined;

        if(heartsCount > 0) {
            coverContainer.show();

            heartsPanel.update();

            await this.lifes.animAddLifes(heartsCount);

            await setPromisesTimer(SECOND);

            coverContainer.hide();
        }

        await this.closeItself();

        callback?.(!!heartsCount);
    }

    public open(callback?: (result: boolean) => void): Promise<any> {
        if(callback)this.callback = callback;
        this.showContent();

        const showPromise: Promise<any> = Promise.all([
            animShowScale({object: this.animWrap}),
            animShowAlpha({object: this.backCover})
        ]);

        
        Promise.all([showPromise, this.lifes.start()])
            .then(() => {
                this.callCallback(1);
            })
            .catch(() => {
                
            });

        return showPromise;
    }

    private showContent(): void {
        this.lifes.show();

        if(storage.get(DID_USE_FREE_LIFES_STORAGE_KEY)) {
            this.showBuyContainer();
        } else {
            this.showFreeContainer();
        }

        this.updateButtons();
    }

    public close(): Promise<any> {
        this.lifes.stop();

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
    private hearts: TypedCurrencyCounter = new TypedCurrencyCounter();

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
        this.setText("     ");
        this.setTexture("ui", "button_special");

        this.hearts.set({
            type: HEARTS_CURRENCY_TYPE,
            count: LIFES_COUNT_FOR_REWARD
        });
        this.hearts.setPrefix("+");
        this.wrap.addChild(this.hearts);

        this.resizeContext();
    }

    public resizeContext(): void {
        super.resizeContext();
        this.resizeHearts();
    }

    private resizeHearts(): void {
        if(!this.hearts)return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            width: number = fullWidth * .5,
            height: number = fullHeight * .5,
            x: number = fullWidth * -.11;

        this.hearts.setSize(width, height);
        this.hearts.position.set(x, 0);
    }
};

class BuyButton extends PlayButton {
    private price: TypedCurrencyCounter = new TypedCurrencyCounter();
    private hearts: TypedCurrencyCounter = new TypedCurrencyCounter();

    constructor() {
        super();
        this.initData();
    }

    private initData(): void {
        this.price.set({
            type: COINS_CURRENCY_TYPE,
            count: LIFES_FOR_COINS_PRICE
        });

        this.price.left();
        this.price.setAnchor(1, .5);

        this.hearts.set({
            type: HEARTS_CURRENCY_TYPE,
            count: LIFES_COUNT_FOR_COINS
        });
        this.hearts.setPrefix("+");
        this.wrap.addChild(this.hearts);

        this.wrap.addChild(this.price);
        this.resizeContext();
    }

    protected resizeContext(): void {
        if(!this.price)return;
        
        const contextWidth: number = this.back.width * this.maxContextSizeFactor.w,
            contextHeight: number = this.back.height * this.maxContextSizeFactor.h;

        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            width: number = fullWidth * .5,
            height: number = fullHeight * .55,
            x: number = fullWidth * -.19;

        this.price.setSize(contextWidth * .7, contextHeight * .7);
        this.price.position.set(fullWidth * .35, 0);

        this.hearts.setSize(width, height);
        this.hearts.position.set(x, 0);
    }
};

class FreeButton extends PlayButton {
    constructor() {
        super();
        this.initData();
    }

    private initData(): void {
        this.setText(localization.get("free"));
    }
};

class Lifes extends UiContainer {
    private circle: HeartsCircle = new HeartsCircle();
    private timer: TimeToNextLife = new TimeToNextLife();

    constructor() {
        super();
        this.initData();
    }

    public show(): void {
        this.circle.show();
        this.timer.show();
    }

    public animAddLifes(count: number = 1): Promise<any> {
        this.timer.hide();
        return this.circle.animAddLifes(count);
    }

    public start(): Promise<any> {
        return this.timer.start();
    }

    public stop(): void {
        this.timer.stop();
    }

    private initData(): void {
        this.addChild(this.circle, this.timer);
    }

    public resize(): void {
        if(!this.circle)return;

        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            diameter: number = Math.min(fullWidth, fullHeight);

        this.circle.setSize(diameter);
        this.timer.setSize(diameter * .3);
    }
};

class TimeToNextLife extends UiContainer {
    private timer: Timer = new Timer();
    private textTimer: UiTimer = new UiTimer();
    private text: UiFloatedText = new UiFloatedText();

    constructor() {
        super();
        this.init();
    }

    public show(): void {
        this.visible = true;
        this.alpha = 1;
    }

    public hide(): void {
        Tween.get(this)
            .to({ alpha: 0 }, SECOND * .5)
            .call(() => {
                this.visible = false;
            });
    }

    public start(): Promise<any> {
        return this.timer.start(this.getTimeToNextHeart(), (time: number) => {
            this.textTimer.set(time);
        });
    }

    public stop(): void {
        this.timer.stop();
        this.textTimer.set(0);
    }

    private init(): void {
        this.text.setStyle({
            align: "center",
            fill: 0x168799
        });

        loader.loadResourcesPackage(["first"])
            .then(() => {
                this.text.setText(localization.get("next_life_in"));
            });

        this.addChild(this.textTimer, this.text);
    }

    public resize(): void {
        if(!this.textTimer)return;
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight();

        this.text.setSize(fullWidth, fullHeight * .55);
        this.text.position.set(0, -.17 * fullHeight);

        this.textTimer.setSize(fullWidth, fullHeight * .25);
        this.textTimer.position.set(0, .2 * fullHeight);
    }

    private getTimeToNextHeart(): number {
        if(lifesLogic.getLifesCount())return 0;
        return lifesLogic.getTimeToRestoreLife();
    }
};

class HeartsCircle extends UiContainer {
    private hearts: Array<Heart> = [];

    constructor() {
        super();
        this.generateHearts();
    }

    public show(): void {
        this.hearts.forEach((heart: Heart) => {
            heart.unactive();
        });
    }

    public animAddLifes(count: number = 1): Promise<any> {
        if(count <= 0)return Promise.resolve();
        return Promise.all(this.hearts.slice(0, count).map((heart: Heart, index: number) => {
            return setPromisesTimer(index * SECOND * .3)
                .then(() => heart.animActive());
        }));
    }

    private generateHearts(): void {
        for(let i: number = 0; i < MAX_LIFES_COUNT; i++) {
            const heart: Heart = new Heart();
            this.hearts.push(heart);
            this.addChild(heart);
        }
    }

    public resize(): void {
        this.layout();
    }

    private layout(): void {
        if(!this.hearts)return;

        const count: number = this.hearts.length,
            L0: number = -PI * .5,
            dL: number = PI * 2 / count,
            fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            fullRadius: number = Math.min(fullWidth, fullHeight) * .5,
            heartRadius: number = fullRadius * .55,
            centerRadius: number = fullRadius - heartRadius * .5;

        this.hearts.forEach((heart: Heart, index: number) => {
            const L: number = L0 + dL * index;
            heart.setSize(heartRadius);
            heart.position.set(centerRadius * Math.cos(L), centerRadius * Math.sin(L));
        });
    }
};

class Heart extends UiContainer {
    private sprite: UiSprite = new UiSprite();
    private status: boolean = false;

    constructor() {
        super();
        this.initSprite();
    }

    public animActive(): void {
        this.active();
        animShakeBubble(this);
        this.animParts();

        playPopSound();
    }

    private animParts(): void {
        particles.anim({
            self: this,
            count: 10,
            size: 50,
            type: PART_TYPE_IMAGE,
            time: { min: SECOND * .7, max: SECOND * 1 },
            speed: { min: 200, max: 500 },
            texture: "ui",
            frame: "heart",
            alpha: 1,
            slowdown: 2,
            gravity: 200,
            end: { alpha: 1, size: 0 }
        });

        const ripple: Ripple = pixiBuilder.get(RIPPLE_BUILDER_CLASS_NAME);

        ripple.start({
                color: 0xFB6752,
                radius: this.getWidth(),
                time: SECOND * .5,
                startRadius: this.getWidth() * .25
            })
            .then(() => {
                pixiBuilder.put(ripple);
            });
        this.addChild(ripple);
    }

    public getStatus(): boolean {
        return this.status;
    }

    public active(): void {
        if(this.getStatus())return;
        this.setStatus(true);
    }

    public unactive(): void {
        if(!this.getStatus())return;
        this.setStatus(false);
    }

    private setStatus(status: boolean): void {
        this.status = status;
        this.updateSprite();
    }

    private async initSprite(): Promise<void> {
        await loader.loadResources(["ui"]);
        this.sprite.setAnchor(.5);
        this.sprite.setTexture("ui", "heart");
        this.updateSprite();
        this.addChild(this.sprite);
    }

    public resize(): void {
        this.sprite?.setSize(this.getWidth(), this.getHeight());
    }

    private updateSprite(): void {
        this.sprite.setTexture("ui", "heart" + (this.getStatus() ? "" : "_bw"));
    }
};