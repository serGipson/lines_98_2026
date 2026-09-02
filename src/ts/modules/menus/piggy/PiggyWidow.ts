import { Container, Graphics, Sprite, Texture } from "pixi.js-legacy";
import adapter from "../../../../adapter";
import { Menu } from "../Menu";
import { stage } from "../../stage";
import { PIGGY_STORAGE_KEY, storage } from "../../storages/storage";
import UiText from "../../../ui/adaptive/UiText";
import { TypedCurrencyCounter } from "../../../ui/TypedCurrencyCounter";
import { SaturationFilter } from "../../../ui/SaturationFilter";
import UiFloatedText from "../../../ui/adaptive/UiFloatedText";
import { loader } from "../../loader";
import { localization } from "../../localization";
import { Point } from "../../../interfaces";
import { shop } from "../../shop/shop";
import { PIGGY_ITEM_ID } from "../../shop/shop_items";
import { Button } from "../../../ui/buttons/Button";
import { animObj, Ease, Tween } from "../../../animation";
import { PI, SECOND } from "../../../constants";
import { events } from "../../events";
import { coverContainer } from "../../coverContainer";
import { WorldTransform, PIXI_GRAPHICS, PIXI_SPRITE, pixiBuilder } from "../../pixiBuilder";
import { sound } from "../../sound";
import { PART_TYPE_RECT, PART_TYPE_TRIANGLE, particles } from "../../particles";
import { ads } from "../../ads";
import { topPanel } from "../../topPanel";
import { coinsPanel } from "../../coinsPanel";
import UiGraphics from "../../../ui/adaptive/UiGraphics";
import { SpriteButton } from "../../../ui/buttons/SpriteButton";
import { getBetween } from "../../../helpingFunctiouns";

export const PIGGY_UPDATE_EVENT: string = "piggy_update";

export const PIGGY_MAX_CAPACITY: number = 3000;
export const PIGGY_MIN_CAPACITY: number = 300;
export const PIGGY_CAPACITY_FOR_REWARD: number = 300;
export const PIGGY_CAPACITY_STEP: number = 60;
export const PIGGY_CAPACITY_FOR_LEVEL: number = 100;

export function addPiggyCoins(coins: number = PIGGY_CAPACITY_FOR_LEVEL): void {
    storage.set(PIGGY_STORAGE_KEY, getBetween(storage.get(PIGGY_STORAGE_KEY) + coins, 0, PIGGY_MAX_CAPACITY));
};

export class PiggyWindow extends Menu {
    public isWindow: boolean = true;
    private wrap: Container = new Container();
    private content: Container = new Container();
    private back: Sprite = new Sprite();
    private statBack: Graphics = new Graphics();

    private backCover: UiGraphics = new UiGraphics(0x111111, .9);

    private pigContainer: Container = new Container();
    private pigWrap: Container = new Container();
    private pig: Sprite = new Sprite();
    private pig2: Sprite = new Sprite();
    private flash: Sprite = new Sprite();
    private pigMask: Graphics = new Graphics();
    private rewardBtn: RewardButton;
    private breakBtn: BreakButton;
    private fullText: UiText = new UiText();
    private coins: TypedCurrencyCounter = new TypedCurrencyCounter();
    private coinsBack: Sprite = new Sprite();
    private coinsWrap: Container = new Container();

    private closeButton: SpriteButton = new SpriteButton();

    private landScape: Sprite = new Sprite();

    private saturationFilter: SaturationFilter = new SaturationFilter(0);

    private coinsAnimWrap: Container = new Container();
    private coinsAnimMask: Graphics = new Graphics();

    private titleBack: Sprite = new Sprite();
    private title: UiText = new UiText();
    private titleWrap: Container = new Container();

    private text: UiFloatedText = new UiFloatedText();

    private timer: any = null;

    public create(): Promise<any> {
        return loader.loadResourcesPackage("piggy")
            .then(() => {
                this.initPanel();
                this.initPiggySprites();
                return super.create();
            });
    }

    private initPiggySprites(): void {
        this.pig.texture = loader.getTexture("piggy", "pig");
        this.pig2.texture = loader.getTexture("piggy", "pig_gray");
        this.flash.texture = loader.getTexture("piggy", "pig_flash");
    }

    private createBack(): void {
        this.back.texture = loader.getTexture("piggy", "back");
        this.back.anchor.set(0.5);

        const w: number = this.back.texture.width,//450,
            h: number = this.back.texture.height,//450;
            h1: number = loader.getTexture("piggy", "top").height;

        this.statBack.beginFill(0, 1);
        this.statBack.drawRect(-.5 * w, -.5 * h - h1, w, h + h1);
        this.statBack.alpha = 0;
    }

    private createCloseButton(): void {
        this.closeButton.setSprite({
            texture: "ui",
            frame: "close"
        });
        this.closeButton.setSize(160);
        this.closeButton.position.set(410, -765);
        this.closeButton.setCallback(() => this.closeItself());
    }

    public getBackWidth(): number {
        return this.back.texture.width;
    }

    public getBackHeight(): number {
        return this.back.texture.height;
    }

    private createTitle(): void {
        const h: number = this.getBackHeight();

        this.title.setAnchor(.5);

        this.titleBack.anchor.set(0.5);
        this.titleBack.texture = loader.getTexture("piggy", "top");
        this.titleBack.scale.set(1);

        this.title.setStyle({fill: 0xffffff, stroke: 0, strokeThickness: 10});

        this.title.setMaxFontSize(100);
        this.title.setSize(500, 100);
        this.titleWrap.position.set(0, -h*.5);

        this.title.setText(localization.get("piggy_bank").toUpperCase());

        this.titleWrap.addChild(this.titleBack, this.title);
    }

    private createPig(): void {
        const x: number = 0,
            y: number = -130;//-60
        this.pigContainer.position.set(x, y);
        this.pigContainer.scale.set(1.3);
        this.createCoinsAnimWrap();
        this.pig.anchor.set(0.5);
        this.pig2.anchor.set(0.5);
        this.flash.anchor.set(0.5);
        this.flash.alpha = 0;
        //this.pig.mask = this.pigMask;

        this.pigWrap.position.set(0, 0);
    }

    private createCoinsAnimWrap(): void {
        const gr: Graphics = this.coinsAnimMask,
            s: number = 4.85;

        this.coinsAnimWrap.mask = gr;

        this.coinsAnimWrap.position.set(0, 0);

        gr.clear();

        gr.beginFill(0, 1);

        ([
            {
                x: -200,
                y: -200
            },
            {
                x: -200,
                y: 0
            },
            {
                x: -12,
                y: -33
            },
            {
                x: 3,
                y: -39
            },
            {
                x: 200,
                y: -38
            },
            {
                x: 200,
                y: -200
            }
        ]).forEach((p: Point, i: number) => {
            gr[i === 0 ? "moveTo" : "lineTo"](p.x * s, p.y * s);
        });
        gr.closePath();
    }

    private createText(): void {
        this.text.setStyle({
            fontSize: 44,
            align: "center",
            fill: 0xffffff,
            stroke: 0,
            strokeThickness: 7
        });
        this.text.setSize(750, 220);
        this.text.position.set(0, 320);
        this.text.setAnchor(.5);
    }

    private createButtons(): void {
        const w: number = this.back.texture.width,//450,
            h: number = this.back.texture.height;//450;

        this.rewardBtn = new RewardButton();
        this.breakBtn = new BreakButton();

        const wb: number = w * .48,
            hb: number = wb * .5,
            y: number = h * .5 - hb * .67,
            dx: number = wb * .5 - 20;
        this.rewardBtn.setSize(wb, hb);
        this.rewardBtn.position.set(-dx, y);
        this.rewardBtn.setTexture("piggy", "golden_button");
        this.rewardBtn.setText("+" + PIGGY_CAPACITY_FOR_REWARD);
        //this.rewardBtn.setIconSide(-1);
        this.rewardBtn.setStyle({align: "center", fill: 0xFFEF60, stroke: 0xE8A831, strokeThickness: 10});
        this.rewardBtn.setCallback(() => this.showReward());

        this.breakBtn.setSize(wb, hb);
        this.breakBtn.position.set(dx, y);
        this.breakBtn.setTexture("piggy", "golden_button");
        this.breakBtn.setText(localization.get("piggy_break") + "\n" + this.getPrice());
        this.breakBtn.setStyle({align: "center", fill: 0xFFEF60});
        this.breakBtn.setCallback(() => this.broke());

        /*
        if(this.game.flags.getFlagBoolean(OFF_REWARDED_AD_FLAG_NAME)) {
            this.rewardBtn.visible = false;
            this.breakBtn.position.set(0, y);
        }
        */
    }

    public getPrice(): string {
        const price: number = shop.getPrice(PIGGY_ITEM_ID);
        return price + " " + adapter.purchase.getCurrency(price);
    }

    private createCoins(): void {
        this.coinsBack.texture = loader.getTexture("piggy", "cloud");
        this.coinsBack.anchor.set(0.5, 0.4);
        this.coinsBack.scale.set(1);
        this.coins.left();
        this.coins.setImage({texture: "ui", frame: "coin"});
        this.coins.setSize(350, 140);
        this.coins.setStyle({
            fill: 0xffffff,
            stroke: 0,
            strokeThickness: 7
        });
        this.coinsWrap.position.set(0, -300);
        this.coinsWrap.scale.set(0.7);

        this.fullText.setAnchor(.5);
        this.fullText.setText(localization.get("piggy_full").toUpperCase());
        this.fullText.setSize(350, 140);
        this.fullText.setStyle({
            fill: [0xF9FFE8, 0xF2C028],
            stroke: 0x613218,
            strokeThickness: 9
        });
    }

    private createLandScape(): void {
        this.landScape.texture = loader.getTexture("piggy", "landscape");
        this.landScape.anchor.set(.5);
        this.landScape.position.set(0, -170);
    }

    private initPanel(): void {
        this.createBack();
        this.createTitle();
        this.createPig();
        this.createText();
        this.createButtons();
        this.createCoins();
        this.createLandScape();
        this.createCloseButton();

        this.coinsWrap.addChild(this.coinsBack, this.coins, this.fullText);
        this.pigWrap.addChild(this.pig2, this.pig, this.pigMask, this.flash);
        this.pigContainer.addChild(this.pigWrap, this.coinsWrap, this.coinsAnimWrap, this.coinsAnimMask);
        this.content.addChild(this.back, this.landScape, this.titleWrap, this.pigContainer, this.text, this.closeButton, this.rewardBtn, this.breakBtn);
        this.wrap.addChild(this.statBack, this.content);
        this.addChild(this.backCover, this.wrap);
    }

    public resize(): void {
        super.resize();
        if(!this.wrap)return;
        this.resizeBackCover();
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            backTexture: Texture = this.back.texture,
            topTexture: Texture = this.titleBack.texture,
            topHeight: number = topTexture.height,
            width: number = backTexture.width,
            height: number = backTexture.height + topHeight * .5,
            margin: number = stage.getMainPadding(),
            maxWidth: number = fullWidth - margin * 4,
            maxHeight: number = fullHeight - margin * 2,
            scale: number = Math.min(maxWidth / width, maxHeight / height),
            x: number = fullWidth * .5,
            y: number = (fullHeight + topHeight * scale * .5) * .5;

        this.wrap.scale.set(scale);
        this.wrap.position.set(x, y);
    }

    private resizeBackCover(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            topHeight: number = topPanel.getHeight();
        this.backCover.setSize(fullWidth, fullHeight + topHeight);
        this.backCover.position.set(0, -topHeight);
    }

    public updateData(): void {
        this.updateValue();

        const v: number = storage.get(PIGGY_STORAGE_KEY);

        if(v < PIGGY_MIN_CAPACITY) {
            this.empty();
        } else if(v >= PIGGY_MAX_CAPACITY) {
            this.full();
        } else {
            this.noempty();
        }
    }

    public updateValue(): void {
        this.setValue(storage.get(PIGGY_STORAGE_KEY));
    }

    public setValue(x: number = 0): void {
        const max: number = PIGGY_MAX_CAPACITY,
            v: number = Math.min(x, max);
        this.setPigMaskValue(v / max);
        this.coins.setValue(v);
    }

    public showMask(): void {
        this.pig.mask = this.pigMask;
        this.pigMask.visible = true;
        this.pig2.visible = true;
    }

    public hideMask(): void {
        this.pig.mask = null;
        this.pigMask.visible = false;
        this.pig2.visible = false;
    }

    public empty(): void {
        this.showMask();
        this.activeRewardBtn();
        this.inactiveBreakBtn();
        this.setCoinsVisible(true);
        this.setText("piggy_description");
        this.stopAnim();
    }

    public noempty(): void {
        this.showMask();
        this.activeRewardBtn();
        this.activeBreakBtn();
        this.setCoinsVisible(true);
        this.setText("piggy_description");
        this.stopAnim();
    }

    public full(): void {
        this.hideMask();
        this.inactiveRewardBtn();
        this.activeBreakBtn();
        this.setCoinsVisible(false);
        this.setText("piggy_description_full");

        this.fullAnim();
    }

    private fullAnim(): void {
        this.fullTextAnim();
        this.fullPigAnim();
    }

    private stopAnim(): void {
        this.stopFullTextAnim();
        this.stopFullPigAnim();
    }

    private setFullPigTexture(): void {
        this.pig.texture = loader.getTexture("piggy", "pig");
    }

    private setDefaultPigTexture(): void {
        this.pig.texture = loader.getTexture("piggy", "pig");
    }

    private fullPigAnim(): void {
        this.stopFullPigAnim();
        this.setFullPigTexture();
        const rotation: number = Math.PI * -.07;
        Tween.get(this.pigWrap, animObj)
            .to({rotation}, SECOND * .25, Ease.quadOut)
            .to({rotation: 0}, SECOND * 1.2, Ease.elasticOut)
            .wait(SECOND)
            .loop = -1;
    }

    private stopFullPigAnim(): void {
        this.setDefaultPigTexture();
        Tween.removeTweens(this.pigWrap);
        this.pigWrap.rotation = 0;
    }

    private fullTextAnim(): void {
        this.stopFullTextAnim();
        const ds: number = 0.1,
            time: number = SECOND * .5;

        Tween.get(this.fullText.scale, animObj)
            .to({x: 1 + ds, y: 1 + ds}, time, Ease.quadOut)
            .to({x: 1, y: 1}, time, Ease.quadIn)
            .loop = -1;
    }

    private stopFullTextAnim(): void {
        Tween.removeTweens(this.fullText.scale);
        this.fullText.scale.set(1);
    }

    private setCoinsVisible(v: boolean): void {
        this.coins.visible = v;
        this.fullText.visible = !v;
    }

    private setText(textKey: string): void {
        this.text.setText(localization.get(textKey).split("$").join(String(PIGGY_MAX_CAPACITY)).toUpperCase());
    }

    private activeBreakBtn(): void {
        this._setBtnInteractive(this.breakBtn, true);
        this.breakBtn.setStyle({fill: [0xFFFACD, 0xF7EA70], stroke: 0xD07F05, strokeThickness: 10});
        this.breakBtn.resize();
    }

    private inactiveBreakBtn(): void {
        this._setBtnInteractive(this.breakBtn, false);
        this.breakBtn.setStyle({fill: 0xffffff, stroke: 0xbbbbbb, strokeThickness: 10});
        this.breakBtn.resize();
    }

    private activeRewardBtn(): void {
        this._setBtnInteractive(this.rewardBtn, true);
        this.rewardBtn.setStyle({fill: [0xFFFACD, 0xF7EA70], stroke: 0xD07F05, strokeThickness: 8});
        this.rewardBtn.update();

        this.rewardBtn.filters = null;
    }

    private inactiveRewardBtn(): void {
        this._setBtnInteractive(this.rewardBtn, false);
        this.rewardBtn.update();

        this.rewardBtn.filters = [this.saturationFilter];
    }

    private _setBtnInteractive(btn: any, v: boolean = true): void {
        if(!btn)return;
        btn.setInteractive(!!v);
        btn.setTexture("piggy", !!v ? "golden_button" : "gray_button");
    }

    public showReward(): void {
        ads.showReward()
            .then(() => {
                //this.game.analytics.showRewardedAdsForPiggyBank();
                this.addCoins(PIGGY_CAPACITY_FOR_REWARD);
            })
            .catch(() => {
                //
            });
    }

    public addCoins(v: number): void {
        const c0: number = storage.get(PIGGY_STORAGE_KEY);
        storage.set(PIGGY_STORAGE_KEY, Math.min(c0 + v, PIGGY_MAX_CAPACITY));
        storage.save();
        this.addCoinsAnim(c0, v)
            .then(() => {
                this.updateData();
                events.emit(PIGGY_UPDATE_EVENT);
            });
    }

    public addCoinsAnim(c0: number = 0, sum: number): Promise<any> {
        coverContainer.show();

        const proms: Array<any> = [];

        for(let i: number = 0, l: number = Math.min(Math.ceil(sum / PIGGY_CAPACITY_STEP), Math.ceil((PIGGY_MAX_CAPACITY - c0) / PIGGY_CAPACITY_STEP)); i < l; i+=1) {
            proms.push(this.coinAnim(Math.min(PIGGY_MAX_CAPACITY, c0 + i * PIGGY_CAPACITY_STEP), i * 120));
        }

        return Promise.all(proms)
            .then(() => {
                coverContainer.hide();
            });
    }

    private coinAnim(v: number = 0, wt: number = 0): Promise<any> {
        const coin: Sprite = pixiBuilder.get(PIXI_SPRITE, loader.getTexture("ui", "coin"));
        coin.visible = false;
        coin.anchor.set(0.5);
        coin.scale.set(.25);
        coin.position.set(-500, -500);

        return new Promise((resolve: any) => {
            Tween.get(coin, animObj)
                .wait(wt)
                .call(() => {
                    coin.visible = true;
                    coin.alpha = 0;

                    const t: number = 600;
                    Tween.get(coin, animObj)
                        .to({alpha: 1}, t * 0.2);

                    this.coinsAnimWrap.addChild(coin);
                    Tween.get(coin.position, animObj)
                        .to({x: 10}, t);

                    Tween.get(coin.position, {loop: false})
                        .to({y: 0}, t, Ease.backIn)
                        .call((() => {
                            pixiBuilder.put(coin);
                            sound.play({
                                key: "collect",
                                volume: .5
                            });
                            this.bounce();
                            this.setValue(v);
                            resolve();
                        }));
                });
        })
    }

    public bounce(): void {
        const ds: number = 0.05;
        Tween.get(this.pigWrap.scale, animObj)
            .to({x: 1 + ds, y: 1 - ds}, 70, Ease.quadOut)
            .to({x: 1, y: 1}, 700, Ease.elasticOut)
            .call(() => {
                this.pigWrap.scale.set(1);
            });
    }

    public buyPiggy(): Promise<number> {
        const coins: number = storage.get(PIGGY_STORAGE_KEY);
        return shop.imidiateBuy(PIGGY_ITEM_ID)
            .then(() => {
                return coins;
            });
    }

    public broke(): void {
        this.buyPiggy()
            .then((coins: number = 1) => {
                if(coins <= 0)return;

                coverContainer.show();

                this.stopAnim();

                //this.setFullPigTexture();

                sound.play({
                    key: "piggy_open"
                });
                events.emit(PIGGY_UPDATE_EVENT);

                this.chargePartsAnim(50, 400);
                this.fallAnim();

                const t: number = 800;
                this.flash.alpha = 0;
                this.flash.scale.set(1);
                Tween.get(this.coinsWrap, animObj)
                    .to({alpha: 0}, 300);
                Tween.get(this.pigWrap.scale, animObj)
                    .to({}, t, (x: number) => {

                        const y: number = Math.sin(Math.PI * Math.pow(x, 1.5) * 12),
                            ds: number = 0.05;

                        this.pigWrap.scale.set(1 + ds * y, 1 - ds * y);

                        return x;
                    })
                    .call(() => {
                        this.pigWrap.scale.set(1);
                    });

                Tween.get(this.flash, animObj)
                    .to({alpha: 1}, t)
                    .call(() => {
                        this.updateData();
                        this.partsAnim();
                        this.coinsAnim(coins);

                        Tween.get(this.flash.scale, animObj)
                            .to({x: 4, y: 4}, 300);
                    })
                    .to({alpha: 0}, 300)
                    .call(() => {
                        this.rewardBtn.alpha = 1;
                        Tween.get(this.rewardBtn, animObj)
                            .to({alpha: 1}, 300);
                        Tween.get(this.coinsWrap, animObj)
                            .wait(150)
                            .to({alpha: 1}, 300);

                        coverContainer.hide();
                        this.flash.alpha = 0;

                        this.setDefaultPigTexture();
                    });
            })
            .catch((e: any) => {
                console.error("broke error", e);
            });
    }

    public fallAnim(): void {
        const texture: Texture = loader.getTexture("ui", "coin"),
            w: number = this.getWidth(),
            h: number = this.getHeight(),
            s: number = Math.min(1, w * 0.33 / texture.width, h * 0.1 / texture.height)

        for(let i: number = 0, l: number = 100; i < l; i+=1) {
            Tween.get({})
                .wait(i * 10)
                .call(() => {
                    const img: Sprite = pixiBuilder.get(PIXI_SPRITE, texture),
                        t: number = Math.random() * 200 + 1000;

                    img.scale.set(s);
                    img.position.set(Math.random() * w, texture.height * -.5);
                    img.rotation = Math.random() * PI * 2;
                    img.anchor.set(0.5);
                    this.addChildAt(img, 0);
                    Tween.get(img, animObj)
                        .to({rotation: img.rotation + Math.sign(Math.random() - 0.5) * (Math.random() * 1 + 1) * PI}, t);
                    Tween.get(img.position, animObj)
                        .to({y: this.getHeight() + texture.height * .5}, t)
                        .call(() => {
                            pixiBuilder.put(img);
                        });
                });
        }
    }

    public chargePartsAnim(c: number = 100, T: number = 1000): void {
        for(let i: number = 0, l: number = c; i < l; i+=1) {
            Tween.get({})
                .wait(T * i / l)//(Math.sin(PI * i / l) * T)
                .call(() => {
                    const gr: Graphics = pixiBuilder.get(PIXI_GRAPHICS),
                        L: number = Math.random() * PI * 2,
                        r: number = Math.random() * 100 + 450,
                        t: number = 400;

                    gr.clear();
                    gr.beginFill(0xffffff, 1);
                    gr.drawCircle(0, 0, Math.random() * 10 + 10);

                    gr.position.set(Math.cos(L) * r, Math.sin(L) * r);
                    this.pigContainer.addChild(gr);
                    gr.alpha = 0;

                    Tween.get(gr.scale, animObj)
                        .to({x: 0, y: 0}, t, Ease.circIn);

                    Tween.get(gr, animObj)
                        .to({alpha: 1}, t * 0.5);

                    Tween.get(gr.position, animObj)
                        .to({x: 0, y: 0}, t)
                        .call(() => {
                            pixiBuilder.put(gr);
                        });
                });
        }
    }

    private coinsAnim(coins: number = PIGGY_MAX_CAPACITY): void {
        const ts: WorldTransform = coinsPanel.getIconTransform(),
            coinsStep: number = PIGGY_CAPACITY_STEP,
            x0: number = this.pigContainer.position.x,
            y0: number = this.pigContainer.position.y;

        let D: number = coins;

        for(let i: number = 0, l: number = Math.ceil(coins / coinsStep); i < l; i+=1) {
            const coin: Sprite = pixiBuilder.get(PIXI_SPRITE, loader.getTexture("ui", "coin")),
                v: number = Math.min(D, coinsStep),
                L: number = Math.random() * Math.PI * 2,//(i + ((Math.random() - 0.5) * 0.35)) * Math.PI * 2 / l - Math.PI * 0.5,
                r: number = Math.random() * 150 + 50;

            D = Math.max(D - coinsStep, 0);

            coin.anchor.set(0.5);
            coin.scale.set(.55);
            coin.position.set(x0, y0);

            this.wrap.addChild(coin);

            Tween.get(coin, animObj)
                .wait(i * 5)
                .to({x: x0 + Math.cos(L) * r, y: y0 + Math.sin(L) * r}, 500, Ease.backOut)
                .wait(Math.pow(i * 80, 0.85))
                .call(() => {
                    particles.collectAnim(coin, ts, 700, 0, undefined, ts.s)
                        .then(() => {
                            pixiBuilder.put(coin);
                            coinsPanel.add(v);
                        });
                });
        }
    }

    private partsAnim(): void {
        particles.anim({
            type: PART_TYPE_TRIANGLE,
            color: [0xfff854, 0xffc833],
            size: {min: 10, max: 40},
            speed: {min: 600, max: 1200},
            rotation: {min: 0, max: Math.PI * 2},
            speedRotation: {min: -Math.PI, max: Math.PI},
            radius: {min: 0, max: 100},
            time: {min: 1000, max: 2000},
            count: 50,
            slowdown: 2,
            gravity: 0,
            end: {
                wait: 0.7,
                size: 0
            },
            self: this.pig2,
            isLocal: true
        });

        particles.anim({
            type: PART_TYPE_RECT,
            color: [0xfff854, 0xffc833],
            size: {min: 7, max: 20},
            speed: {min: 600, max: 1200},
            rotation: {min: 0, max: Math.PI * 2},
            speedRotation: {min: -Math.PI, max: Math.PI},
            radius: {min: 0, max: 100},
            time: {min: 1000, max: 2000},
            count: 50,
            slowdown: 2,
            gravity: 0,
            end: {
                wait: 0.7,
                size: 0
            },
            self: this.pig2,
            isLocal: true
        });
    }

    public setPigMaskValue(v: number = 0): void {
        const gr: Graphics = this.pigMask,
            texture: Texture = loader.getTexture("piggy", "pig"),
            w: number = texture.width,
            h: number = texture.height,
            h1: number = v * h;

        gr.clear();
        gr.beginFill(0, 1);
        gr.drawRect(-w*.5, -h * .5 + (h - h1), w, h1);
    }

    public showWheel(t: number = 500): Promise<any> {
        this.content.scale.set(0);

        return new Promise((resolve: any) => {
            Tween.get(this.content.scale, animObj)
                .to({x: 1, y: 1}, t, Ease.backOut)
                .call(resolve);
        });
    }

    public hideWheel(t: number = 500): Promise<any> {
        return new Promise((resolve: any) => {
            Tween.get(this.content.scale, animObj)
                .to({x: 0, y: 0}, t, Ease.backIn)
                .call(resolve);
        });
    }

    public startTimer(): void {
        this.timer = setTimeout(() => {
            this.timer = null;
        }, SECOND * 10);
    }

    public stopTimer(): void {
        if(!this.timer)return;
        clearTimeout(this.timer);
        this.timer = null;
    }

    public open(): Promise<any> {
        //super.open();
        this.startTimer();
        this.updateData();
        return super.open();

        //this.game.analytics.openPiggyBankWindow();
    }

    public active(): void {
        topPanel.switchToMainPanel();
    }

    public close(): Promise<any> {
        this.stopTimer();
        return super.close();
    }
}

class BreakButton extends Button {
    public resize(): void {
        super.resize();
        this.text?.setSize(this.getWidth() * .8, this.getHeight() * .9);
    }  
}

class RewardButton extends Button {
    private coin: Sprite = new Sprite();

    constructor() {
        super();
        this.coin.anchor.set(1, .5);
        this.wrap.addChildAt(this.coin, 1);
        this.setIcon({
            texture: "ui", 
            frame: "rewarded",
            anchor: {
                x: 0.5,
                y: 0.55
            }
        });
    }

    public update(): void {
        this.coin.texture = loader.getTexture("ui", "coin");
        this.layoutContext();
    }

    public resize(): void {
        super.resize();
        this.layoutContext();
    }

    public layoutContext(): void {
        if(!this.coin || !this.icon)return;

        const w: number = this.getWidth() * .85,
            h: number = this.getHeight(),
            img: Sprite = this.icon,
            text: UiText = this.text,
            coin: Sprite = this.coin;

        img.anchor.set(0, .5);

        img.position.set(-w*.4, 0);
        img.scale.set(2);
        text.position.set(w * .15, h * .2);
        coin.position.set(w * .35, h * .05);
        coin.rotation = Math.PI * .15
        coin.scale.set(.38);

        text.setSize(w * .47, h * .6);
    }
}