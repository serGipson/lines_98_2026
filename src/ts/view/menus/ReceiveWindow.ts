import { Container } from "pixi.js";
import { animHideAlpha, animHideScale, animShowAlpha, animShowScale } from "../../animation";
import { arrangementPixiObjects, setPromisesTimer } from "../../helpingFunctiouns";
import { CountedType, Size } from "../../interfaces";
import { Menu } from "./Menu";
import UiGraphics from "../ui/adaptive/UiGraphics";
import Light from "../ui/Light";
import { COINS_CURRENCY_TYPE, TypedCurrencyCounter } from "../ui/TypedCurrencyCounter";
import { loader } from "../../logic/loader";
import { localization } from "../../logic/localization";
import { sound } from "../audio/sound";
import { particles } from "../particles";
import { SECOND } from "../../constants";
import { pixiBuilder } from "../pixiBuilder";
import { Ripple, RIPPLE_BUILDER_CLASS_NAME } from "../ui/Ripple";
import UiContainer from "../ui/adaptive/UiContainer";
import { Button } from "../ui/buttons/Button";
import { ads } from "../../logic/ads";
import { storage } from "../../logic/storages/storage";
import adapter from "../../../adapter";
import { coinsPanel } from "../coinsPanel";
import { PlayButton } from "../ui/buttons/PlayButton";

const GOODS_SIZE: Size = {width: 420, height: 150};

export interface ReceiveWindowProps {
    goods: Array<CountedType>;
    callback?: () => void;
    x2: boolean;
    x2Callback?: () => void;
    sound?: any;
};

export class ReceiveWindow extends Menu {
    public isWindow: boolean = true;
    private back: UiGraphics = new UiGraphics(0x004E2C, .95);
    private btn: PlayButton = new PlayButton();
    private x2Button: x2Button;

    private pool: Array<TypedCurrencyCounter> = [];
    private goodsContainer: Container = new Container();
    private callback: any = null;

    private isX2Included: boolean = false;
    private x2Callback: any = null;

    protected create(): Promise<any> {
        return loader.loadResources(["lights", "ui"])
            .then(() => {
                this.btn.setText(localization.get("get"));
                this.btn.setCallback(() => {
                    this.closeItself();
                });
                this.x2Button = new x2Button();
                this.x2Button.setCallback(this.x2.bind(this));
                this.back.eventMode = "dynamic";
                this.addChild(this.back, this.btn, this.x2Button, this.goodsContainer);
                return super.create();
            });
    }

    private x2():void {
        ads.showReward()
            .then(() => {
                sound.play({
                    key: "collect",
                    volume: 1
                });

                this.doubleGoods();

                this.x2Callback?.();
            })
            .catch(() => {
                sound.play({
                    key: "wrong",
                    volume: .5
                });
            })
            .finally(() => {
                this.x2Button.hide();
                this.isX2Included = false;
                this.resize();
            });
    }

    private doubleGoods(): void {
        this.pool.forEach((item: TypedCurrencyCounter) => {
            const good: CountedType = item.get();
            if(!storage.has(good.type))return;
            storage.add(good.type, good.count);
            item.setValue(good.count * 2);
        });

        storage.save();
    }

    public active(): void {
        //this.game.topBar.hideTitle();
        //this.game.topBar.hideButton();
    }

    public open(props?: ReceiveWindowProps): Promise<any> {
        this.callback = props?.callback;
        this.isX2Included = !!props?.x2 && adapter.advertising.isRewardedAvailableNow();
        this.x2Callback = props?.x2Callback;
        this.createGoods(props?.goods || []);
        super.open();
        return this.animOpen(props?.sound);
    }

    private createGoods(goods: Array<CountedType>): void {
        this.clearGoods();

        goods.forEach((item: CountedType) => {
            const counter: TypedCurrencyCounter = new TypedCurrencyCounter();
            counter.set(item);
            counter.setSize(GOODS_SIZE.width, GOODS_SIZE.height);
            this.pool.push(counter);
            this.goodsContainer.addChild(counter);
        });

        this.arrangeGoods();
    }

    private clearGoods(): void {
        this.pool.forEach((item: TypedCurrencyCounter) => {
            this.removeChild(item);
            item.clear();
        });
        this.pool = [];
    }

    private animOpen(soundData?: any): Promise<any> {
        this.btn.hide();
        this.x2Button.hide();
        sound.play(soundData ||{
            key: "progress"
        });
        return Promise.all([
                animShowAlpha({object: this.back, time: 500}),
                this.animShowGoods()
            ])
            .then(() => this.animShowButtons());
    }

    private animShowButtons(): Promise<any> {
        return Promise.all([
            this.btn.animShow(), 
            (this.isX2Included ? this.x2Button.animShow() : Promise.resolve())
        ]);
    }

    private animShowGoods(): Promise<any> {
        return Promise.all(this.pool.map((item: TypedCurrencyCounter, index: number) => {
            item.scale.set(0);
            return setPromisesTimer(Math.pow(index, .75) * 250)
                .then(() => {
                    sound.play({
                        key: "pop"
                    });
                    setPromisesTimer(10)
                        .then(() => {
                            this.partsAnim(item);
                        });
                    return animShowScale({object: item, time: 400});
                });
        }));
    }

    private partsAnim(item: TypedCurrencyCounter): void {
        particles.anim({
            x: item.x,
            y: item.y,
            self: this.goodsContainer,
            time: {min: SECOND, max: SECOND * 1.5},
            count: 20,
            alpha: 1,
            color: [this.getColorOfPartsForItem(item), 0xffffff],
            size: {min: 7, max: 12},
            speed: {min: 300, max: 500},
            radius: {min: 0, max: 20},
            gravity: 200,
            slowdown: 2,
            end: {
                alpha: 1,
                size: 0
            }
        });

        const ripple: Ripple = pixiBuilder.get(RIPPLE_BUILDER_CLASS_NAME);
        ripple.position.set(item.x, item.y);
        ripple.start({
                color: this.getColorOfPartsForItem(item),
                radius: 70,
                time: SECOND * .4
            })
            .then(() => {
                pixiBuilder.put(ripple, RIPPLE_BUILDER_CLASS_NAME);
            });
        this.goodsContainer.addChild(ripple);
    }

    private getColorOfPartsForItem(item: TypedCurrencyCounter): number {
        return item?.getType() === COINS_CURRENCY_TYPE ? 0x00ff00 : 0xffff00;
    }

    public close(): Promise<any> {
        coinsPanel.update();
        return this.animClose()
            .then(() => {
                this.clearGoods();
                super.close();
                this.callCallback();
            });
    }

    private callCallback(): void {
        const callback: any = this.callback;
        this.callback = null;
        callback?.();
    }

    private animClose(): Promise<any> {
        return Promise.all([
            animHideAlpha({object: this.back, time: 300}),
            this.btn?.animHide(),
            this.x2Button?.animHide(),
            this.animHideGoods()
        ]);
    }

    private animHideGoods(): Promise<any> {
        return Promise.all(this.pool.map((item: TypedCurrencyCounter, index: number) => {
            return animHideScale({object: item, time: 300});
        }));
    }

    public resize(): void {
        super.resize();

        if(!this.btn)return;

        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight(),
            btnWidth: number = Math.min(250, fullWidth * .4, fullHeight * .25),
            btnHeight: number = btnWidth * .3,
            btnX: number = fullWidth * .5,
            btnY: number = fullHeight - btnHeight * 2,
            dX: number = btnWidth * .6;

        this.btn.setSize(btnWidth, btnHeight);
        this.btn.position.set(btnX - (this.isX2Included ? dX : 0), btnY);

        this.x2Button.setSize(btnWidth, btnHeight);
        this.x2Button.position.set(btnX + dX, btnY);

        this.back.setSize(fullWidth, fullHeight);

        this.arrangeGoods();
    }

    private arrangeGoods(): void {
        const width: number = this.getWidth() * .8,
            height: number = this.getHeight() * .7;

        arrangementPixiObjects({
            objects: this.pool,
            container: this.goodsContainer,
            areaSize: {width: width, height: height},
            objectSize: {width: GOODS_SIZE.width * 1.5, height: GOODS_SIZE.height * 1.5}
        });

        this.goodsContainer.position.set(this.getWidth() * .5, this.getHeight() * .37);
    }
};

class ReceiveButton extends UiContainer {
    private lightWrap: Container = new Container();
    protected btn: Button = new Button();
    private light: Light = new Light();

    constructor() {
        super();

        this.lightWrap.scale.set(1.5, .8);
        this.lightWrap.addChild(this.light);
        this.addChild(this.lightWrap, this.btn);

        this.btn.setText(localization.get("get"));
    }

    public setCallback(callback: () => void): void {
        this.btn.setCallback(callback);
    }

    public show(): void {
        this.light.show();
        this.visible = true;
    }

    public hide(): void {
        this.light.hide();
        this.visible = false;
    }

    public animShow(): Promise<any> {
        this.show();
        this.scale.set(0);
        return animShowScale({
            object: this,
            time: 500
        });
    }

    public animHide(): Promise<any> {
        return animHideScale({
                object: this,
                time: 500
            })
            .then(() => this.hide());
    }

    public resize(): void {
        const fullWidth: number = this.getWidth(),
            fullHeight: number = this.getHeight();
        this.light?.setSize(fullWidth);
        this.btn.setSize(fullWidth, fullHeight);
    }
};

class x2Button extends ReceiveButton {
    constructor() {
        super();
        this.btn.setText("x2");
        this.btn.setIcon({
            texture: "ui",
            frame: "rewarded"
        });
    }
};