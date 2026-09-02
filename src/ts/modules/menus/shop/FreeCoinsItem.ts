import adapter from "../../../../adapter";
import { HOUR, MINUTE, SECOND } from "../../../constants";
import { CountedType } from "../../../interfaces";
import UiSprite from "../../../ui/adaptive/UiSprite";
import UiText from "../../../ui/adaptive/UiText";
import { shopButton } from "../../../ui/buttons/ShopButton";
import Mark from "../../../ui/Mark";
import { COINS_CURRENCY_TYPE } from "../../../ui/TypedCurrencyCounter";
import { UiTimer } from "../../../ui/UiTimer";
import { ads } from "../../ads";
import { coins } from "../../coins";
import { colors, TEXT_COLOR } from "../../colors";
import { localization } from "../../localization";
import { notifications } from "../../notifications";
import { COINS_FREE_ITEM_ID, SHOP_ITEMS } from "../../shop/shop_items";
import { sound } from "../../sound";
import { LAST_TIME_OF_COINS_FREE_STORAGE_KEY, storage } from "../../storages/storage";
import { Timer } from "../../Timer";
import { menus, RECEIVE_WINDOW_NAME } from "../menus";
import { Item } from "./Item";
import { Price } from "./Price";

let lastTimeOfNotification: number = 0;
const NOTIFICATION_DELAY: number = SECOND;
const FREE_COINS_INTERVAL: number = HOUR * 6;
const REWARDED_COINS_INTERVAL: number = MINUTE * 5;

let logic: FreeCoinsLogic;

export function getFreeCoinsLogic(): FreeCoinsLogic {
    if(!logic)logic = new FreeCoinsLogic();
    return logic;
};

function isRewarded(): boolean {
    return adapter.advertising.isRewardedAvailableNow();
}

export class FreeCoinsItem extends Item {
    protected logic: FreeCoinsLogic;
    private mark: Mark = new Mark();

    constructor() {
        super(COINS_FREE_ITEM_ID);

        this.replacePrice();
        this.initMark();
        this.logic = getFreeCoinsLogic();
        this.logic.setItem(this);
    }

    public buy(): Promise<any> {
        if(!this.logic.isReady()) {
            this.notReadyNotification();
            return Promise.reject("Not ready");
        }

        if(isRewarded()) {
            return this.buyRewarded();
        } else {
            return this.buyFree();
        }
    }

    private buyFree(): Promise<any> {
        if(this.logic.give()) {
            this.acceptedNotification();
            return Promise.resolve();
        } else {
            return Promise.reject("Not ready");
        }
    }

    private buyRewarded(): Promise<any> {
        return ads.showReward()
            .then(() => this.buyFree());
    }

    public setTimer(time: number): void {
        this.price["setTimer"](time);
        this.mark.hide();
    }

    public ready(): void {
        this.price["ready"]();
        this.mark.show();
    }

    private replacePrice(): void {
        if(this.price) {
            this.removeChild(this.price);
            this.price.destroy();
        }
        this.price = new TimerPrice();
        this.addChild(this.price);
        this.resize();
    }

    private initMark(): void {
        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight();
        this.mark.setAnchor(.5);
        this.mark.setSize(fullHeight * .13);
        this.mark.position.set(fullWidth * .4, fullHeight * .18);
        this.addChild(this.mark);
    }

    private notReadyNotification(): void {
        sound.play({
            key: "wrong"
        });

        const currentTime: number = Date.now();
        if(currentTime - lastTimeOfNotification < NOTIFICATION_DELAY)return;
        lastTimeOfNotification = currentTime;

        notifications.add({
            title: localization.get("not_ready"),
            duration: SECOND
        });
    }

    private acceptedNotification(): void {
        //this.game.analytics.freeCoins();
        const goods: Array<CountedType> = SHOP_ITEMS.find(item => item.id === COINS_FREE_ITEM_ID)?.goods || [];
        menus.open(RECEIVE_WINDOW_NAME, { goods });
    }
};

class TimerPrice extends Price {
    private timer: Timer = new Timer();
    private timerText: UiTimer = new UiTimer();
    private readyText: UiText = new UiText();
    private icon: UiSprite = new UiSprite();
    private clock: UiSprite = new UiSprite();

    constructor() {
        super();
        this.initTimer();
        this.initReadyText();
        this.initIcon();
        this.initClock();
        this.addChild(this.timerText, this.readyText, this.icon, this.clock);
        this.ready();
        this.currency.visible = false;
        this.resize();
    }

    private initTimer(): void {
        this.timerText.setAnchor(0, .5);
        this.timerText.setStyle({fill: colors.get(TEXT_COLOR)});
    }

    private initReadyText(): void {
        this.readyText.setText(localization.get("free").toUpperCase());
        this.readyText.setAnchor(.5);
        this.readyText.setStyle({fill: 0xffffff, stroke: colors.get(TEXT_COLOR), strokeThickness: 14});
    }

    private initIcon(): void {
        this.icon.setTexture("ui", "rewarded");
        this.icon.setAnchor(.5);
        this.icon.rotation = Math.PI * -.15;
        this.icon.visible = false;
    }

    private initClock(): void {
        this.clock.setAnchor(.5);
        this.clock.setTexture("shop", "clock");
    }

    public ready(): void {
        this.hideTimer();
        this.showText();
    }

    private showText(): void {
        this.readyText.visible = true;
        this.icon.visible = isRewarded();
    }

    private hideText(): void {
        this.readyText.visible = false;
        this.icon.visible = false;
    }

    public setTimer(time: number): void {
        this.hideText();
        this.showTimer();
        this.timer.start(time, (time: number) => {
            this.timerText.set(time);
        });
    }

    private showTimer(): void {
        this.timerText.visible = true;
        this.clock.visible = true;
    }

    private hideTimer(): void {
        this.timerText.visible = false;
        this.clock.visible = false;
    }

    public resize(): void {
        super.resize();
        this.resizeTimer();
        this.resizeText();
        this.resizeIcon();
    }

    private resizeTimer(): void {
        if(!this.timerText)return;
        const fullWidth = this.getWidth(),
            fullHeight = this.getHeight(),
            y: number = 0;

        this.clock.setSize(fullHeight * .4);
        this.clock.position.set(-.3 * fullWidth, y);

        this.timerText.setSize(fullWidth * .62, fullHeight * .32);
        this.timerText.position.set(this.clock.position.x + this.clock.getWidth() * .6, y);
    }

    private resizeText(): void {
        this.readyText?.setSize(this.getWidth() * .8, this.getHeight() * .8);
    }

    private resizeIcon(): void {
        this.icon?.setSize(this.getWidth() * .25, this.getHeight() * .35);
        this.icon?.position.set(this.getWidth() * -.45, this.getHeight() * -.25);
    }
};

class FreeCoinsLogic {
    private item: FreeCoinsItem;
    private timeout: any;

    constructor() {
        this.update();
    }

    public setItem(item: FreeCoinsItem): void {
        this.item = item;
        this.update();
    }

    public give(): boolean {
        if(!this.isReady())return false;
        const count: number = this.getCoins(),
            now: number = Date.now();
        coins.add(count);
        storage.set(LAST_TIME_OF_COINS_FREE_STORAGE_KEY, now);
        storage.save();
        this.update();
        return true;
    }

    private getCoins(): number {
        const goods: Array<CountedType> = SHOP_ITEMS.find(item => item.id === COINS_FREE_ITEM_ID)?.goods || [];
        return goods.find(item => item.type === COINS_CURRENCY_TYPE)?.count || 1;
    }

    private update(): void {
        if(this.isReady()) {
            this.ready();
        } else {
            this.wait();
        }
    }

    public isReady(): boolean {
        return this.getTime() <= 0;
    }

    private wait(): void {
        this.item?.setTimer(this.getTime());
        this.unmark();
        this.setTimeout();
    }

    private setTimeout(): void {
        if(this.timeout)clearTimeout(this.timeout);
        this.timeout = setTimeout(() => {
            this.update();
            this.timeout = null;
        }, this.getTime() + 10);
    }

    private ready(): void {
        this.item?.ready();
        this.mark();
    }

    private mark(): void {
        shopButton.mark();
    }

    private unmark(): void {
        shopButton.unmark();
    }

    private getTime(): number {
        const last: number = storage.get(LAST_TIME_OF_COINS_FREE_STORAGE_KEY),
            interval: number = isRewarded() ? REWARDED_COINS_INTERVAL : FREE_COINS_INTERVAL,
            end: number = last + interval,
            now: number = Date.now(),
            rest: number = Math.max(0, end - now);
        return rest;
    }
};